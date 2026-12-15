import test from "node:test";
import assert from "node:assert/strict";
import {
  Game,
  rank,
  buildSeconds,
  progress,
  OrderPreview,
  unitTypes,
} from "./engine.js";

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
    const shot = g.shots.find((s) => s.target === v);
    assert.ok(shot);
    assert.equal(v.hp, v.max);
    g.tick(shot.duration - 0.001);
    assert.equal(v.hp, v.max);
    g.tick(0.002);
    assert.ok(g.numbers.some((n) => n.text.startsWith("−")));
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
  assert.equal(g.check("Trooper", 0, null, a), undefined);
  for (let i = 0; i < 4; i++)
    assert.equal(g.buy("Trooper", 0, null, a), undefined);
  assert.equal(g.check("Trooper", 0, null, a), "Queue full");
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

test("queue reserves supply, advances only its head, and spawns in FIFO order at the current rally", () => {
  const g = new Game("Blitz"),
    b = g.add(0, "Barracks", 320, 340);
  g.sides[0].ore = 1000;
  for (const t of ["Lancer", "Trooper", "Lancer", "Trooper", "Trooper"])
    assert.equal(g.buy(t, 0, null, b), undefined);
  assert.equal(g.supply(0)[0], 9);
  assert.equal(g.buy("Trooper", 0, null, b), "Queue full");
  assert.equal(g.sides[0].ore, 655);
  const half = b.queue[0].total / (2 * g.rate);
  g.tick(half);
  assert.equal(progress(b.queue[0]), 0.5);
  assert.equal(progress(b.queue[1]), 0);
  const p = { x: 590, y: 310 };
  assert.ok(g.setRally(b, p));
  g.tick(half);
  const first = g.own(0).at(-1);
  assert.equal(first.type, "Lancer");
  assert.deepEqual(first.move, p);
  assert.equal(g.supply(0)[0], 9);
  assert.equal(b.queue.length, 4);
  g.tick(b.queue[0].left / g.rate);
  assert.equal(g.own(0).at(-1).type, "Trooper");
  assert.deepEqual(b.rally, p);
  assert.equal(g.counts().Trooper, 4);
  assert.equal(g.counts().Lancer, 1);
  first.hp = 0;
  assert.equal(g.counts().Lancer, 0);
  assert.equal(Object.keys(g.counts()).length, 7);
  assert.equal(unitTypes.length, 7);
});

test("construction follows real seconds in both modes, sites cannot grant supply or production", () => {
  assert.ok(buildSeconds(100, 0) >= 8 && buildSeconds(100, 0) <= 10);
  assert.ok(buildSeconds(1000, 200) >= 30 && buildSeconds(1000, 200) <= 40);
  for (const mode of ["Skirmish", "Blitz"]) {
    const g = new Game(mode);
    g.sides[0].ore = 2000;
    assert.equal(
      g.buy("Supply Depot", 0, { x: 180, y: g.h / 2 + 100 }),
      undefined,
    );
    const depot = g.units.at(-1);
    assert.equal(g.supply(0)[1], 12);
    assert.equal(g.buy("Barracks", 0, { x: 156, y: g.h / 2 - 100 }), undefined);
    const barracks = g.units.at(-1);
    assert.equal(g.check("Factory"), "Requires Barracks");
    assert.ok(g.buy("Trooper", 0, null, barracks));
    assert.equal(g.setRally(barracks, { x: 250, y: 300 }), false);
    g.tick(4.5);
    assert.equal(progress(depot.site), 0.5);
    g.tick(4.5);
    assert.equal(g.supply(0)[1], 20);
    assert.ok(barracks.site);
    g.tick(2);
    assert.equal(g.check("Factory"), undefined);
    assert.equal(g.buy("Trooper", 0, null, barracks), undefined);
  }
});

test("enemy sites use the same construction clock and inactive turrets cannot fire", () => {
  const g = new Game("Blitz"),
    h = g.sides[1].home;
  g.sides[1].ore = 500;
  assert.equal(g.buy("Turret", 1, { x: h.x - 170, y: h.y }), undefined);
  const t = g.units.at(-1);
  const v = g.add(0, "Harvester", t.x - 90, t.y);
  assert.equal(t.site.total, buildSeconds(130, 35));
  g.tick(0.1);
  assert.ok(!g.shots.some((s) => s.target === v));
  g.tick(t.site.left);
  assert.ok(g.shots.some((s) => s.target === v));
});

test("Welder is produced at a Factory, repairs nearest idle or ordered targets, stops at full HP", () => {
  const g = new Game("Blitz"),
    factory = g.add(0, "Factory", 350, 410);
  g.sides[0].ore = 110;
  assert.equal(g.buy("Welder", 0, null, factory), undefined);
  assert.equal(g.sides[0].ore, 0);
  assert.equal(g.sides[0].plasma, 65);
  assert.equal(g.supply(0)[0], 5);
  g.tick(factory.queue[0].left / g.rate);
  const u = g.own(0).at(-1);
  assert.equal(u.type, "Welder");
  const near = g.add(0, "Supply Depot", 420, 420),
    far = g.add(0, "Barracks", 390, 230);
  for (const b of [near, far, factory]) b.hp -= 80;
  g.tick(0.1);
  assert.ok(near.hp > near.max - 80);
  assert.equal(factory.hp, factory.max - 80);
  u.repair = far;
  g.tick(0.1);
  assert.equal(far.hp, far.max - 80);
  for (let j = 0; j < 120; j++) g.tick(0.1);
  assert.equal(far.hp, far.max);
  assert.equal(u.repair, null);
});

test("preview and switching items are free, confirming issues one order", () => {
  const g = new Game("Blitz"),
    menu = new OrderPreview(),
    hq = g.sides[0].home;
  const issue = () => g.buy("Harvester", 0, null, hq);
  menu.select("Harvester", issue);
  menu.select("Refinery", issue);
  menu.select("Harvester", issue);
  assert.equal(g.sides[0].ore, 100);
  assert.equal(hq.queue.length, 0);
  menu.select("Harvester", issue);
  assert.equal(g.sides[0].ore, 20);
  assert.equal(hq.queue.length, 1);
});

test("deposit feedback expires and simultaneous floating numbers are bounded", () => {
  const g = new Game("Blitz"),
    truck = g.own(0).find((v) => v.field);
  truck.load = "Ore";
  g.tick(0.1);
  assert.equal(g.numbers[0].text, "◆ +43.2");
  for (let j = 0; j < 100; j++) g.float(truck, "test", "red");
  assert.equal(g.numbers.length, 36);
  g.tick(1.1);
  assert.equal(g.numbers.length, 0);
});
