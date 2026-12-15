import test from "node:test";
import assert from "node:assert/strict";
import { Game, rank } from "./engine.js";

test("economy, dependencies, site checks and rank thresholds", () => {
  const g = new Game("Skirmish");
  assert.equal(rank(99), 1);
  assert.equal(rank(200), 3);
  assert.equal(g.check("Siege Coil"), "Rank 3");
  assert.equal(g.check("Damage II"), "Rank 2");
  assert.equal(g.check("Factory"), "Requires Barracks");
  assert.equal(g.buy("Refinery", 0, g.sides[0].home), "Site occupied");
  for (let j = 0; j < 1200; j++) g.tick(1 / 30);
  assert.ok(g.sides.every((b) => b.mined >= 2));
  assert.ok(g.sides[0].ore > 400 && g.sides[0].plasma > 100);
});

test("AI completes build order and defeats idle commander", () => {
  let g = new Game("Skirmish");
  for (let i = 0; i < 6000 && !g.result; i++) g.tick(0.1);
  assert.equal(g.order, 12);
  assert.ok(g.wave > 0);
  assert.equal(g.result, "Defeat");
});

test("endurance continues after enemy HQ destruction and escalates", () => {
  const g = new Game("Endurance");
  g.sides[1].home.hp = 0;
  g.tick(0.05);
  assert.ok(g.sides[1].home.hp > 0);
  for (let i = 0; i < 1800; i++) g.tick(0.1);
  assert.ok(g.wave >= 2);
});
for (let mode of ["Skirmish", "Blitz"])
  test(mode + " victory with earned resources", () => {
    let g = new Game(mode),
      j = 0;
    let order = [
      "Refinery",
      "Barracks",
      "Supply Depot",
      "Factory",
      "Turret",
      "Tech Lab",
      "Barracks",
      "Supply Depot",
      "Factory",
      "Turret",
      "Supply Depot",
      "Supply Depot",
    ];
    for (let i = 0; i < 10000 && !g.result; i++) {
      if (i % 30 === 0) {
        let [x, y] =
          [
            [-4, 91],
            [-85, -43],
            [79, -65],
            [82, 33],
            [-167, 0],
            [-10, -101],
            [-87, 52],
            [91, 186],
            [0, 166],
            [-159, 82],
            [0, -178],
            [80, -152],
          ][j] || [];
        if (j < 12 && !g.buy(order[j], 0, { x: 156 - x, y: g.h / 2 + y })) j++;
        if (i < 450) g.buy("Harvester");
        if (j >= 6) {
          g.buy("Damage");
          g.buy("Armor");
        }
        if (j > 3) {
          g.buy("Lancer");
          g.buy("Bulwark");
        }
        if (i > 3400)
          for (let u of g.own(0))
            if (u.speed && u.damage) u.target = g.sides[1].home;
      }
      g.tick(0.1);
    }
    assert.equal(g.result, "Victory");
    assert.ok(g.sides[0].tech.includes("Armor"));
  });
