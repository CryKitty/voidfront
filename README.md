# VOIDFRONT
A classic dark sci-fi RTS for mobile browsers. No bullshit, just RTS.

## Run locally

From the repository root run `python3 -m http.server 8000` and open http://localhost:8000 in a modern browser. The game uses native JavaScript modules, Canvas 2D and CSS. Keep the supplied PNG beside index.html as it provides the menu backdrop and sprite atlas. There is no install or build step.

## First match

Choose Deploy → Campaign → First Light for a guided game. Your two trucks start on ore and plasma routes. Select a truck and issue an order on a resource to change its route. A refinery receives deliveries and improves yields. Prices show ore / plasma. Pick a building and click or tap inside the base radius. The starting HQ is the objective even if you add another production HQ.

Barracks train Troopers and anti-armor Lancers. A Factory adds Wraiths. A Tech Lab enables Bulwarks, unlocked Siege Coils and the Support research panel. Add Supply Depots for eight more population each. Select an army, use the minimap to jump east and order an attack on the red HQ. Endurance instead measures time until your original HQ falls.

- Classic defaults on desktop. Click or drag a box to select and right-click to issue orders. Pan with WASD or middle drag. Ctrl + 1–3 stores groups and 1–3 recalls them.
- Squad defaults on touch. Tap a unit for its visible type group, or Select All for visible combat units. Tap terrain to move or an enemy to attack. Drag to pan.
- Tap the minimap to jump. B, T and U open Build, Train and Support. Q selects combat units, H returns home and Escape cancels placement or pauses. Switch controls in Settings.

Rank and control preferences stay in this browser's localStorage. Completed matches earn one XP per six seconds plus 100 for victory or 40 for defeat. Each 100 XP adds a rank. Ranks 2–5 unlock tier II research, Siege Coil, hard AI and a harder campaign variant respectively. Add mission definitions in the missions array in engine.js.

## Tests

Run `node --test` with Node 24. The simulation tests run without a browser.
