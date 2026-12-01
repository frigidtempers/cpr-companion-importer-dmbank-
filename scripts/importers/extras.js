// Things the original importer didn't bring over: roles and ranks, named sub-skills (languages,
// Local Expert, Play Instrument, Martial Arts, Science), eddies / IP / reputation, and the portrait.

const sys = () => game.system.id;
const packEntry = (pack, name) => {
    const p = game.packs.get(`${sys()}.${pack}`);
    const e = p?.index.find((x) => x.name.toLowerCase() === name.toLowerCase());
    return e ? (e.uuid ?? `Compendium.${p.collection}.Item.${e._id}`) : null;
};
async function docData(uuid) {
    const d = await fromUuid(uuid);
    if (!d) return null;
    const o = d.toObject();
    delete o._id;
    return o;
}

/* ---------- roles ---------- */

/** Adds each role with rank > 0 from the core Roles compendium and sets the active role to the Companion's role. */
export async function importRoles(data, actor) {
    const ranks = Object.entries(data.roleAbilities ?? {}).filter(([, r]) => Number(r) > 0);
    if (!ranks.length && data.classType) ranks.push([data.classType, 0]);
    const updates = [], creates = [];
    for (const [role, rank] of ranks) {
        const have = actor.itemTypes.role?.find((r) => r.name.toLowerCase() === role.toLowerCase());
        if (have) { updates.push({ _id: have.id, "system.rank": Number(rank) || have.system.rank }); continue; }
        const uuid = packEntry("core_roles", role);
        const d = uuid && await docData(uuid);
        if (!d) { ui.notifications.warn(`Role "${role}" isn't in the Roles compendium; skipped.`); continue; }
        if (rank) d.system.rank = Number(rank);
        creates.push(d);
    }
    if (updates.length) await actor.updateEmbeddedDocuments("Item", updates);
    if (creates.length) await actor.createEmbeddedDocuments("Item", creates);
    const active = data.classType && actor.itemTypes.role?.find((r) => r.name.toLowerCase() === data.classType.toLowerCase());
    if (active) await actor.update({ "system.roleInfo.activeRole": active.name });
}

/* ---------- named sub-skills ---------- */

const FAMILY = {
    Language: { label: "Language", pack: "core_skills-languages" },
    LocalExpert: { label: "Local Expert", pack: "core_skills-local-expert" },
    PlayInstrument: { label: "Play Instrument", pack: "core_skills-play-instrument" },
    MartialArts: { label: "Martial Arts", pack: "core_skills-martial-arts" },
    Science: { label: "Science", pack: "core_skills-science" },
};
export const SUBSKILL_FAMILIES = Object.keys(FAMILY);

/** "Languages: Japanese, Street Slang" in the lifepath text → the Companion's "Native" language. */
function nativeLanguage(data, taken) {
    const m = String(data.background ?? "").match(/Languages:\s*\n?([^\n]+)/i);
    const list = (m?.[1] ?? "").split(/,|\band\b/).map((s) => s.trim()).filter(Boolean);
    return list.find((l) => !/street ?slang/i.test(l) && !taken.has(l.toLowerCase())) ?? null;
}

/**
 * Sets each named sub-skill (e.g. Language (English) 3). Uses the sheet's skill if it has one, else the
 * system's compendium entry, else a copy of a skill from the same family with the new name.
 */
export async function importSubSkills(data, actor) {
    const subs = Object.values(data.subSkills ?? {}).filter((s) => FAMILY[s.skillType] && s.name);
    if (!subs.length) return new Set();
    const taken = new Set(subs.filter((s) => s.skillType === "Language").map((s) => s.name.toLowerCase()));
    const updates = [], creates = [];
    for (const s of subs) {
        const fam = FAMILY[s.skillType];
        let sub = s.name;
        if (s.skillType === "Language") {
            if (/^native$/i.test(sub)) sub = nativeLanguage(data, taken) ?? "Native";
            if (/^street ?slang$/i.test(sub)) sub = "Streetslang";
        }
        const full = `${fam.label} (${sub})`;
        const have = actor.items.find((i) => i.type === "skill" && i.name.toLowerCase() === full.toLowerCase());
        if (have) { updates.push({ _id: have.id, "system.level": s.points }); continue; }
        let d = null;
        const uuid = packEntry(fam.pack, full);
        if (uuid) d = await docData(uuid);
        if (!d) {
            // Copy any skill of the same family (on the sheet or in its compendium) and rename it.
            const sib = actor.items.find((i) => i.type === "skill" && i.name.startsWith(`${fam.label} (`));
            if (sib) { d = sib.toObject(); delete d._id; }
            else {
                const p = game.packs.get(`${sys()}.${fam.pack}`);
                const e = p?.index.contents?.[0] ?? [...(p?.index ?? [])][0];
                if (e) d = await docData(e.uuid ?? `Compendium.${p.collection}.Item.${e._id}`);
            }
            if (!d) { ui.notifications.warn(`Couldn't create skill ${full}.`); continue; }
            d.name = full;
        }
        d.system.level = s.points;
        creates.push(d);
    }
    if (updates.length) await actor.updateEmbeddedDocuments("Item", updates);
    if (creates.length) await actor.createEmbeddedDocuments("Item", creates);
    return new Set(subs.map((s) => s.skillType));
}

/* ---------- eddies, IP, reputation ---------- */

/** Sets the ledger values (with a ledger line saying where they came from). */
export async function importLedgers(data, actor) {
    const update = {};
    const set = (prop, value) => {
        if (value === undefined || value === null || !foundry.utils.hasProperty(actor.system, `${prop}.value`)) return;
        const tx = [...(foundry.utils.getProperty(actor.system, `${prop}.transactions`) ?? [])];
        tx.push([`${prop} set to ${value}`, "Imported from the Cyberpunk RED Companion"]);
        update[`system.${prop}.value`] = Number(value) || 0;
        update[`system.${prop}.transactions`] = tx;
    };
    set("wealth", data.eddies);
    set("improvementPoints", data.improvementPoints);
    set("reputation", data.reputation);
    if (Object.keys(update).length) await actor.update(update);
}

/* ---------- portrait ---------- */

/** Uploads the Companion portrait (sent as JPEG bytes) and uses it for the actor and its token. */
export async function importPortrait(data, actor) {
    const bytes = data.image_bytes;
    if (!Array.isArray(bytes) || bytes.length < 100 || !game.user.can("FILES_UPLOAD")) return false;
    const FP = foundry.applications.apps.FilePicker.implementation;
    const dir = "companion-portraits";
    try { await FP.createDirectory("data", dir); } catch (e) { /* already there */ }
    const isPng = bytes[0] === 0x89 && bytes[1] === 0x50;
    const safe = String(data.handle || data.name || actor.name).replace(/[^\w-]+/g, "_").slice(0, 40);
    const file = new File([new Uint8Array(bytes)], `${safe}-${actor.id}.${isPng ? "png" : "jpg"}`, { type: isPng ? "image/png" : "image/jpeg" });
    const res = await FP.upload("data", dir, file, {}, { notify: false });
    const path = res?.path;
    if (!path) return false;
    await actor.update({ img: path, "prototypeToken.texture.src": path });
    return true;
}
