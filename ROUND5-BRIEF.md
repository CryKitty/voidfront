# VOIDFRONT — Round 5 (Avary's desktop + Hero Clash playtest notes, 2026-12-15)

Avary played desktop for the first time and re-played Hero Clash. Items 1-2 are desktop-specific, 3-4 are general, 5-10 are Hero Clash. Classic-mode rules stay untouched except items 1-4, which are input/UI.

1. **Desktop ordering: hover describes, first click orders.** On hover-capable devices (mouse), hovering a build/train/research item shows its description + stats (the same panel content the touch flow shows) and the FIRST click issues the order — no click-to-preview step. On touch devices the round-3 flow stays: first tap previews, second tap orders. Detect the input mode the same way the adaptive controls already distinguish desktop from touch; switching modes must not double-order or lose the preview state.

2. **Two-finger camera pan.** Replace the current drag-pan on desktop: two-finger trackpad scroll / two-finger drag pans the camera. Single-pointer drag keeps its existing jobs (selection box in Classic mode, orders in Squad mode). On touch, two-finger drag also pans (it must not fight one-finger selection/orders — a second finger down transitions to pan and cancels any in-progress selection box). Pan speed should feel 1:1 with the gesture, clamped to map bounds like today.

3. **Resource floaters on the console labels.** In addition to the world-space floaters from round 3, when Ore or Plasma changes, a small "+N" / "−N" floats up from that resource's label in the bottom console and fades (gains in the resource's color, spends in a muted red/grey). Aggregate rapid changes within ~0.5s into one number so a battle doesn't spam the console; cap concurrent label floaters per resource at a small number.

4. **Smaller command buttons, everywhere.** The build/train item cards are too big on desktop AND mobile, and so are the panel next/previous buttons — the whole command area reads clunky. Shrink item cards to compact tiles (icon + name + one-line cost, roughly half their current footprint), shrink next/previous to small square chevron buttons the size of the flag button, and tighten panel padding accordingly. Nothing may become harder to tap on touch: tiles stay >= ~44px in their smallest dimension; the savings come from the cards' current excess height/width and padding, not from going below touch minimums. The description panel (items 1 / round-3 flow) still gets its readable space when an item is previewed.

## Hero Clash changes

5. **Pacing overhaul — the mode is way too slow.** Retune so a match runs ~5-7 minutes and the action starts early: faster escort trickle, faster XP curve (first level-up inside the first minute of fighting), slightly faster hero/escort movement, and a shorter Pylon channel (~7s). State the new tuning numbers in the PR and cover the match-length target with the scripted-match tests (update them to the new target band).

6. **Dig sites spread out.** The neutral caches must NOT cluster at the map center. Place them at randomized positions spread across the whole map each match (seeded so tests are deterministic), with minimum distances from both bases and from each other, still on reachable, non-rock tiles. Some near mid, some on the flanks — finding one should be a scouting decision, not a walk to the middle.

7. **New hero model.** The current hero sprite is, in Avary's word, atrocious. Redesign Commander Vale's sprite properly: noticeably larger than a normal unit, an unmistakable silhouette (long coat/cloak, distinct weapon, commander's profile), faction trim color, and simple animation — walk cycle/bob, attack motion, and a visible channeling effect at the Pylon. She must read instantly as the most important unit on the field at phone zoom. Same treatment for the enemy hero with enemy trim.

8. **Economy rework: the Pylon is the bank.** Harvesters deliver to the side's Core Pylon, never to the Hero (no more long treks, no harvesters colliding with the battle line). The Pylon holds the stockpile (shown on the console in this mode). The Hero calls reinforcements by pulling from that stockpile remotely — Avary's framing: "like a remote 3D printer." Paid calls fabricate AT the Hero's position.

9. **Wandering neutrals + constant small skirmishes.** Replace the timed-wave feel with roaming neutral creatures/aliens: packs wander the map (avoiding bases), are hostile to both sides on contact, and killing them drops small amounts of Ore/Plasma (and XP). They should create frequent small fights between the big hero clashes and give both heroes reasons to move around the map (which pairs with item 6). Keep counts modest for phone performance. Enemy hero AI hunts packs when not pushing, like the player can.

10. **Fabrication timers in Hero Clash.** Nothing in Hero Clash appears instantly: a paid call fabricates over time at the Hero (progress meter on/near the Hero, using the same cost-scaled curve feel as construction — cheap units fast, expensive ones slower), one fabrication at a time with a small queue. (Classic modes already have training/construction timers and are unchanged.)

Tests: extend the node suite for — hover-mode ordering issues on first click while touch mode still needs two taps (input-mode logic level), two-finger pan state transitions, console floater aggregation, dig-site spread constraints (min distances, off-center distribution), harvesters delivering to Pylon + calls spending from Pylon stockpile, fabrication timer/queue, neutral packs wandering + dropping resources on death, new pacing band in scripted matches. Existing suite stays green.

House rules: open a PR against main and STOP — do not merge. Emma reviews first, under Avary's standing rule: pass = merge, fail = itemized reasons back to Codex.
