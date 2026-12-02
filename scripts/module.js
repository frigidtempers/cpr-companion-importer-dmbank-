// Cyberpunk RED Companion Importer for the DM Bank system (cyberpunk-red-core-dmbank), Foundry V13–V14.
// Based on aolkin/cyberpunkred-importer (MIT, © 2023 Aaron Olkin).
import { loadCharacter } from "./firebase.js";
import { updateLifepath } from "./importers/lifepath.js";
import { updateStats } from "./importers/stats.js";
import { updateSkills } from "./importers/skills.js";
import { buildItemIndex, importItems, importItemsV2, installCyberware } from "./importers/items.js";
import { importRoles, importSubSkills, importLedgers, importPortrait } from "./importers/extras.js";
import { registerCompendiumSettings, offerCompendium } from "./compendium.js";
import { registerPackageHook } from "./packages.js";

const MODULE_ID = "cpr-companion-importer-dmbank";
const { DialogV2 } = foundry.applications.api;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const isV2Character = (c) => c.version === 2;
const characterType = (c) => isV2Character(c) ? c.characterType : ({ 0: "Character", 1: "NPC" })[c.character_type_id];

Hooks.once("init", () => {
    game.settings.register(MODULE_ID, "installCyberware", {
        name: "Install cyberware after import",
        hint: "Ticked by default in the import window: each imported piece of cyberware is installed with the system's own prompt (choose Humanity Loss: rolled, static or none).",
        scope: "client", config: true, type: Boolean, default: true,
    });
    game.settings.register(MODULE_ID, "playersCanImport", {
        name: "Players can import",
        hint: "Let players import onto characters they own. Otherwise only the GM sees the Import button.",
        scope: "world", config: true, type: Boolean, default: true,
    });
    registerCompendiumSettings();
    registerPackageHook();
});

Hooks.once("ready", () => {
    if (game.system.id !== "cyberpunk-red-core-dmbank")
        ui.notifications.warn("Cyberpunk RED Companion Importer (DM Bank) is made for the DM Bank Night City Edition system.");
    offerCompendium();
});

function canImport(actor) {
    if (!actor || !["character", "mook"].includes(actor.type)) return false;
    if (game.user.isGM) return true;
    return game.settings.get(MODULE_ID, "playersCanImport") && actor.isOwner;
}

// DM Bank's actor sheets are ApplicationV1 sheets: add a header button.
Hooks.on("getActorSheetHeaderButtons", (sheet, buttons) => {
    if (!canImport(sheet.actor ?? sheet.object)) return;
    buttons.unshift({ label: "Import", icon: "fas fa-cloud-download-alt", class: "cci-import", onclick: () => openImport(sheet.actor ?? sheet.object) });
});
// In case a future version moves the sheets to ApplicationV2.
Hooks.on("getHeaderControlsActorSheetV2", (sheet, controls) => {
    if (!canImport(sheet.actor ?? sheet.document)) return;
    controls.unshift({ label: "Import from Companion", icon: "fas fa-cloud-download-alt", action: "cciImport", onClick: () => openImport(sheet.actor ?? sheet.document) });
});
// Right-click an actor in the sidebar too.
Hooks.on("getActorContextOptions", (app, options) => {
    options.push({
        name: "Import from Companion", icon: '<i class="fas fa-cloud-download-alt"></i>',
        condition: (li) => canImport(game.actors.get((li.dataset ?? li[0]?.dataset)?.entryId)),
        callback: (li) => openImport(game.actors.get((li.dataset ?? li[0]?.dataset)?.entryId)),
    });
});

let openDialog = null;

/** Import window: type the 6-character code from the Companion's Export, see who it is, then import. */
export async function openImport(actor) {
    openDialog?.close();
    let loaded = null;
    const content = `
        <p>Enter the export code from the Cyberpunk RED Companion (character → Export):</p>
        <input type="text" name="code" class="cci-code" maxlength="6" autocomplete="off" placeholder="ABC123" autofocus>
        <div class="cci-status">&nbsp;</div>
        <div class="cci-notes"></div>
        <label class="cci-check"><input type="checkbox" name="portrait" ${game.user.can("FILES_UPLOAD") ? "checked" : "disabled"}> Use the Companion portrait for the actor and token${game.user.can("FILES_UPLOAD") ? "" : " (needs permission to upload files)"}</label>
        <label class="cci-check"><input type="checkbox" name="install" ${game.settings.get(MODULE_ID, "installCyberware") ? "checked" : ""}> Install cyberware after import (you'll get the system's install prompt for each piece)</label>
        <p class="cci-warn">This overwrites stats, skills, lifepath, roles, eddies and IP on <b>${esc(actor.name)}</b>.</p>`;
    openDialog = new DialogV2({
        window: { title: "Import from Cyberpunk RED Companion", icon: "fas fa-cloud-download-alt" },
        classes: ["cci-dialog"],
        content,
        buttons: [{
            action: "import", label: "Import character", icon: "fas fa-cloud-download-alt", default: true,
            callback: (event, button) => ({ data: loaded, install: button.form.elements.install.checked, portrait: button.form.elements.portrait.checked }),
        }, { action: "cancel", label: "Cancel" }],
        submit: async (result) => {
            if (!result?.data) return;
            await importCharacter(result.data, actor, { install: result.install, portrait: result.portrait });
        },
    });
    await openDialog.render({ force: true });
    const root = openDialog.element;
    const input = root.querySelector(".cci-code");
    const status = root.querySelector(".cci-status");
    const notes = root.querySelector(".cci-notes");
    const importBtn = root.querySelector('button[data-action="import"]');
    importBtn.disabled = true;
    let last = "";
    input.addEventListener("input", async () => {
        const code = input.value.trim().toUpperCase();
        if (code === last) return;
        last = code;
        loaded = null; importBtn.disabled = true; notes.textContent = "";
        if (!/^[A-Z0-9]{6}$/.test(code)) {
            status.textContent = code.length ? "Codes are 6 letters or numbers" : " ";
            status.classList.toggle("bad", code.length > 0);
            return;
        }
        status.textContent = "Loading…"; status.classList.remove("bad");
        try {
            const data = await loadCharacter(code);
            if (input.value.trim().toUpperCase() !== code) return;
            loaded = data;
            status.textContent = `${characterType(data) ?? "Character"} to import: ${data.handle ? data.handle + " — " : ""}${data.name}`;
            importBtn.disabled = false;
            if (actor.type === "mook" && (data.characterType === "PlayerCharacter" || data.character_type_id === 0))
                notes.textContent = "This is a player character going onto a mook; lifepath details won't show on the mook sheet.";
        } catch (e) {
            console.error(e);
            status.textContent = "Couldn't find that code. Exports expire, so make a new one in the Companion.";
            status.classList.add("bad");
        }
    });
}

function usesMookSheet(actor) {
    const cls = actor?.flags?.core?.sheetClass || game.settings.get("core", "sheetClasses")?.Actor?.[actor.type];
    return cls === `${game.system.id}.CPRMookActorSheet`;
}

/** Runs the import in the same order as the original importer: lifepath, skills, items, cyberware, then stats. */
export async function importCharacter(data, actor, { install = true, portrait: portraitOn = true } = {}) {
    if (!["character", "mook"].includes(actor.type)) return ui.notifications.error("Only characters and mooks can be imported onto.");
    const who = `${data.handle || data.name}`;
    const isV2 = isV2Character(data);
    const originalSheet = actor.flags?.core?.sheetClass ?? "";
    const swapSheet = usesMookSheet(actor);
    // The system builds mook items differently on the mook sheet; import with the character sheet, then switch back.
    if (swapSheet) await actor.update({ "flags.core.sheetClass": `${game.system.id}.CPRCharacterActorSheet` });
    try {
        ui.notifications.info(`Importing ${who}…`);
        await updateLifepath(data, actor);
        if (isV2) await importRoles(data, actor);
        const subFamilies = isV2 ? await importSubSkills(data, actor) : new Set();
        await updateSkills(data, actor, isV2, subFamilies);
        await buildItemIndex();
        let created = [], missing = [], custom = [], cemk = [];
        if (isV2) ({ created, missing, custom, cemk } = await importItemsV2(data, actor));
        else created = await importItems(data, actor);
        if (install && created.some((i) => i?.type === "cyberware")) await installCyberware(actor, created);
        if (isV2) await importLedgers(data, actor);
        // Last, so Humanity and EMP match the Companion even after Humanity Loss from installing.
        await updateStats(data, actor, isV2);
        let portrait = false;
        if (portraitOn) portrait = await importPortrait(data, actor).catch((e) => { console.warn(`${MODULE_ID} | portrait`, e); return false; });
        if (custom.length) ui.notifications.info(`Added as custom gear: ${custom.join(", ")}. Check their effects by hand.`, { permanent: true });
        if (cemk.length) ui.notifications.info(`Left out (CEMK): ${cemk.join(", ")}`);
        if (missing.length) ui.notifications.warn(`Skipped: ${missing.join(", ")}`, { permanent: true });
        ui.notifications.info(`Imported ${who}.${install ? "" : " Cyberware was added but not installed."}${portrait ? " Portrait added." : ""}`);
    } catch (e) {
        console.error(`${MODULE_ID} | import failed`, e);
        ui.notifications.error(`Import of ${who} failed: ${e.message ?? e}`);
    } finally {
        if (swapSheet) await actor.update({ "flags.core.sheetClass": originalSheet });
    }
}

Hooks.once("ready", () => {
    const mod = game.modules.get(MODULE_ID);
    if (mod) mod.api = { openImport, importCharacter, loadCharacter };
});
