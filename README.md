# VOIDFRONT
A classic dark sci-fi RTS for mobile browsers. No bullshit, just RTS.

## Run locally

From the repository root run `python3 -m http.server 8000` and open http://localhost:8000 in a modern browser. The game uses native JavaScript modules, Canvas 2D and CSS. Keep the supplied PNG beside index.html as it provides the menu backdrop and sprite atlas. There is no install or build step.

## First match

Choose Deploy → Campaign → First Light for a guided game. Each side starts with 100 Ore, 100 Plasma and one truck mining Ore. Select HQ to train a second truck for Plasma. Select a truck and issue an order on a resource to change its route. A refinery receives deliveries and improves yields. Select HQ → Build. Choose a structure and place it inside the base radius. Construction takes √(Ore + Plasma) − 1 seconds. Wait until the scaffolding clears before using the structure. The starting HQ is the objective even if you add another production HQ.

With a mouse, hover over a building, unit or research tile to inspect it and click once to order. On touch, tap once to inspect and again to order. A production building holds five units including the one in progress. Each order reserves its cost and supply immediately.

Barracks train Troopers and anti-armor Lancers. A Factory adds Wraiths and Welders. Order a Welder to a damaged building to restore its hull. Idle Welders repair nearby structures automatically. Select a Tech Lab to research damage and armor. It also unlocks Bulwarks and rank-eligible Siege Coils at the Factory. HQ → Support repairs the selected HQ or selects nearby defenders. Select Flag at an HQ, Barracks or Factory and tap open ground or the minimap to route future units there. A rallied truck waits for a resource order on arrival. Add Supply Depots for eight more population each. Select an army, use the minimap to jump east and order an attack on the red HQ. Endurance instead measures time until your original HQ falls.

- Classic defaults on desktop. Click or drag a box to select and right-click to issue orders. Pan with WASD or a two-finger trackpad scroll. Ctrl + 1–3 stores groups and 1–3 recalls them.
- Squad defaults on touch. Tap a truck individually or a soldier for its visible type group, or use a sprite button for every unit of that type across the map. ALL selects all combat units. Tap terrain to move or an enemy to attack. Drag with two fingers to pan.
- Tap the minimap to jump. B selects HQ and opens Build. Q selects combat units, H returns home and Escape cancels placement or pauses. Switch controls in Settings.

Rank and control preferences stay in this browser's localStorage. Completed matches earn one XP per six seconds plus 100 for victory or 40 for defeat. Each 100 XP adds a rank. Ranks 2–5 unlock tier II research, Siege Coil, hard AI and a harder campaign variant respectively. Add mission definitions in the missions array in engine.js.

## Hero Clash

Choose Deploy → Hero Clash to lead Commander Vale. Tap terrain to move or an enemy to attack, and drag with two fingers to pan. Hunt roaming Skitters for Ore, Plasma and XP. Hold a gold ruin for five seconds to claim a choice of upgrades. Kills also earn upgrades. Pick one of three while the match runs at 4.5% speed. Upgrades last until the match ends.

Your escorts follow automatically. Use a unit icon or ALL to give one shared order. Tap Hero to recenter, or the chevron to browse reinforcements. Harvesters deliver to the Core Pylon. Paid calls reserve stockpiled Ore and one of three fabrication slots. Each unit appears at Vale when its progress bar fills. Hold the enemy Pylon ring for seven seconds or defeat the opposing Hero to win. A disabled Pylon remains capturable. Return to your own ring to heal.

## Tests

Run `node --test` with Node 24. The simulation tests run without a browser. The console DOM test uses the Python 3 standard library.
