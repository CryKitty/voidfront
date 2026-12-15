import test from "node:test";
import assert from "node:assert/strict";
import { Game, dist, OrderPreview } from "./engine.js";
import { PanGesture, ResourceChanges } from "./controls.js";
import { fabricationSeconds } from "./clash.js";

const match = (seed = 3, hard = false) => new Game("Hero Clash", 1, hard, seed);

test("hover is transient, first mouse click orders and touch requires confirmation", () => {
  const p = new OrderPreview(),
    orders = [];
  const click = (t, device) => p.select(t, () => orders.push(t), device);
  click("Factory", "touch");
  assert.deepEqual(orders, []);
  p.hovered = "Trooper";
  assert.equal(p.shown, "Trooper");
  click("Trooper", "mouse");
  p.hovered = null;
  assert.equal(p.shown, "Factory");
  click("Factory", "touch");
  assert.deepEqual(orders, ["Trooper", "Factory"]);
  p.hovered = "Welder";
  click("Welder", "touch");
  assert.equal(orders.length, 2);
  click("Welder", "touch");
  assert.equal(orders.length, 3);
});
test("second pointer cancels single drag, pans by centroid and suppresses both releases", () => {
  const p = new PanGesture();
  assert.equal(p.down(1, 10, 30), false);
  assert.equal(p.move(1, 20, 30), undefined);
  assert.equal(p.down(2, 40, 30), true);
  assert.deepEqual(p.move(1, 12, 36), { x: 4, y: -3 });
  assert.deepEqual(p.move(2, 32, 36), { x: 4, y: -3 });
  assert.equal(p.up(1), false);
  assert.equal(p.move(2, 20, 10), undefined);
  assert.equal(p.up(2), false);
  assert.equal(p.down(3, 10, 10), false);
  assert.equal(p.up(3), true);
});
test("resource floats aggregate by label for 500ms, then expire", () => {
  const ore = new ResourceChanges(),
    gas = new ResourceChanges();
  ore.sample(100, 0);
  gas.sample(20, 0);
  assert.equal(ore.sample(140, 10).amount, 40);
  assert.equal(ore.sample(60, 490).amount, -40);
  assert.equal(gas.sample(25, 491).amount, 5);
  assert.equal(ore.sample(90, 511).amount, 30);
  for (let i = 1; i <= 10; i++) {
    ore.sample(90 + i, 511 + i * 501);
    assert.ok(ore.entries.length <= 3);
  }
  ore.sample(100, 8000);
  assert.equal(ore.entries.length, 0);
});
test("seeded caches are reachable, well separated and cover both flanks and midfield", () => {
  assert.deepEqual(match(42).clash.sites, match(42).clash.sites);
  assert.notDeepEqual(match(42).clash.sites, match(43).clash.sites);
  for (let seed = 0; seed < 32; seed++) {
    const g = match(seed),
      sites = g.clash.sites;
    assert.ok(
      sites[0].x < 0.32 * g.w &&
        Math.abs(sites[1].x - g.w / 2) < 0.09 * g.w &&
        sites[2].x > 0.68 * g.w,
    );
    for (const s of sites) {
      assert.ok(g.grid.fits(s, 24));
      for (const b of g.sides) {
        assert.ok(dist(s, b.anchor) >= 345);
        assert.ok(g.grid.flow(g.grid.index(b.anchor))[g.grid.index(s)] >= 0);
      }
      for (const v of sites) if (v !== s) assert.ok(dist(v, s) >= 500);
    }
  }
});
test("harvesters deposit only at the Pylon and calls debit its bank", () => {
  const g = match(),
    b = g.sides[0],
    truck = g.own(0).find((v) => v.type === "Harvester");
  b.home.x = 720;
  truck.x = b.home.x;
  truck.y = b.home.y;
  truck.load = "Ore";
  g.tick(0.1);
  assert.equal(b.anchor.ore, 100);
  assert.equal(truck.destinationPoint, b.anchor);
  truck.x = b.anchor.x;
  truck.y = b.anchor.y;
  g.tick(0.1);
  assert.equal(b.anchor.ore, 124);
  assert.equal(g.numbers.at(-1).x, b.anchor.x);
  g.clash.call("Trooper");
  assert.equal(b.anchor.ore, 69);
});
test("fabrication reserves three slots, works in order, and follows the moving Hero", () => {
  const g = match(),
    b = g.sides[0],
    c = g.clash;
  b.anchor.ore = 1000;
  const job = c.call("Trooper"),
    second = c.call("Wraith");
  c.call("Lancer");
  assert.ok(!c.call("Harvester"));
  assert.ok(fabricationSeconds("Bulwark") > job.total);
  const n = c.escorts(0).length;
  g.tick(job.total - 0.01);
  assert.equal(c.escorts(0).length, n);
  assert.equal(second.left, second.total);
  b.home.x = 650;
  g.tick(0.02);
  assert.equal(b.home.queue.length, 2);
  const unit = c.escorts(0).at(-1);
  assert.equal(unit.type, "Trooper");
  assert.ok(dist(unit, b.home) < 2);
  g.tick(second.total);
  assert.equal(c.escorts(0).at(-1).type, "Wraith");
});
test("neutral packs roam, engage both sides, avoid bases and award loot and XP once", () => {
  for (const side of [0, 1]) {
    const g = match(),
      c = g.clash,
      b = g.sides[side],
      pack = c.packs[2],
      v = pack.members[0];
    const start = { ...v };
    for (let j = 0; j < 20; j++) g.tick(0.1);
    assert.ok(dist(start, v) > 1);
    for (const m of g.own(2))
      assert.ok(g.sides.every((s) => dist(s.anchor, m) >= 205));
    b.home.x = v.x;
    b.home.y = v.y;
    g.tick(0.05);
    assert.ok(g.shots.some((s) => s.side === 2 && s.target === b.home));
    const old = b.anchor.ore;
    for (let i = 0; i < 2; i++) c.impact({ target: v, damage: 1000, side });
    assert.equal(b.anchor.ore, old + 14);
    assert.equal(b.anchor.plasma, 5);
    assert.equal(b.xp, 1);
  }
});

for (const [seed, policy] of [
  [11, "push"],
  [19, "defend"],
  [30, "hard"],
  [42, "scout"],
]) {
  test("Hero Clash finishes in 5–7 minutes: " + policy, () => {
    const g = match(seed, policy === "hard"),
      [a, b] = g.sides;
    let firstLevel;
    if (policy === "push") g.clash.command([a.home], b.anchor, b.anchor);
    for (let j = 0; j < 2100 && !g.result; j++) {
      if (policy === "scout" && j % 25 === 0) {
        const goal = g.time < 100 ? g.clash.sites[0] : b.anchor;
        g.clash.command([a.home], goal);
        g.clash.call("Lancer");
      }
      g.tick(0.2);
      if (a.level > 1) firstLevel ??= g.time;
      if (g.clash.pending.length) g.clash.choose(g.clash.pending[0].choices[0]);
    }
    assert.ok(g.result);
    assert.ok(g.time >= 300 && g.time <= 420, "match seconds " + g.time);
    if (policy === "push" || policy === "scout")
      assert.ok(firstLevel < 60, "first level at " + firstLevel);
  });
}
