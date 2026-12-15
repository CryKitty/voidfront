# VOIDFRONT — Round 2 (Avary's first playtest notes, 2026-12-15)

Source: Avary played v1 on his phone (portrait screenshot supplied) within ~20 minutes of the Pages link going live. Every item below is his direct note. Believe the notes; fix exactly these.

1. **Select All layering bug.** The SELECT ALL button renders on the very top layer and overlaps other UI, including the pause menu. It must live inside the normal HUD/control layer, below any modal/menu, and be hidden whenever a menu or modal (pause, settings) is open.

2. **Unit costs not obvious.** Costs currently show as cryptic pairs like "80/0" under unit buttons. Every build/train button must show its cost explicitly with resource icons and labels (crystal icon + ORE amount, plasma icon + PLASMA amount, and supply where a unit uses supply). When the player cannot afford part of a cost, show that amount in red.

3. **Pacing and maps.** Matches move too fast, even Blitz. Requirements:
   - Bases start much further apart, at opposite ends of larger maps.
   - Real level design between the bases (see item 8 — rock formations, chokepoints, contested resource fields in the middle ground).
   - Both sides start with exactly 1 harvester and 100 Ore.
   - Gathering rate slowed by 20%.
   - Overall match tempo tuned down to match (Blitz should feel like a short match, not a rushed one).

4. **Greyed-out unavailable actions.** Any unit/building/research that cannot currently be trained or built (insufficient resources, missing prerequisite building, rank-locked) is rendered greyed/desaturated and disabled. It becomes fully colored and enabled the moment resources AND prerequisites are available. This state must update live as resources change.

5. **Production lives on the buildings.** Replace the global BUILD / TRAIN / SUPPORT tab model with contextual panels: tapping a building selects it and the command panel shows what THAT building does.
   - HQ → build/train Harvesters, the Build menu (new structures), and HQ-tied Support options.
   - Barracks → train infantry (Trooper, Lancer).
   - Factory → train Wraith, Bulwark, Siege Coil.
   - Tech Lab → research (Damage, Armor, Tier II).
   - Other buildings → their relevant info/actions, or a clean info panel if they have none.
   Keep this working in both Squad and Classic control modes, portrait and landscape.

6. **Rally (spawn) flags.** With a production building selected, a Flag button enters rally-set mode; tapping the map sets that building's rally point, shown as a visible flag marker. Newly trained units automatically move to their building's rally point on spawn. Rally is per-building and persists for the match.

7. **Auto-attack by default.** Combat units must attack enemies by default once an enemy is in range — no order required. Idle units engage enemies that enter their acquisition range, in both control modes. (This was intended in v1's Squad Mode; in practice it does not happen reliably — treat it as a bug and fix the behavior globally.)

8. **Proper terrain and pathfinding.** Implement a tile/grid terrain layer where rock formations are genuinely impassable, and A* (or equivalent) pathfinding so units and harvesters route around obstacles instead of moving direct with separation only. Use the terrain to create the level design in item 3: chokepoints and lanes between the two bases, resource fields placed to be contested. Keep performance smooth at the game's unit counts on a phone.

9. **Portrait top-bar blur bug.** In portrait mode the top bar (pause button + resources) renders blurred (see Avary's screenshot: the whole top strip is a green smear). Find the cause (backdrop-filter, scaling, or layer compositing on the portrait layout) and fix it — the top bar must render crisp in portrait, with correct safe-area spacing.

House rules: extend/update the node test suite for the changed behaviors (starting resources, gather rate, auto-attack, rally, affordability greying is UI — test the underlying availability logic). Open a PR against main and STOP — do not merge. Emma reviews first.
