# Cyberpunk RED Companion Importer (DM Bank)

Import characters and NPCs made in the **Cyberpunk RED Companion** (cyberpunkred.com and the iOS/Android apps)
onto character and mook sheets in the **DM Bank Night City Edition** system (`cyberpunk-red-core-dmbank`)
for Foundry VTT V13–V14.

This is an adaptation of [Cyberpunk RED Importer](https://github.com/aolkin/cyberpunkred-importer) by Aaron Olkin
(MIT licence), which works with the official Cyberpunk RED – CORE system. DM Bank's system is a fork of CORE v0.92.4,
so the character data lines up; this version is changed for the DM Bank system id, Foundry V13–V14 and a built-in
item search.

## Use

1. In the Companion, open the character and use **Export** to get a 6-character code.
2. In Foundry, open a character (or mook) sheet and click **Import** in the sheet's title bar
   (or right-click the actor in the Actors sidebar → **Import from Companion**).
3. Type the code. The window shows who it found; click **Import character**.

## What gets imported

- Name and handle, stats, HP, Humanity (current and max)
- Skill levels, including named skills: each language (the Companion's "Native" language is read from the
  lifepath's Languages line, e.g. Japanese), Local Expert (Your Home), Play Instrument (Singing), Martial Arts
  and Science. Missing ones are added from the system's compendiums.
- Roles with their ranks (e.g. Rockerboy 4, Exec 2), and the Companion's role is made the active role
- Eddies, Improvement Points and Reputation, each with a ledger line saying they came from the Companion
- Lifepath (player characters) or notes (NPCs); languages go under Cultural Origin
- Clothing, armor, gear, programs, weapons, ammo, cyberware and vehicles, with quantities and equipped/carried
  state, matched by name against every Item compendium and your world items:
  - Named items (Black Chrome exotics and branded gear) are looked up by their own name first.
  - Some Companion names are known aliases (Carryall Bag → Carryall).
  - Armor and weapons only match the same grade: Light Metalgear never becomes Metalgear, Heavy Armorjack never Light.
  - Very close names are taken automatically ("Grafted Muscle Bone Lace" → "Grafted Muscle and Bone Lace").
  - When nothing matches, it first asks whether the item is from the **Cyberpunk Edgerunners Mission Kit**; CEMK
    items are left out (listed at the end). Otherwise a window lists the closest items. Pick one, type a name, **Add as custom item** (keeps the
    Companion name, description and stats), skip it, or skip all the rest. No Quick Insert needed.
  - Two of the same cyberware in one export stay two items.
- Custom items made in the Companion become gear with their name and description; any stat or skill modifiers
  are written in the description to set up by hand.
- Cyberware can be installed straight away with the system's own install prompt (Humanity Loss rolled, static
  or none), foundational pieces first. Untick it in the import window to install them yourself from the body scan.
- The Companion portrait becomes the actor and token image (saved to `companion-portraits/` in your Data folder;
  needs permission to upload files).

Stats are written last, so Humanity matches the Companion even after Humanity Loss from installing. With DM Bank's
"EMP follows Humanity" setting on, EMP is then set from Humanity by the system (Humanity 62 → EMP 6).

## Companion Items compendium (optional, private data)

If your GM has a private Companion items data file (`cpr-companion-data/companion-items.json` in the Data folder),
the module offers to build a world compendium, **Companion Items**, on the next load. It has every item in the
Companion's catalog (weapons, armor, clothing, cyberware, gear, drugs, cyberdecks, programs, vehicles and upgrades) with the
Companion's descriptions and stats, sorted into folders. Items your system already has are copies of the system's
own item (same mechanics), with the Companion's text. The importer then finds DLC items without asking, and knows
which items come from the Edgerunners Mission Kit so it can offer to skip them.

### Cyberpets

The eight Interface RED 5 Cyberpets are also built as mook actors in a second world compendium, **Companion Cyberpets**:
stats, HP, skills, natural attacks, armor and their cyberware installed. Drag one to the map or the Actors tab.

### Bioexotic and FantaForm packages

Package items (in the compendium's *Bioexotic Packages* folder) list their cyberware. Drop one on a character and the
module offers to install it: it adds every piece, installs each into the right limb, eye, cyberaudio suite or chipware
socket, and takes the package's Humanity Loss once instead of each piece's. Pieces the character already has are skipped
and lower the loss by 2 each (4 for Borgware). A whispered chat card lists anything that couldn't be installed.

The data file is not part of this module and is not distributed with it. Rebuild any time from
**Configure Settings → Companion Items compendium → Build or rebuild**.

## Settings

- **Install cyberware after import** (per player): the default for the tick box in the import window.
- **Players can import** (world): players can import onto actors they own. Off: GM only.
- **Companion items data file** (world): where the private data file is. Default `cpr-companion-data/companion-items.json`.

## Known limits

- Custom skills and custom items from the Companion aren't created; they show up in the "Skipped" list.
- Lifepath import reads the Companion's text, so unusual entries may land in Role Lifepath.
- Without the Companion Items compendium, items newer than the system's compendiums (recent DLC) aren't there to match; add them as custom items.
- Critical injuries, vehicles' own stats and cyberdeck programs' slots aren't set.

## Credits

- Original importer: Aaron Olkin, https://github.com/aolkin/cyberpunkred-importer (MIT).
- DM Bank Night City Edition system: DM Bank, forked from Cyberpunk RED – CORE by The Project Red Team.
- Cyberpunk RED Companion by Level Up Software. Cyberpunk RED © R. Talsorian Games.
  This module is unofficial and not affiliated with any of them.
