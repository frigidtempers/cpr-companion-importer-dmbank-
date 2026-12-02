// Item import for the DM Bank system (cyberpunk-red-core-dmbank).
// Tables and name normalisation adapted from aolkin/cyberpunkred-importer (MIT).
// Item lookup is built in (no Quick Insert): an index of every Item compendium plus world items.

import { pickItem, askCemk } from "../picker.js";

const sys = () => game.system.id;
const V1_PACKS = {
    clothing: "core_clothing", armor: "core_armor", gear: "core_gear", program: "core_programs",
    weapon: "core_weapons", ammunition: "core_ammo", cybergear: "core_cyberware", cyberchairs: "dlc_cyberchairs",
};

const CLOTHING_STYLES = [
    "Bag Lady Chic",
    "Gang Colors",
    "Generic Chic",
    "Bohemian",
    "Leisurewear",
    "Nomad Leathers",
    "Asia Pop",
    "Urban Flash",
    "Businesswear",
    "High Fashion",
];

const CLOTHING_PIECES = [
    "Bottoms",
    "Top",
    "Jacket",
    "Footwear",
    "Jewelry",
    "Mirrorshades",
    "Glasses",
    "Contact Lenses",
    "Hat",
]

const ARMOR_TYPES = [
    "Leathers (Body)",
    "Leathers (Head)",
    "Kevlar (Body)",
    "Kevlar (Head)",
    "Light Armorjack (Body)",
    "Light Armorjack (Head)",
    "Bodyweight Suit",
    "Bodyweight (Head)",
    "Medium Armorjack (Body)",
    "Medium Armorjack (Head)",
    "Heavy Armorjack (Body)",
    "Heavy Armorjack (Head)",
    "Flak (Body)",
    "Flak (Head)",
    "Metalgear (Body)",
    "Metalgear (Head)",
    "Bullet Proof Shield"
];

const GEAR_TYPES = {
    "0": "Agent",
    "1": "Electric Guitar/Other Instrument",
    "2": "Cyberdeck",
    "3": "Groundcar",
    "4": "Airhypo",
    "5": "Anti-Smog Breathing Mask",
    "6": "Audio Recorder",
    "7": "Auto Level Dampening Ear Protectors",
    "9": "Binoculars",
    "10": "Braindance Viewer",
    "11": "Bug Detector",
    "12": "Carryall",
    "13": "Chemical Analyzer",
    "14": "Computer",
    "15": "Disposable Cell Phone",
    "16": "Drum Synthesizer",
    "17": "Duct Tape",
    "18": "Flashlight",
    "19": "Food Stick",
    "20": "Glow Paint",
    "21": "Glow Stick",
    "22": "Grapple Gun",
    "23": "Handcuffs",
    "24": "Homing Tracer",
    "25": "Inflatable Bed & Sleep-bag",
    "26": "Kibble Pack",
    "27": "Lock Picking Set",
    "28": "Medscanner",
    "29": "Medtech Bag",
    "30": "Memory Chip",
    "31": "MRE",
    "32": "Personal CarePak",
    "33": "Pocket Amplifier",
    "34": "Radar Detector",
    "35": "Radiation Suit",
    "36": "Radio Communicator",
    "37": "Radio Scanner/Music Player",
    "38": "Road Flare",
    "39": "Rope (60m/yd)",
    "40": "Scrambler/Descrambler",
    "41": "Smart Glasses",
    "42": "Tech Bag",
    "43": "Techscanner",
    "44": "Techtool",
    "45": "Tent and Camping Equipment",
    "46": "Vial of Biotoxin",
    "47": "Vial of Poison",
    "48": "Video Camera",
    "49": "Virtuality Goggles",
    "50": "Cryopump",
    "51": "Cryotank",
    "52": "Antibiotic",
    "53": "Rapidetox",
    "54": "Speedheal",
    "55": "Stim",
    "56": "Surge",
    "57": "Cyberdeck (Poor)",
    "58": "Cyberdeck (Excellent)",
    "59": "Black Lace",
    "60": "Blue Glass",
    "61": "Boost",
    "62": "Smash",
    "63": "Synthcoke",
    "64": "Custom Item",
    "65": "Linear Frame β (Beta)",
    "66": "Linear Frame ∑ (Sigma)",
    "67": "Cold Weather Jacket Lining",
    "68": "Hot Weather Jacket Lining",
    "69": "Militech Tactical Umbrella",
    "70": "Umbrella",
    "71": "Waterproof Jacket Lining",
    "72": "Mercurius Cyberchair",
    "73": "Spider Cyberchair"
};

const PROGRAM_TYPES = {
    "0": "Eraser",
    "1": "See Ya",
    "2": "Speedy Gonzalvez",
    "3": "Worm",
    "4": "Armor",
    "5": "Flak",
    "6": "Shield",
    "7": "Banhammer",
    "8": "Sword",
    "9": "DeckKRASH",
    "10": "Hellbolt",
    "11": "Nervescrub",
    "12": "Poison Flatline",
    "13": "Superglue",
    "14": "Vrizzbolt",
    "15": "Asp",
    "16": "Giant",
    "17": "Hellhound",
    "18": "Kraken",
    "19": "Liche",
    "20": "Raven",
    "21": "Scorpion",
    "22": "Skunk",
    "23": "Wisp",
    "24": "Dragon",
    "25": "Killer",
    "26": "Sabertooth",
};

const WEAPON_TYPES = {
    "0": "Light Melee",
    "1": "Medium Melee",
    "2": "Heavy Melee",
    "3": "Very Heavy Melee",
    "4": "Medium Pistol",
    "5": "Heavy Pistol",
    "6": "Very Heavy Pistol",
    "7": "SMG",
    "8": "Heavy SMG",
    "9": "Shotgun",
    "10": "Assault Rifle",
    "11": "Sniper Rifle",
    "12": "Bows",
    "13": "Grenade Launcher",
    "14": "Rocket Launcher",
    "15": "Air Pistol",
    "16": "Battleglove",
    "17": "Constitution Arms Hurricane Assault Weapon",
    "18": "Dartgun",
    "19": "Flamethrower",
    "20": "Kendachi Mono-Three",
    "21": "Malorian Arms 3516",
    "22": "Microwaver",
    "23": "Militech \"Cowboy\" U-56 Grenade Launcher",
    "24": "Rhinemetall EMG-86 Railgun",
    "25": "Railgun",
    "26": "Shrieker",
    "27": "Stun Baton",
    "28": "Stun Gun",
    "29": "Tsunami Arms Helix",
};

const WEAPON_QUALITY = {
    "0": " (Poor)",
    "1": "",
    "2": " (Excellent)",
};

const AMMO_TYPES = {
    "0": "Medium Pistol (Basic)",
    "1": "Heavy Pistol (Basic)",
    "2": "Very Heavy Pistol (Basic)",
    "3": "Shotgun Slug (Basic)",
    "4": "Rifle (Basic)",
    "5": "Shotgun Shell (Basic)",
    "6": "Arrow (Basic)",
    "7": "Medium Pistol (Armor-Piercing)",
    "8": "Heavy Pistol (Armor-Piercing)",
    "9": "Very Heavy Pistol (Armor-Piercing)",
    "10": "Shotgun Slug (Armor-Piercing)",
    "11": "Rifle (Armor-Piercing)",
    "12": "Arrow (Armor-Piercing)",
    "13": "Grenade (Armor-Piercing)",
    "14": "Rocket (Armor-Piercing)",
    "15": "Arrow (Biotoxin)",
    "16": "Grenade (Biotoxin)",
    "17": "Grenade (EMP)",
    "18": "Medium Pistol (Expansive)",
    "19": "Heavy Pistol (Expansive)",
    "20": "Very Heavy Pistol (Expansive)",
    "21": "Shotgun Slug (Expansive)",
    "22": "Rifle (Expansive)",
    "23": "Arrow (Expansive)",
    "24": "Grenade (Flashbang)",
    "25": "Medium Pistol (Incendiary)",
    "26": "Heavy Pistol (Incendiary)",
    "27": "Very Heavy Pistol (Incendiary)",
    "28": "Rifle (Incendiary)",
    "29": "Shotgun Shell (Incendiary)",
    "30": "Arrow (Incendiary)",
    "31": "Grenade (Incendiary)",
    "32": "Arrow (Poison)",
    "33": "Grenade (Poison)",
    "34": "Medium Pistol (Rubber)",
    "35": "Heavy Pistol (Rubber)",
    "36": "Very Heavy Pistol (Rubber)",
    "37": "Shotgun Slug (Rubber)",
    "38": "Rifle (Rubber)",
    "39": "Arrow (Rubber)",
    "40": "Arrow (Sleep)",
    "41": "Grenade (Sleep)",
    "42": "Medium Pistol (Smart)",
    "43": "Heavy Pistol (Smart)",
    "44": "Very Heavy Pistol (Smart)",
    "45": "Rifle (Smart)",
    "46": "Arrow (Smart)",
    "47": "Rocket (Smart)",
    "48": "Grenade (Smoke)",
    "49": "Grenade (Teargas)",
    "50": "Battery Pack",
    "51": "Paintball (Basic)",
    "52": "Paintball (Acid)",
};

const CYBERWARE_TYPES = {
    "0": "Biomonitor",
    "1": "Chemskin",
    "2": "EMP Threading",
    "3": "Light Tattoo",
    "4": "Shift Tacts",
    "5": "Skinwatch",
    "6": "Techhair",
    "7": "Neural Link",
    "8": "Interface Plugs",
    "9": "Braindance Recorder",
    "10": "Chipware Socket",
    "11": "Kerenzikov",
    "12": "Sandevistan",
    "13": "Chemical Analyzer",
    "14": "Memory Chip",
    "15": "Olfactory Boost",
    "16": "Pain Editor",
    "17": "Skill Chip",
    "18": "Tactile Boost",
    "19": "Cybereye",
    "20": "Anti-Dazzle",
    "21": "Chyron",
    "22": "Color Shift",
    "23": "Dartgun",
    "24": "Image Enhance",
    "25": "Low Light/IR/UV",
    "26": "MicroOptics",
    "27": "MicroVideo",
    "28": "Radiation Detector",
    "29": "Targeting Scope",
    "30": "TeleOptics",
    "31": "Virtuality",
    "32": "Cyberaudio Suite",
    "33": "Amplified Hearing",
    "34": "Audio Recorder",
    "35": "Bug Detector",
    "36": "Homing Tracer",
    "37": "Internal Agent",
    "38": "Level Damper",
    "39": "Radio Communicator",
    "40": "Radio Scanner/Music Player",
    "41": "Radar Detector",
    "42": "Scrambler/Descrambler",
    "43": "Voice Stress Analyzer",
    "44": "Audio Vox",
    "45": "Contraceptive Implant",
    "46": "Enhanced Antibodies",
    "47": "Cybersnake",
    "48": "Gills",
    "49": "Grafted Muscle and Bone Lace",
    "50": "Independent Air Supply",
    "51": "Midnight Lady Sexual Implant",
    "52": "Mr. Studd Sexual Implant",
    "53": "Nasal Filters",
    "54": "Radar/Sonar Implant",
    "55": "Toxin Binders",
    "56": "Vampyres",
    "57": "Hidden Holster",
    "58": "Skin Weave",
    "59": "Subdermal Armor",
    "60": "Subdermal Pocket",
    "61": "Cyberarm",
    "62": "Standard Hand",
    "63": "Big Knucks",
    "64": "Cyberdeck",
    "65": "Grapple Hand",
    "66": "Medscanner",
    "67": "Popup Grenade Launcher",
    "68": "Popup Melee Weapon",
    "69": "Popup Shield",
    "70": "Popup Ranged Weapon",
    "71": "Quick Change Mount",
    "72": "Rippers",
    "73": "Scratchers",
    "74": "Shoulder Cam",
    "75": "Slice 'N Dice",
    "76": "Subdermal Grip",
    "77": "Techscanner",
    "78": "Tool Hand",
    "79": "Wolvers",
    "80": "Cyberleg",
    "81": "Standard Foot",
    "82": "Grip Foot",
    "83": "Jump Booster",
    "84": "Skate Foot",
    "85": "Talon Foot",
    "86": "Web Foot",
    "87": "Hardened Shielding (Cyber Leg)",
    "88": "Plastic Covering (Cyber Leg)",
    "89": "Realskinn Covering (Cyber Leg)",
    "90": "Superchrome Covering (Cyber Leg)",
    "91": "Artificial Shoulder Mount",
    "92": "Implanted Linear Frame β (Beta)",
    "93": "Implanted Linear Frame ∑ (Sigma)",
    "94": "MultiOptic Mount",
    "95": "Sensor Array",
    "96": "Hardened Shielding (Cyber Arm)",
    "97": "Plastic Covering (Cyber Arm)",
    "99": "Superchrome Covering (Cyber Arm)"
};

const CLOTHING_TYPES = new Map();
CLOTHING_STYLES.map((styleName, styleIndex) => {
    CLOTHING_PIECES.map((pieceName, pieceIndex) => {
        CLOTHING_TYPES.set(pieceIndex * 10 + styleIndex, `${styleName} ${pieceName}`);
    });
});


/* ---------- index of every item Foundry knows about ---------- */

// Companion names that are the same item under another name in the system.
const ALIASES = { "carryall bag": "Carryall" };

// Weight/grade words that make a different item (Light Metalgear is not Metalgear; Heavy Armorjack is not Light).
const GRADE = ["light", "medium", "heavy", "very", "poor", "excellent", "superheavy"];
const grades = (n) => GRADE.filter((g) => new RegExp(`(^|[ (])${g}([ )]|$)`).test(n)).sort().join(",");
const sameGrade = (a, b) => grades(a) === grades(b);

const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[-_/]/g, " ").replace(/[^a-z0-9()∑β ]+/g, "").replace(/\s+/g, " ").trim();
let INDEX = null;

/** Builds (once per import) a list of { name, n, type, uuid, pack, label } for world items and all Item compendiums. */
export async function buildItemIndex() {
    const entries = [];
    for (const it of game.items) entries.push({ name: it.name, n: norm(it.name), type: it.type, uuid: it.uuid, pack: null, label: "World" });
    for (const pack of game.packs.filter((p) => p.documentName === "Item")) {
        const idx = await pack.getIndex({ fields: ["type", "flags.cpr-companion-importer-dmbank.companionSource", "flags.cpr-companion-importer-dmbank.companionId"] });
        for (const e of idx) {
            const f = e.flags?.["cpr-companion-importer-dmbank"];
            // companionId looks like "gear:PersonalCarePak" or "ammo:BasicRifle:Rifle"; the export's item.type is "PersonalCarePak".
            const [kind, id] = (f?.companionId ?? "").split(":");
            entries.push({ name: e.name, n: norm(e.name), type: e.type, uuid: e.uuid ?? `Compendium.${pack.collection}.Item.${e._id}`, pack: pack.collection, label: pack.metadata.label,
                source: f?.companionSource ?? null, cid: id ? id.toLowerCase() : null, ckind: kind || null });
        }
    }
    INDEX = entries;
    return entries;
}

const SYSTEM_TYPE = { clothing: "clothing", armor: "armor", gear: "gear", program: "program", weapon: "weapon",
    ammunition: "ammo", cyberware: "cyberware", cybergear: "cyberware", vehicle: "vehicle" };

/** Prefer the right item type, then world items, then the system's core packs, then anything else. */
function rank(list, itemType) {
    const want = SYSTEM_TYPE[itemType];
    const score = (e) => (e.type === want ? 0 : 10) + (e.pack == null ? 0 : e.pack.startsWith(`${sys()}.core_`) ? 1 : e.pack.startsWith(`${sys()}.`) ? 2 : e.pack === "world.companion-items" ? 2.5 : 3);
    return [...list].sort((a, b) => score(a) - score(b));
}

function exactMatches(name, itemType) {
    const n = norm(name);
    let hits = INDEX.filter((e) => e.n === n);
    if (!hits.length && itemType === "armor") {
        // The export says "Light Metalgear Body" / "... Head"; the system says "(Body)" / "(Head)";
        // the Companion's store (and the Companion Items compendium) says "Armor" / "Helmet".
        const m = n.match(/^(.*?) (\(body\)|\(head\)|body|head|armor|helmet)$/);
        if (m) {
            const head = /head|helmet/.test(m[2]);
            const alts = head ? [`${m[1]} (head)`, `${m[1]} helmet`, `${m[1]} head`] : [`${m[1]} (body)`, `${m[1]} armor`, `${m[1]} body`, m[1]];
            hits = INDEX.filter((e) => alts.includes(e.n));
        }
    }
    // Spacing differs between the Companion and the system ("Personal Care Pak" / "Personal CarePak").
    if (!hits.length) {
        const c = n.replace(/[ ()]/g, "");
        hits = INDEX.filter((e) => e.n.replace(/[ ()]/g, "") === c);
    }
    return rank(hits, itemType);
}

// Export keys -> the kinds used in the Companion Items compendium's companionId.
const CID_KIND = { clothing: ["clothing"], armor: ["armor"], gear: ["gear"], program: ["program"], weapon: ["weapon"],
    ammunition: ["ammo"], cyberware: ["cyberware", "clothing"], vehicle: ["vehicle"] };

/** Exact match on the Companion's own item id (needs the Companion Items compendium). */
function byCompanionId(item, itemType) {
    const id = String(item?.type ?? "").toLowerCase();
    if (!id || id === "customitem") return null;
    const kinds = CID_KIND[itemType] ?? [];
    return INDEX.find((e) => e.cid === id && kinds.includes(e.ckind)) ?? INDEX.find((e) => e.cid === id) ?? null;
}

/** Similarity on letter pairs (0..1), used to offer the closest items when nothing matches exactly. */
function similarity(a, b) {
    const pairs = (s) => { const p = new Map(); for (let i = 0; i < s.length - 1; i++) { const k = s.slice(i, i + 2); p.set(k, (p.get(k) ?? 0) + 1); } return p; };
    const A = pairs(a), B = pairs(b);
    let hit = 0, total = 0;
    for (const [k, v] of A) { hit += Math.min(v, B.get(k) ?? 0); total += v; }
    for (const v of B.values()) total += v;
    return total ? (2 * hit) / total : 0;
}

function closest(name, itemType, count = 8) {
    const n = norm(name), want = SYSTEM_TYPE[itemType];
    return INDEX.filter((e) => !["armor", "weapon"].includes(e.type) || sameGrade(n, e.n))
        .map((e) => ({ e, s: similarity(n, e.n) + (e.type === want ? 0.08 : 0) }))
        .filter((x) => x.s > 0.3).sort((a, b) => b.s - a.s).slice(0, count).map((x) => x.e);
}

/** Finds the Foundry item for a Companion item: exact name, then the importer's name fixes, then asks. */
async function findItem(itemName, itemType, state, depth = 0, display = itemName) {
    const aliased = ALIASES[norm(itemName)] ?? itemName;
    const normalized = normalizeItemName(aliased, itemType);
    const exact = exactMatches(normalized, itemType);
    const want = SYSTEM_TYPE[itemType];
    if (exact.length === 1 || (exact.length > 1 && exact.filter((e) => e.type === want).length === 1)) return exact.find((e) => e.type === want) ?? exact[0];
    if (exact.length > 1) return exact[0];
    if (depth === 0 && itemType === "ammunition" && !normalized.includes("(")) {
        const r = await findItem(normalizeAmmunitionQualifier(normalized), itemType, state, 1);
        if (r) return r;
    }
    if (depth === 0) {
        const unbranded = /^[A-Z]/.test(normalized) ? removeBrand(normalized) : "";
        if (unbranded && unbranded !== normalized) {
            const hit = exactMatches(normalizeItemName(unbranded, itemType), itemType).filter((e) => sameGrade(norm(normalized), e.n));
            if (hit.length) return hit[0];
        }
    }
    if (depth > 0) return null;
    const near = closest(normalized, itemType);
    // "Grafted Muscle Bone Lace" vs "Grafted Muscle and Bone Lace": close enough to take without asking.
    if (near[0] && near[0].type === want && sameGrade(norm(normalized), near[0].n) && similarity(norm(normalized), near[0].n) >= 0.88 && (!near[1] || similarity(norm(normalized), near[1].n) < 0.88)) return near[0];
    if (state.skipAll) return null;
    // No match: the 2045 compendiums don't have Edgerunners Mission Kit gear, which this table leaves out.
    if (await askCemk(display, itemType)) { state.cemk?.push(display); return null; }
    const choice = await pickItem(display, itemType, near);
    if (choice === "skip-all") { state.skipAll = true; return null; }
    if (choice === "custom") return { custom: true };
    return choice ?? null;
}

async function addOrUpdate(actor, entry, quantity, opts = {}) {
    const existing = actor.items.getName(entry.name);
    // Items already on the sheet before this import are updated, not doubled; a second copy of the
    // same cyberware in one export (two Grafted Muscle and Bone Lace) is added as its own item.
    if (existing && !(opts.state?.added?.has(entry.name) && existing.type === "cyberware")) {
        if (quantity !== undefined && existing.type !== "cyberware") await existing.update({ "system.amount": quantity });
        return null;
    }
    const doc = await fromUuid(entry.uuid);
    if (!doc) return null;
    const data = doc.toObject();
    delete data._id;
    if (quantity !== undefined && data.system && "amount" in data.system) data.system.amount = quantity;
    if (opts.equipped !== undefined && data.system && "equipped" in data.system) data.system.equipped = opts.equipped ? "equipped" : "carried";
    const [created] = await actor.createEmbeddedDocuments("Item", [data]);
    opts.state?.added?.add(entry.name);
    return created;
}

/* ---------- old (v1) Companion exports: numeric ids ---------- */

async function importV1Type(data, actor, key, getItemName) {
    const created = [];
    for (const piece of data[key] ?? []) {
        const name = getItemName(piece);
        if (!name) { ui.notifications.warn(`Unknown ${key} in the export, skipped`); continue; }
        const packKey = name.includes("Cyberchair") ? "cyberchairs" : key;
        const pack = game.packs.get(`${sys()}.${V1_PACKS[packKey]}`);
        const e = pack?.index.getName(name);
        const entry = e ? { name: e.name, uuid: e.uuid ?? `Compendium.${pack.collection}.Item.${e._id}` } : exactMatches(name, key)[0];
        if (!entry) { ui.notifications.warn(`Couldn't find ${name} for ${actor.name}`); continue; }
        const item = await addOrUpdate(actor, entry, piece.quantity);
        if (item) created.push(item);
    }
    return created;
}

export async function importItems(data, actor) {
    await importV1Type(data, actor, "clothing", (p) => CLOTHING_TYPES.get(p.clothing_type_id));
    await importV1Type(data, actor, "armor", (p) => ARMOR_TYPES[Number(p.armor_type_id)]);
    await importV1Type(data, actor, "gear", (p) => GEAR_TYPES[p.gear_type_id]);
    await importV1Type(data, actor, "program", (p) => PROGRAM_TYPES[p.program_type_id]);
    await importV1Type(data, actor, "weapon", (p) => WEAPON_TYPES[p.weapon_type_id] && WEAPON_TYPES[p.weapon_type_id] + WEAPON_QUALITY[p.quality]);
    await importV1Type(data, actor, "ammunition", (p) => AMMO_TYPES[p.ammunition_type_id]);
    return await importV1Type(data, actor, "cybergear", (p) => CYBERWARE_TYPES[p.cybergear_type_id]);
}

/* ---------- current (v2) Companion exports: item names ---------- */

const ITEMS_KEYS = [
    "clothing", "armor", "gear", "programs", "weapons", "ammunition", "cyberware", "vehicles"
];

// Unused
const AMMO_QUALIFIERS = [
    "Acid",
    "Arachnid",
    "Basic",
    "Biotoxin",
    "Expansive",
    "EMP",
    "Flashbang",
    "Incendiary",
    "Poison",
    "Rubber",
    "Sleep",
    "Smart",
    "Smoke",
    "Security",
    "Teargas",
]

const MULTI_WORD_AMMO_QUALIFIERS = [
    "Armor Piercing",
    "Improved Smart",
]

const SINGULAR_CLOTHING_TYPES = [
    "Hat",
    "Top",
]

const CAMELCASE_FIXES = [
    "Sov Oil",
    "Kill Strom",
    "Mod Fire",
    "Gun Mart",
    "Mecha Man",
    "Ameri Car",
    "Econo Compact",
    "K Tech",
    "Venture Ware",
    "Slam Dance",
]

const MULTI_WORD_BRANDS = [
    "constitution arms",
    "tsunami arms",
]

const MULTI_WORD_REMOVE_BRAND_REGEX = new RegExp(`^(${MULTI_WORD_BRANDS.join("|")}) `, "i");

const SINGULAR_CLOTHING_FIX_REGEX = new RegExp(`(${SINGULAR_CLOTHING_TYPES.join("|")})s`, "i");

const CAMELCASE_FIX_REGEX = new RegExp(`(${CAMELCASE_FIXES.join("|")})`, "gi");

function extractItemName(item) {
    let itemName = item.type.replace(/([A-Z0-9])(?=[a-z0-9])/g, ' $1').trim()
    if (itemName === "SelfICE") {
        return "Self-ICE";
    }
    const camelCaseFix = itemName.matchAll(CAMELCASE_FIX_REGEX);
    for (const fix of (camelCaseFix ?? [])) {
        itemName = itemName.replace(fix[0], fix[0].replace(" ", ""));
    }
    // As a simple heuristic, if the item has a description it is probably a non-standard/exotic/branded
    // item, which might be high or low quality without having that in the name.
    if (item.quality && !item.description && item.quality !== "Standard") {
        itemName += ` (${item.quality})`;
    }
    return itemName;
}

function normalizeItemName(itemName, itemType) {
    if (itemType === "clothing") {
        itemName = itemName.replace(SINGULAR_CLOTHING_FIX_REGEX, "$1");
    }
    if (itemType === "weapon" && itemName.endsWith(" Weapon")) {
        if (!itemName.includes("Hurricane Assault"))
        itemName = itemName.slice(0, -7);
    }
    if (itemType === "armor") {
        if (itemName === "Bodyweight Suit Body") {
            return "Bodyweight Suit";
        }
        itemName = itemName.replace(/ Helmet$/, " (Head)");
    }
    return itemName;
}

function normalizeAmmunitionQualifier(name) {
    for (const qualifier of MULTI_WORD_AMMO_QUALIFIERS) {
        if (name.startsWith(`${qualifier} `)) {
            return name.slice(qualifier.length + 1) + ` (${qualifier})`;
        }
    }
    const words = name.split(" ");
    return words.slice(1).join(" ") + ` (${words[0]})`;
}

function removeBrand(normalized) {
    if (MULTI_WORD_REMOVE_BRAND_REGEX.test(normalized)) {
        return normalized.replace(MULTI_WORD_REMOVE_BRAND_REGEX, "");
    }
    return normalized.split(" ").slice(1).join(" ")
}

function isExactMatch(searchResult, targetName, itemType) {
    const resultName = searchResult.toLowerCase().replace("-", " ");
    const itemName = targetName.toLowerCase().replace("-", " ");
    if (itemType === "armor" && resultName !== itemName) {
        const normalizedItemName = itemName.replace(/ (armor|body)$/i, " (body)")
        // console.debug(`Comparing ${resultName} to normalized armor ${normalizedItemName}`)
        return resultName === normalizedItemName;
    }
    return resultName === itemName;
}


/** Imports v2 items; returns { created, missing }. Cyberware comes back in created so it can be installed. */
export async function importItemsV2(data, actor) {
    const state = { skipAll: false, added: new Set(), cemk: [] };
    const created = [], missing = [], custom = [];
    for (const key of ITEMS_KEYS) {
        const itemType = key.replace(/s$/, "");
        for (const item of Object.values(data[key] ?? {})) {
            // Custom items made in the Companion: add them as plain gear with their name and description.
            if (item.type === "CustomItem") {
                // A custom item named after a catalog item ("Husafell" -> Húsafell Hydraulic Underjack): offer the real one.
                const real = catalogForCustom(item.name);
                if (real && await askUseCatalog(item.name, real)) {
                    const doc = await addOrUpdate(actor, real, item.quantity, { state, equipped: item.equipped });
                    if (doc) created.push(doc);
                    continue;
                }
                const doc = await createCustomItem(actor, item);
                if (doc) { created.push(doc); custom.push(doc.name); }
                continue;
            }
            // Named items (Black Chrome exotics like "Rostović DB-2 Satara Shotgun") try their own name first.
            let entry = null;
            // (Not for plain items with a quality: "Assault Rifle" + Excellent must find "Assault Rifle (Excellent)".)
            const plainWithQuality = item.quality && item.quality !== "Standard" && !item.description;
            // Best: the Companion's own id, when the Companion Items compendium is built. Not for a weapon with a
            // quality other than Standard: the compendium has the Standard one, the system has "(Excellent)".
            if (!plainWithQuality && !(item.quality && item.quality !== "Standard")) entry = byCompanionId(item, itemType);
            if (!entry && item.name && !plainWithQuality) entry = await findItem(item.name, itemType, state, 1);
            const name = extractItemName(item);
            const shown = item.name || name.charAt(0).toUpperCase() + name.slice(1);
            if (!entry) entry = await findItem(name, itemType, state, 0, shown);
            if (entry?.custom) {
                const doc = await createCustomItem(actor, { ...item, name: shown }, SYSTEM_TYPE[itemType] ?? "gear");
                if (doc) { created.push(doc); custom.push(doc.name); }
                continue;
            }
            if (!entry) { if (!state.cemk.includes(shown)) missing.push(shown); continue; }
            // The Companion Items compendium knows which items come from the Edgerunners Mission Kit (a 2045 product).
            if (entry.source === "Edgerunners Mission Kit" && !INDEX.some((e) => e.n === entry.n && e.source !== "Edgerunners Mission Kit")) {
                if (await askCemk(shown, itemType, true)) { state.cemk.push(shown); continue; }
            }
            const doc = await addOrUpdate(actor, entry, item.quantity, { state, equipped: item.equipped });
            if (doc) created.push(doc);
        }
    }
    return { created, missing, custom, cemk: state.cemk };
}

/** The one catalog item a custom item's name points to: same name, or its name is the start of exactly one item's name. */
function catalogForCustom(name) {
    const n = norm(name);
    if (n.length < 4) return null;
    const exact = rank(INDEX.filter((e) => e.n === n), "gear");
    if (exact.length) return exact[0];
    const starts = INDEX.filter((e) => e.n.startsWith(n + " "));
    const names = [...new Set(starts.map((e) => e.n))];
    return names.length === 1 ? rank(starts, "gear")[0] : null;
}

async function askUseCatalog(customName, entry) {
    const esc = (t) => foundry.utils.escapeHTML?.(String(t)) ?? String(t);
    try {
        return await foundry.applications.api.DialogV2.confirm({
            window: { title: "Companion import: custom item" },
            content: `<p><b>${esc(customName)}</b> is a custom item in the Companion.</p>
                <p>Is it <b>${esc(entry.name)}</b>${entry.source ? ` (${esc(entry.source)})` : ""}? Yes adds that item instead of a blank custom one.</p>`,
            yes: { label: `Use ${esc(entry.name)}`, default: true },
            no: { label: "Keep it custom" },
            rejectClose: false,
        });
    } catch { return false; }
}

async function createCustomItem(actor, item, type = "gear") {
    const name = item.name?.trim() || "Custom Item";
    if (actor.items.getName(name)) return null;
    const notes = [item.description, item.longDescription].filter(Boolean).join("\n\n");
    const mods = item.modifier ?? {};
    const bits = [];
    for (const [k, v] of Object.entries(mods.modifyStatsBy ?? {})) bits.push(`${k} ${v > 0 ? "+" : ""}${v}`);
    for (const [k, v] of Object.entries(mods.modifySkillsBy ?? {})) bits.push(`${k.replace(/([a-z])([A-Z])/g, "$1 $2")} ${v > 0 ? "+" : ""}${v}`);
    const stats = [];
    if (item.damage) stats.push(`Damage ${item.damage}d6`);
    if (item.rateOfFire) stats.push(`ROF ${item.rateOfFire}`);
    if (item.magazineSize) stats.push(`Magazine ${item.magazineSize}`);
    if (item.handsRequired) stats.push(`Hands ${item.handsRequired}`);
    if (item.stoppingPowerMax) stats.push(`SP ${item.stoppingPowerMax}`);
    if (item.humanityLoss) stats.push(`Humanity Loss ${item.humanityLoss}`);
    if (item.quality && item.quality !== "Standard") stats.push(`${item.quality} quality`);
    if (stats.length) bits.unshift(...stats);
    const html = [notes && `<p>${foundry.utils.escapeHTML?.(notes) ?? notes}</p>`.replaceAll("\n", "<br>"),
        bits.length && `<p><b>From the Companion:</b> ${bits.join(", ")} (set these on the item by hand)</p>`].filter(Boolean).join("");
    const [doc] = await actor.createEmbeddedDocuments("Item", [{
        name, type, img: "icons/svg/item-bag.svg",
        system: { description: { value: html }, ...(type === "cyberware" ? {} : { amount: item.quantity ?? 1, equipped: item.equipped ? "equipped" : "carried" }) },
    }]);
    return doc;
}

/** Installs cyberware with the system's own prompt (Humanity Loss, slots): foundational pieces first. */
export async function installCyberware(actor, items) {
    const cw = items.filter((i) => i?.type === "cyberware" && !i.system.isInstalled);
    const order = [...cw.filter((i) => i.system.isFoundational), ...cw.filter((i) => !i.system.isFoundational)];
    for (const item of order) {
        try { await actor.installCyberware(item.id); } catch (e) { console.warn("CPR importer: install failed", item.name, e); }
    }
}
