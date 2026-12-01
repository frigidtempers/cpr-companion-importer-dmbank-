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

- Name and handle, stats, HP and Humanity
- Skill levels
- Lifepath (player characters) or notes (NPCs)
- Clothing, armor, gear, programs, weapons, ammo, cyberware and vehicles, matched by name against every Item
  compendium and your world items. When there isn't an exact match, a window lists the closest items to pick from
  (or type a name, skip it, or skip all the rest). No Quick Insert needed.
- Cyberware can be installed straight away with the system's own install prompt (Humanity Loss rolled, static or none),
  foundational pieces first. Untick it in the import window to install them yourself from the body scan.

Stats are written last, so Humanity and EMP match the Companion even after Humanity Loss from installing.

## Settings

- **Install cyberware after import** (per player): the default for the tick box in the import window.
- **Players can import** (world): players can import onto actors they own. Off: GM only.

## Known limits

- Custom skills and custom items from the Companion aren't created; they show up in the "Skipped" list.
- Lifepath import reads the Companion's text, so unusual entries may land in Role Lifepath.
- Role and rank aren't imported (the original importer doesn't either).

## Credits

- Original importer: Aaron Olkin, https://github.com/aolkin/cyberpunkred-importer (MIT).
- DM Bank Night City Edition system: DM Bank, forked from Cyberpunk RED – CORE by The Project Red Team.
- Cyberpunk RED Companion by Level Up Software. Cyberpunk RED © R. Talsorian Games.
  This module is unofficial and not affiliated with any of them.
