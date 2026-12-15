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
  for (let j = 0; j < 2100; j++) g.tick(1 / 30);
  assert.ok(g.sides.every((b) => b.mined >= 2));
  assert.ok(g.sides[0].ore > 100 && g.sides[0].plasma === 100);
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
        if (i < 900) g.buy("Harvester");
        const trucks = g.own(0).filter((u) => u.field);
        if (trucks.length > 1) trucks[1].field = g.fields[1];
        if (j >= 6) {
          g.buy("Damage");
          g.buy("Armor");
        }
        if (j > 3) {
          g.buy("Lancer");
          g.buy("Bulwark");
        }
        if (i > 4400)
          for (let u of g.own(0))
            if (u.speed && u.damage) u.target = g.sides[1].home;
      }
      g.tick(0.1);
    }
    assert.equal(g.result, "Victory");
    assert.ok(g.sides[0].tech.includes("Armor"));
  });

for (const mode of ["Skirmish", "Blitz", "Campaign", "Endurance"])
  test(mode + " starts with one ore truck and 100 ore per side", () => {
    const g = new Game(mode);
    for (const i of [0, 1]) {
      assert.equal(g.sides[i].ore, 100);
      assert.equal(g.own(i).filter((u) => u.type === "Harvester").length, 1);
    }
    assert.ok(g.sides[1].home.x - g.sides[0].home.x > (g.fast ? 1000 : 2000));
    assert.ok(g.fields.every((p) => g.grid.open(p)));
  });

test("deliveries pay 80% of both original yields, including refinery bonus", () => {
  for (const type of ["Ore", "Plasma"])
    for (const refined of [true, false]) {
      const g = new Game("Skirmish"),
        b = g.sides[0],
        truck = g.own(0).find((u) => u.field);
      if (refined) g.add(0, "Refinery", 50, 50);
      truck.load = type;
      g.tick(0.05);
      const expected =
        100 + (type === "Ore" ? 54 : 30) * 0.8 * (refined ? 1.6 : 1);
      assert.ok(Math.abs(b[type.toLowerCase()] - expected) < 0.00001);
    }
});

test("idle combatants on either side acquire, fire again and switch targets without orders", () => {
  for (const side of [0, 1]) {
    const g = new Game("Skirmish"),
      u = g.add(side, "Trooper", 370, 384);
    const v = g.add(1 - side, "Harvester", 470, 384);
    g.tick(0.05);
    assert.equal(v.hp, v.max);
    v.x = 450;
    g.tick(0.05);
    assert.ok(v.hp < v.max);
    const hp = v.hp;
    for (let j = 0; j < 22; j++) g.tick(0.1);
    assert.ok(v.hp < hp);
    v.hp = 0;
    const other = g.add(1 - side, "Harvester", 420, 384);
    for (let j = 0; j < 22; j++) g.tick(0.1);
    assert.ok(other.hp < other.max);
  }
});

test("affordability, tech, population and selected queue gate commands live", () => {
  const g = new Game("Skirmish"),
    b = g.sides[0];
  assert.ok(g.check("Barracks"));
  b.ore = 1000;
  assert.equal(g.check("Barracks"), undefined);
  const a = g.add(0, "Barracks", 310, 400),
    other = g.add(0, "Barracks", 310, 500);
  assert.equal(g.check("Factory"), undefined);
  b.plasma = 0;
  assert.ok(g.check("Factory"));
  assert.equal(g.buy("Trooper", 0, null, a), undefined);
  assert.equal(g.check("Trooper", 0, null, a), "Barracks busy");
  assert.equal(g.check("Trooper", 0, null, other), undefined);
  assert.equal(g.check("Trooper", 0, null, b.home), "Invalid producer");
  while (g.supply(0)[0] < 12) g.add(0, "Trooper", 300, 500);
  assert.equal(g.check("Trooper", 0, null, other), "Build Supply Depot");
  g.add(0, "Supply Depot", 100, 600);
  assert.equal(g.check("Trooper", 0, null, other), undefined);
});

test("rally is per producer, persists, and sends new units to separate destinations", () => {
  const g = new Game("Blitz"),
    a = g.add(0, "Barracks", 320, 310),
    b = g.add(0, "Barracks", 320, 460);
  g.sides[0].ore = 500;
  for (const u of [a, b]) {
    assert.ok(g.setRally(u, { x: 400, y: u.y }));
    assert.ok(!g.setRally(u, { x: g.w / 2, y: g.h / 2 }));
    assert.equal(g.buy("Trooper", 0, null, u), undefined);
  }
  for (let j = 0; j < 120; j++) g.tick(0.1);
  for (const u of [a, b]) {
    assert.deepEqual(u.rally, { x: 400, y: u.y });
    assert.ok(
      g
        .own(0)
        .some(
          (v) => v.type === "Trooper" && Math.hypot(v.x - 400, v.y - u.y) < 10,
        ),
    );
  }
});

test("combat and harvesting routes detour around solid central rock", () => {
  for (const type of ["Wraith", "Harvester"]) {
    const g = new Game("Blitz"),
      x = g.w / 2,
      y = g.h / 2;
    const u = g.add(0, type, x - 180, y),
      goal = { x: x + 180, y, type: "Ore" };
    assert.ok(!g.grid.clear(u, goal));
    if (u.damage) u.move = goal;
    else u.field = goal;
    let detour = 0;
    for (let j = 0; j < 400; j++) {
      g.tick(0.1);
      assert.ok(g.grid.open(u));
      detour = Math.max(detour, Math.abs(y - u.y));
      if (u.load || (Math.abs(u.x - goal.x) < 10 && u.damage)) break;
    }
    assert.ok(detour >= 96);
    assert.ok(u.damage ? Math.abs(u.x - goal.x) < 10 : u.load === "Ore");
  }
});
