// Builds a world compendium of Cyberpunk RED Companion items from a private data file in the user's Data folder.
// The data file is not part of this module: it is made for one table and uploaded by its GM.

const MODULE_ID = "cpr-companion-importer-dmbank";
const PACK_NAME = "companion-items";
const PACK_ID = `world.${PACK_NAME}`;
const PET_PACK_NAME = "companion-cyberpets";
const PET_PACK_ID = `world.${PET_PACK_NAME}`;
const { DialogV2 } = foundry.applications.api;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const FOLDER_ORDER = ["Weapons", "Weapon Attachments", "Ammunition", "Armor", "Clothing", "Cyberware", "Bioexotic Packages", "Gear",
    "Agent Apps", "Cyberpets", "Drugs", "Cyberdecks", "Cyberdeck Hardware", "Programs", "Vehicles", "Vehicle Upgrades"];

export function registerCompendiumSettings() {
    game.settings.register(MODULE_ID, "companionItemsPath", {
        name: "Companion items data file",
        hint: "Path in your Data folder to the private Companion items file. Upload the data zip to the top of Data and leave this as it is.",
        scope: "world", config: true, type: String, default: "cpr-companion-data/companion-items.json",
    });
    game.settings.register(MODULE_ID, "companionItemsVersion", { scope: "world", config: false, type: String, default: "" });
    game.settings.registerMenu(MODULE_ID, "buildCompendium", {
        name: "Companion Items compendium",
        label: "Build or rebuild",
        hint: "Make (or remake) the world compendium \"Companion Items\" from the data file. Items you added to that compendium yourself are removed.",
        icon: "fas fa-book",
        type: BuildMenu,
        restricted: true,
    });
}

class BuildMenu extends foundry.applications.api.ApplicationV2 {
    async render() { buildCompendium({ ask: true }); return this; }
}

async function loadData() {
    const path = game.settings.get(MODULE_ID, "companionItemsPath");
    const res = await fetch(foundry.utils.getRoute(path), { cache: "no-store" }).catch(() => null);
    if (!res?.ok) return null;
    try { return await res.json(); } catch (e) { console.error(`${MODULE_ID} | bad Companion items file`, e); return null; }
}

/** On ready (GM): offer to build when a data file is there that hasn't been built yet. */
export async function offerCompendium() {
    if (!game.user.isGM) return;
    const data = await loadData();
    if (!data?.items?.length) return;
    if (game.settings.get(MODULE_ID, "companionItemsVersion") === data.version && game.packs.get(PACK_ID)
        && (!data.actors?.length || game.packs.get(PET_PACK_ID))) return;
    const had = !!game.packs.get(PACK_ID);
    const ok = await DialogV2.confirm({
        window: { title: "Companion Items compendium" },
        content: `<p>Found Companion item data: <b>${data.items.length}</b> items.</p>
            <p>${had ? "Update" : "Build"} the world compendium <b>Companion Items</b> now? The importer uses it to find items your system's compendiums don't have.</p>
            ${had ? "<p>Items you added to that compendium yourself are removed.</p>" : ""}`,
        yes: { label: had ? "Update" : "Build", default: true },
        no: { label: "Not now" },
        rejectClose: false,
    }).catch(() => false);
    if (ok) await buildCompendium({ data });
}

export async function buildCompendium({ data = null, ask = false } = {}) {
    if (!game.user.isGM) return ui.notifications.warn("Only the GM can build the Companion Items compendium.");
    data ??= await loadData();
    if (!data?.items?.length) {
        const path = game.settings.get(MODULE_ID, "companionItemsPath");
        return ui.notifications.error(`No Companion items file at ${path}. Upload the data zip to the top of your Data folder.`);
    }
    if (ask) {
        const ok = await DialogV2.confirm({
            window: { title: "Companion Items compendium" },
            content: `<p>${game.packs.get(PACK_ID) ? "Rebuild" : "Build"} <b>Companion Items</b> from ${data.items.length} items? Items you added to that compendium yourself are removed.</p>`,
            rejectClose: false,
        }).catch(() => false);
        if (!ok) return;
    }

    ui.notifications.info(`Building Companion Items (${data.items.length} items)…`);
    let pack = game.packs.get(PACK_ID);
    if (pack) {
        await pack.configure({ locked: false });
        const index = await pack.getIndex();
        const ids = index.map((e) => e._id);
        for (let i = 0; i < ids.length; i += 200) await Item.deleteDocuments(ids.slice(i, i + 200), { pack: PACK_ID });
        const folders = pack.folders.map((f) => f.id);
        if (folders.length) await Folder.deleteDocuments(folders, { pack: PACK_ID });
    } else {
        pack = await foundry.documents.collections.CompendiumCollection.createCompendium({
            type: "Item", label: "Companion Items", name: PACK_NAME, package: "world",
        });
    }

    const names = [...new Set(data.items.map((i) => i.flags?.[MODULE_ID]?.folder ?? "Other"))]
        .sort((a, b) => ((FOLDER_ORDER.indexOf(a) + 1) || 99) - ((FOLDER_ORDER.indexOf(b) + 1) || 99));
    const folders = await Folder.createDocuments(names.map((name, i) => ({ name, type: "Item", sorting: "a", sort: i * 1000 })), { pack: PACK_ID });
    const folderId = Object.fromEntries(folders.map((f) => [f.name, f.id]));

    const docs = data.items.map((i) => {
        const d = foundry.utils.deepClone(i);
        d.folder = folderId[d.flags?.[MODULE_ID]?.folder ?? "Other"] ?? null;
        return d;
    });
    let made = 0, failed = 0;
    for (let i = 0; i < docs.length; i += 100) {
        const batch = docs.slice(i, i + 100);
        try {
            made += (await Item.createDocuments(batch, { pack: PACK_ID, keepId: true })).length;
        } catch (e) {
            // One bad item shouldn't stop the rest: retry this batch one by one.
            console.warn(`${MODULE_ID} | batch failed, retrying one at a time`, e);
            for (const d of batch) {
                try { await Item.create(d, { pack: PACK_ID, keepId: true }); made++; }
                catch (err) { failed++; console.error(`${MODULE_ID} | couldn't add ${d.name}`, err); }
            }
        }
    }
    await pack.configure({ locked: true });
    const pets = data.actors?.length ? await buildActorPack(data.actors) : 0;
    await game.settings.set(MODULE_ID, "companionItemsVersion", data.version ?? "");
    ui.notifications.info(`Companion Items: ${made} items added${failed ? `, ${failed} couldn't be added (see the console)` : ""}${pets ? `; Companion Cyberpets: ${pets} actors` : ""}.`);
    if (data.credits) console.info(`${MODULE_ID} | ${data.credits}`);
}

/** The cyberpets as mook actors in their own world compendium. */
async function buildActorPack(actors) {
    let pack = game.packs.get(PET_PACK_ID);
    if (pack) {
        await pack.configure({ locked: false });
        const ids = (await pack.getIndex()).map((e) => e._id);
        if (ids.length) await Actor.deleteDocuments(ids, { pack: PET_PACK_ID });
    } else {
        pack = await foundry.documents.collections.CompendiumCollection.createCompendium({
            type: "Actor", label: "Companion Cyberpets", name: PET_PACK_NAME, package: "world",
        });
    }
    let made = 0;
    for (const a of actors) {
        try { await Actor.create(foundry.utils.deepClone(a), { pack: PET_PACK_ID, keepId: true, keepEmbeddedIds: true }); made++; }
        catch (e) { console.error(`${MODULE_ID} | couldn't add ${a.name}`, e); }
    }
    await pack.configure({ locked: true });
    return made;
}

export const COMPANION_PACK = PACK_ID;
