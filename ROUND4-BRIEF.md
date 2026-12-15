# VOIDFRONT — Round 4 (Avary's third playtest notes + new mode, 2026-12-15)

Part A is fixes from his round-3 playtest screenshot. Part B is a NEW GAME MODE — it must not change the classic modes' rules or feel. Classic modes stay exactly as they are except for the Part A UI/art changes, which apply everywhere.

## Part A — Fixes

1. **Group-select buttons: hide the ones you don't have.** A per-type button renders ONLY when the player currently owns at least one unit of that type. Zero-count types show no button at all (today's row of "0" buttons wastes battlefield space). Buttons appear/disappear live as units are built and lost. The ALL button shows only when the player owns at least one combat unit; if the player owns no units at all, the whole bar is hidden.

2. **One console: merge the top bar into the bottom, and make the bottom SMALLER.** Major HUD redesign is explicitly authorized if it makes the HUD less obstructive. Requirements:
   - The separate top bar is GONE. Everything it carried (match timer, Ore / Plasma / Supply readouts, pause button) moves into the bottom console.
   - The bottom console's total height must NOT grow — target at least ~20% shorter than the current bottom console, so the battlefield gains the old top bar's height plus that savings, in both portrait and landscape.
   - Suggested shape (Codex may improve it, but the height budget and content list are the spec): one slim console row — small minimap, compact selection card (portrait + name + HP bar), the selected building's command panel / unit commands, group-select buttons (item 1) along the console's edge, and the resources + timer + pause as a compact chip cluster inside the console (small icons + numbers, pause stays a small square button). Drop decorative padding and dead space before dropping information.
   - Nothing the player could see or tap before may be lost: timer, all three resources, pause, minimap, selection info, commands, group select.
   - The round-3 header work is superseded by this: with no top bar, there is no separate header layer to blur. Keep the console itself on the same plain, untransformed, opaque layer discipline.

3. **Buildings: distinct silhouettes + active animations.** Today the buildings read as the same grey-purple block. Give each building a silhouette and details that say what it does, in the existing PS1 sprite style:
   - HQ: command tower — tall, radar dish, antenna (largely keep, it's the most distinct).
   - Refinery: storage tanks + smokestacks beside a processing block.
   - Barracks: long, low bunker with a wide door and a light strip.
   - Factory: wide hangar with an overhead gantry crane and a big bay door.
   - Supply Depot: stacked supply pods/crates with a beacon mast.
   - Turret: dedicated gun emplacement — rotating gun head on a low base.
   - Tech Lab: dome + antenna array + dishes.
   Animate each building WHILE IT IS ACTIVE, so a glance shows what the base is doing: Barracks door lights sweep/glow while its queue is training; Factory gantry slides and bay sparks while producing; Refinery stacks puff and a tank gauge fills around harvester deposits; Tech Lab dish rotates and dome pulses while researching; HQ dish sweeps and its trainer light runs while a harvester is queued; Turret head tracks its current target and recoils on fire; Supply Depot beacon blinks (it is always "active"). Idle buildings are still. Keep animations cheap — sprite swaps/offsets, no per-frame canvas filters.

## Part B — New mode: HERO CLASH

A separate mode on the mode-select screen. Classic modes untouched.

Premise: there is no HQ to protect — each side's core is a HERO unit, a female field commander (strong, large sprite, distinct from every unit). She is the army's heart: units spawn around her and follow her.

Rules:
- Each side starts with its Hero on its side of the map and a small starting escort. There is no HQ building in this mode; each side keeps a **Core Pylon** structure in its base — a mostly passive objective anchor (light defense only).
- **Win:** your Hero enters the enemy base zone and completes a channel on the enemy Core Pylon (channel ~10 seconds, Hero must stay in range and alive; taking heavy damage doesn't interrupt, but leaving range or dying does — progress decays). **Lose:** your Hero dies. The enemy Hero plays by the same rules against your Pylon. Hero HP is large; she is tanky but not immortal, and her HP bar is always visible on the console when not selected.
- **Escort:** reinforcements spawn at the player's Hero periodically (a trickle that alternates unit types from the unlocked roster) and cost nothing; the player can also spend Ore — gathered by escort harvesters delivering to the Hero herself — to call a specific unit immediately. Escort units automatically follow the Hero in a loose formation, auto-attack enemies in range (round-2 behavior), and return to her when threats clear. The player commands the HERO directly (tap to move, tap enemy to attack); escort units are not individually selectable in this mode — group-select buttons (Part A) instead select escort by type and issue them a shared move/attack order, after which they resume following.
- **Roguelite upgrades (Vampire Survivors style):** the Hero earns XP from kills by her and her escort. On level-up, the game slows to a crawl and offers a choice of 1 of 3 upgrades from a pool (stackable where sensible): +damage, +attack speed, +max HP & heal, +move speed, +armor, faster escort trickle, +1 escort projectile (multishot), repair aura (slowly heals nearby escort and structures), wider auto-attack acquisition, ballistic splash. Choices are permanent for the match, shown as small icons on the Hero's console card. No meta-currency — upgrades live and die with the match.
- **Dig sites:** 2-3 neutral ruins/cache structures placed on the map (contested ground). A Hero standing at one channels briefly to excavate it, granting a free upgrade choice (same 1-of-3 flow) — first Hero to dig it claims it; then it's spent. These are the comeback/tempo lever: a losing Hero can gamble on a dig instead of a straight fight.
- **Enemy Hero AI:** mirrors the player — escorts herself, farms kills to level, picks upgrades (hidden), pushes toward the player's Pylon when stronger, retreats to heal slowly near her own Pylon when weak, and will contest dig sites. Difficulty follows the existing AI difficulty settings.
- Mode length target: ~8-12 minutes. Balance the trickle, XP curve, and channel time to land there; state the tuning numbers in the PR.

Tests: extend the node suite for — zero-count group buttons hidden (state-level), console contains all former top-bar elements (DOM-level), Hero mode win by completed channel, lose on Hero death, escort spawn trickle + follow behavior, XP level-up granting exactly one chosen upgrade, dig site single-claim, and classic modes unaffected (existing suite green).

House rules: open a PR against main and STOP — do not merge. Emma reviews first, under Avary's standing rule: pass = merge, fail = itemized reasons back to Codex.
