// Bioexotic / FantaForm packages: a gear item that lists its cyberware. Dropped on a character, it offers to add and
// install every piece (into the right limb, eye, suite or socket) and applies the package's Humanity Loss once.

const MODULE_ID = "cpr-companion-importer-dmbank";
const { DialogV2 } = foundry.applications.api;
const esc = (s) => foundry.utils.escapeHTML?.(String(s ?? "")) ?? String(s ?? "");

export function registerPackageHook() {
    Hooks.on("createItem", (item, options, userId) => {
        if (userId !== game.user.id) return;
        const pkg = item.getFlag(MODULE_ID, "package");
        if (!pkg || !(item.parent instanceof Actor)) return;
        // Let the drop finish first.
        setTimeout(() => offerInstall(item.parent, item, pkg), 50);
    });
}

/** Finds a cyberware item by exact name: the system's packs first, then the world, then other packs. */
async function findCyberware(name) {
    const sysPacks = game.packs.filter((p) => p.documentName === "Item" && p.metadata.packageName === game.system.id);
    const others = game.packs.filter((p) => p.documentName === "Item" && p.metadata.packageName !== game.system.id);
    for (const pack of sysPacks) {
        const e = (await pack.getIndex({ fields: ["type"] })).find((i) => i.name === name && i.type === "cyberware");
        if (e) return pack.getDocument(e._id);
    }
    const w = game.items.find((i) => i.name === name && i.type === "cyberware");
    if (w) return w;
    for (const pack of others) {
        const e = (await pack.getIndex({ fields: ["type"] })).find((i) => i.name === name && i.type === "cyberware");
        if (e) return pack.getDocument(e._id);
    }
    return null;
}

async function offerInstall(actor, pkgItem, pkg) {
    const list = pkg.contents.map((c) => `<li>${esc(c.name)}${c.count > 1 ? ` ×${c.count}` : ""}${c.into ? ` <span style="opacity:.7">→ ${esc(c.into)}</span>` : ""}</li>`).join("");
    const ok = await DialogV2.confirm({
        window: { title: `Install ${pkgItem.name}?` },
        content: `<p>Install the <b>${esc(pkgItem.name)}</b> package on <b>${esc(actor.name)}</b>?</p>
            <ul style="max-height:14em;overflow:auto">${list}</ul>
            <p>Each piece is added and installed; the package's Humanity Loss (<b>${pkg.hl}</b>) is taken once instead of each piece's.
            Pieces ${esc(actor.name)} already has are skipped and lower the loss by 2 each (4 for Borgware).</p>
            <p>No keeps the package item in the inventory without installing anything.</p>`,
        yes: { label: "Install", default: true },
        no: { label: "Not now" },
        rejectClose: false,
    }).catch(() => false);
    if (ok) await installPackage(actor, pkgItem, pkg);
}

export async function installPackage(actor, pkgItem, pkg) {
    const notes = [];
    let hl = Number(pkg.hl) || 0;

    // What the actor already has installed, by name.
    const have = {};
    for (const i of actor.itemTypes.cyberware) if (i.system.isInstalled) have[i.name] = (have[i.name] ?? 0) + 1;

    // Resolve and create the pieces that are still needed.
    const plan = []; // { source, into, count }
    for (const c of pkg.contents) {
        const source = await findCyberware(c.name);
        if (!source) { notes.push(`${c.name}: not found in your compendiums, not installed`); continue; }
        const already = Math.min(have[c.name] ?? 0, c.count);
        if (already) {
            have[c.name] -= already;
            hl -= already * (source.system.type === "borgware" ? 4 : 2);
            notes.push(`${c.name}${already > 1 ? ` ×${already}` : ""}: already installed, skipped`);
        }
        if (c.count - already > 0) plan.push({ source, into: c.into, count: c.count - already });
    }
    hl = Math.max(0, hl);

    // Base pieces first, then pieces that go into them (sockets before their chips).
    const order = (p) => (p.source.system.isFoundational ? 0 : p.into && plan.some((q) => q.source.name === p.into && !q.source.system.isFoundational) ? 2 : 1);
    plan.sort((a, b) => order(a) - order(b));

    const created = [];
    for (const p of plan) {
        const data = [];
        for (let k = 0; k < p.count; k++) {
            const d = p.source.toObject();
            delete d._id;
            foundry.utils.setProperty(d, `flags.${MODULE_ID}.fromPackage`, pkgItem.name);
            data.push(d);
        }
        const docs = await actor.createEmbeddedDocuments("Item", data);
        for (const doc of docs) created.push({ doc, into: p.into });
    }

    // Install each piece.
    const ours = new Set(created.map((c) => c.doc.id));
    const installedBy = new Map(); // target id -> names installed into it this run
    for (const { doc, into } of created) {
        const item = actor.items.get(doc.id);
        if (!item) continue;
        // A mook sheet installs dropped cyberware itself; don't install it twice.
        if (item.system.isInstalled) continue;
        let ok = false;
        if (item.system.isFoundational) {
            ok = await actor.installItems([item]);
        } else {
            const target = pickTarget(actor, item, into, ours, installedBy);
            if (target) {
                ok = await target.installItems([item]);
                if (ok) installedBy.set(target.id, [...(installedBy.get(target.id) ?? []), item.name]);
            }
        }
        if (!ok) notes.push(`${item.name}: no free slot to install into; it's in the inventory, install it by hand`);
    }

    // One Humanity Loss for the whole package.
    if (hl > 0) await actor.loseHumanityValue([{ name: pkgItem.name, system: { humanityLoss: { static: hl } } }], "static");
    else await actor.setMaxHumanity?.();

    await pkgItem.delete();
    const body = `<p><b>${esc(actor.name)}</b> installed <b>${esc(pkgItem.name)}</b> (${created.length} pieces). Humanity Loss ${hl}.</p>`
        + (pkg.sculpt ? `<p>${esc(pkg.sculpt)} is cosmetic and has no item.</p>` : "")
        + (notes.length ? `<ul>${notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : "");
    ChatMessage.create({ content: body, speaker: ChatMessage.getSpeaker({ actor }), whisper: ChatMessage.getWhisperRecipients("GM").map((u) => u.id).concat(game.user.id) });
}

/** Where a non-foundational piece goes: the named container if given, else an installed foundation of its type.
 *  Prefers this package's pieces, then a target that doesn't already hold a piece of the same name (one per eye/leg). */
function pickTarget(actor, item, into, ours, installedBy) {
    const size = item.system.size ?? 1;
    const fits = (t) => {
        const ii = t.system.installedItems;
        if (!ii?.allowed || !(ii.allowedTypes ?? []).includes(item.type)) return false;
        return (t.availableInstallSlots?.() ?? 0) >= size;
    };
    let cands = actor.itemTypes.cyberware.filter((t) => t.system.isInstalled && t.id !== item.id);
    if (into) {
        const named = cands.filter((t) => t.name === into);
        if (named.length) cands = named;
        else cands = cands.filter((t) => t.system.isFoundational && t.system.type === item.system.type);
    } else {
        cands = cands.filter((t) => t.system.isFoundational && t.system.type === item.system.type);
    }
    cands = cands.filter(fits);
    const holds = (t) => (installedBy.get(t.id) ?? []).includes(item.name)
        || (t.system.installedItems?.list ?? []).some((id) => actor.items.get(id)?.name === item.name);
    cands.sort((a, b) => (Number(holds(a)) - Number(holds(b))) || (Number(!ours.has(a.id)) - Number(!ours.has(b.id))));
    return cands[0] ?? null;
}
