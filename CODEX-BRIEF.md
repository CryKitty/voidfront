# VOIDFRONT — Codex Build Brief v1

Approved by Avary, 2026-12-14. Visual reference: `mockup-a-faithful-ps1.png` (direction A, approved as-is).

## What it is
A classic real-time strategy game playable in a mobile browser (webapp), dark sci-fi, StarCraft as the reference game. No P2W, no gacha, no premium currency, no menu-tapping progression. A modern RTS that happens to be mobile-friendly.

## Visual direction (APPROVED — mockup A, "Faithful PS1")
- Authentic PS1-era look, like an MGS1-era screenshot: grainy/dithered rendering, chunky low-resolution textures, angular low-poly-feeling units and buildings, limited dark palette (charcoal rock, gunmetal, olive).
- Olive-and-teal military HUD, exactly in the mockup's language: top resource bar, bottom-left square minimap, bottom-center selected-unit panel with portrait + HP bar, bottom-right BUILD / TRAIN / SUPPORT panel.
- Blue glowing ore crystals as the harvest resource; harvester trucks visibly carry loads.
- Player units marked green (selection rings + green HP bars), enemies marked red.
- Technical cheat: render at low internal resolution and upscale with pixelation + dithering + subtle grain so the PS1 feel is cheap and fast on a phone GPU. HUD buttons must still be large enough for thumbs (functional requirement, not a style change).

## Core loop (classic, full economy)
- Harvesters gather Ore from crystal fields and Plasma from vents; Supply caps population (supply buildings raise it).
- Buildings: HQ, Refinery, Barracks, Factory, Supply Depot, Turret, Tech Lab (unlocks tier-2 units/upgrades).
- Units (6): Harvester, Trooper (basic infantry), Lancer (ranged anti-armor), Wraith (fast flanker), Bulwark (tanky mech), Siege Coil (artillery, meta-unlock).
- Tech: at least +damage and +armor upgrades at the Tech Lab.
- Win = destroy the enemy HQ. Lose = your HQ falls.

## Modes (one engine, one map family)
- Blitz: small map, ~5 minutes.
- Skirmish: standard map, ~10-15 minutes.
- Endurance: endless escalating waves against your base, score = time survived.
- Campaign: Mission 1 = guided skirmish with a short text briefing; structure must allow adding missions without engine changes.

## AI (v1 scope)
Scripted but competent: harvests, follows a build order, expands production, attacks in escalating waves, defends its base. No multiplayer in v1.

## Controls (adaptive — Avary's spec)
- Touch devices default to Squad Mode: tap selects a squad (same-type group / all on-screen combat units via a select-all button), tap ground = move, tap enemy = attack; units auto-acquire targets in range and hold position intelligently.
- Desktop defaults to Classic Mode: drag-box select, right-click move/attack, hotkeys, control groups 1-3.
- Manual toggle between modes in settings. Portrait and landscape both supported; landscape on a folding phone (Duo) should use the wide HUD layout from the mockup.

## Meta-progression (play-earned only)
- Commander Rank increases by playing/finishing matches. Unlocks are automatic at rank thresholds (Siege Coil, tier-2 tech, harder AI, campaign missions). One progression screen. No currencies to spend, no chests, no daily tasks.

## Out of scope for v1
Second faction, multiplayer, ads (a main-menu-only banner may come later — leave a clean placeholder slot in the main menu layout, no ad code), account system. Save meta-progression locally on device.

## Deliverable
A playable webapp: main menu → mode select → a full skirmish playable start-to-finish (harvest → build → tech → attack → victory/defeat), plus Blitz and Endurance using the same engine, campaign Mission 1, and saved Commander Rank.
