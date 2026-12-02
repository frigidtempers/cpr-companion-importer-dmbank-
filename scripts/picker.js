// Asks which Foundry item matches a Companion item when no exact name match exists.
const { DialogV2 } = foundry.applications.api;
const esc = (s) => foundry.utils.escapeHTML ? foundry.utils.escapeHTML(String(s)) : String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/**
 * @returns {Promise<object|null|"skip-all"|"custom">} the chosen index entry, null to skip, "custom" or "skip-all".
 */
export async function pickItem(itemName, itemType, candidates) {
    const rows = candidates.map((c, i) => `
        <label class="cci-row">
            <input type="radio" name="choice" value="${i}" ${i === 0 ? "checked" : ""}>
            <span class="cci-name">${esc(c.name)}</span>
            <span class="cci-meta">${esc(c.type)} · ${esc(c.label)}</span>
        </label>`).join("");
    const content = `
        <p class="cci-ask">No exact match for <b>${esc(itemName)}</b> (${esc(itemType)}). Pick the closest item, add it as a custom item with its Companion name and details, or skip it.</p>
        ${candidates.length ? `<div class="cci-list">${rows}</div>` : `<p class="cci-none">Nothing close was found in your compendiums or world items.</p>`}
        <label class="cci-row cci-search">Or search by name: <input type="text" name="search" placeholder="Exact item name"></label>`;
    let result = null;
    try {
        result = await DialogV2.wait({
            window: { title: "Companion import: choose an item" },
            classes: ["cci-picker"],
            content,
            rejectClose: false,
            buttons: [
                {
                    action: "use", label: "Use this item", default: true,
                    callback: (event, button) => {
                        const form = button.form;
                        const typed = form.elements.search?.value?.trim();
                        if (typed) return { search: typed };
                        const v = form.querySelector('input[name="choice"]:checked')?.value;
                        return v == null ? null : candidates[Number(v)];
                    },
                },
                { action: "custom", label: "Add as custom item", callback: () => "custom" },
                { action: "skip", label: "Skip", callback: () => null },
                { action: "skipall", label: "Skip all the rest", callback: () => "skip-all" },
            ],
        });
    } catch (e) {
        return null;
    }
    if (result && typeof result === "object" && result.search) {
        const n = result.search.toLowerCase();
        const doc = game.items.find((i) => i.name.toLowerCase() === n);
        if (doc) return { name: doc.name, uuid: doc.uuid, type: doc.type };
        for (const pack of game.packs.filter((p) => p.documentName === "Item")) {
            const e = pack.index.find((x) => x.name.toLowerCase() === n);
            if (e) return { name: e.name, uuid: e.uuid ?? `Compendium.${pack.collection}.Item.${e._id}`, type: e.type };
        }
        ui.notifications.warn(`No item called "${result.search}" was found; skipped.`);
        return null;
    }
    return result ?? null;
}

/** Asks whether an unmatched item is from the Cyberpunk Edgerunners Mission Kit (those are skipped). */
export async function askCemk(itemName, itemType, known = false) {
    try {
        return await DialogV2.confirm({
            window: { title: "Companion import: CEMK item?" },
            content: known
                ? `<p><b>${esc(itemName)}</b> (${esc(itemType)}) is from the <b>Cyberpunk Edgerunners Mission Kit</b>.</p>
                <p>Skip it? CEMK items are set in 2045.</p>`
                : `<p><b>${esc(itemName)}</b> (${esc(itemType)}) isn't in your compendiums.</p>
                <p>Is it an item from the <b>Cyberpunk Edgerunners Mission Kit</b>? CEMK items are left out of the import.</p>`,
            yes: { label: "Yes, CEMK: skip it", default: known },
            no: { label: known ? "No, import it" : "No, let me pick", default: !known },
            rejectClose: false,
        }) === true;
    } catch (e) {
        return false;
    }
}
