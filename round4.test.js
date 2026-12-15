import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { Game, dist } from "./engine.js";
import { upgrades } from "./clash.js";

function advance(g, n) {
  for (let j = 0; j < Math.round(n * 10); j++) g.tick(0.1);
}
const clash = () => new Game("Hero Clash", 1, false, 17);
test("console DOM includes clock, resources, pause and battlefield controls without a header", () => {
  // Parse the static shell as a DOM without a browser or downloaded packages.
  const html = readFileSync(new URL("index.html", import.meta.url), "utf8");
  const input = html
    .replace(/^<!doctype html>/i, "")
    .replace(/ hidden>/g, ' hidden="hidden">');
  const ids = JSON.parse(
    execFileSync(
      "python3",
      [
        "-c",
        `
from xml.dom.minidom import parseString
import sys,json
doc=parseString(sys.stdin.read())
assert not doc.getElementsByTagName("header")
footer,=doc.getElementsByTagName("footer")
print(json.dumps([el.getAttribute("id") for el in footer.getElementsByTagName("*")]))
`,
      ],
      { input, encoding: "utf8" },
    ),
  );
  for (const id of [
    "clock",
    "ore",
    "gas",
    "cap",
    "pause",
    "map",
    "selection",
    "controls",
    "actions",
    "groupBar",
  ])
    assert.ok(ids.includes(id), id);
});

test("groups appear and disappear with living units, ALL counts combat only", () => {
  const g = new Game("Skirmish");
  assert.deepEqual(g.groups(), [
    { type: "Harvester", n: 1 },
    { type: "Trooper", n: 3 },
    { type: null, n: 3 },
  ]);
  for (const v of g.own(0)) if (v.damage && v.speed) v.hp = 0;
  assert.deepEqual(g.groups(), [{ type: "Harvester", n: 1 }]);
  g.own(0).find((u) => u.speed).hp = 0;
  assert.deepEqual(g.groups(), []);
  g.add(0, "Wraith", 300, 300);
  assert.deepEqual(g.groups(), [
    { type: "Wraith", n: 1 },
    { type: null, n: 1 },
  ]);
});
test("only Hero Clash replaces both HQs and supplies neutral caches", () => {
  for (const mode of [
    "Campaign",
    "Endurance",
    "Blitz",
    "Skirmish",
    "Hero Clash",
  ]) {
    const g = new Game(mode),
      hero = mode === "Hero Clash";
    assert.equal(g.units.filter((v) => v.type === "HQ").length, hero ? 0 : 2);
    assert.equal(g.units.filter((v) => v.type === "Hero").length, hero ? 2 : 0);
    assert.equal(
      g.units.filter((v) => v.type === "Core Pylon").length,
      hero ? 2 : 0,
    );
    assert.equal(!!g.clash, hero);
    if (hero) assert.ok(g.clash.sites.every((s) => g.grid.open(s)));
  }
});
test("channel survives damage, decays outside, and wins only after 7 seconds", () => {
  const g = clash(),
    [a, b] = g.sides;
  const enter = () => Object.assign(a.home, { x: b.anchor.x, y: b.anchor.y });
  enter();
  advance(g, 5);
  a.home.hp -= 900;
  advance(g, 1);
  assert.ok(a.channel > 5.9);
  a.home.x -= 150;
  advance(g, 1);
  assert.ok(Math.abs(a.channel - 4) < 0.01);
  enter();
  advance(g, 2.9);
  assert.ok(!g.result);
  advance(g, 0.1);
  assert.equal(g.result, "Victory");
});
test("hero death overrides capture and enemy channel is symmetric", () => {
  const g = clash(),
    [a, b] = g.sides;
  a.channel = 6.99;
  a.home.hp = 0;
  g.tick(0.1);
  assert.equal(g.result, "Defeat");
  assert.equal(a.channel, 0);
  const game = clash(),
    anchor = game.sides[0].anchor;
  Object.assign(game.sides[1].home, { x: anchor.x, y: anchor.y });
  advance(game, 7);
  assert.equal(game.result, "Defeat");
});
test("free escorts rotate, obey shared orders, then resume formation", () => {
  const g = clash(),
    c = g.clash,
    a = g.sides[0];
  assert.ok(!c.roster.includes("Siege Coil"));
  assert.ok(new Game("Hero Clash", 3).clash.roster.includes("Siege Coil"));
  advance(g, 21.1);
  assert.equal(c.escorts(0).length, 4);
  const free = c.escorts(0).at(-1);
  advance(g, 21.1);
  assert.notEqual(c.escorts(0).at(-1).type, free.type);
  const squad = c.escorts(0).filter((v) => v.type === "Trooper");
  c.command(squad, { x: 420, y: 512 });
  advance(g, 14);
  assert.ok(squad.every((v) => v.x > 340));
  c.command([a.home], { x: 100, y: 512 });
  advance(g, 45);
  assert.ok(squad.every((v) => dist(v, a.home) < 110 && !v.move));
});
test("harvesters deliver to the Pylon and calls spend only Ore", () => {
  const g = clash(),
    a = g.sides[0];
  a.plasma = 0;
  const v = g.clash.call("Lancer");
  assert.equal(v.type, "Lancer");
  assert.equal(a.ore, 10);
  assert.equal(g.clash.call("Lancer"), false);
  advance(g, 28);
  assert.ok(a.ore >= 34);
});
test("impact kills award XP, slow time and grant exactly one of three match upgrades", () => {
  const g = clash(),
    c = g.clash,
    a = g.sides[0];
  for (const v of c.escorts(1)) c.impact({ side: 0, target: v, damage: 1000 });
  assert.equal(a.level, 2);
  const { choices } = c.pending[0];
  assert.equal(new Set(choices).size, 3);
  g.tick(1);
  assert.ok(g.time < 0.05);
  assert.equal(c.choose(-1), false);
  assert.equal(c.choose(choices[1]), true);
  assert.equal(c.choose(choices[2]), false);
  assert.equal(
    a.mods.reduce((n, k) => n + k, 0),
    1,
  );
  assert.equal(upgrades.length, 10);
  assert.ok(clash().sides[0].mods.every((n) => !n));
});
test("a dig needs continuous presence and grants a single permanent claim", () => {
  const g = clash(),
    s = g.clash.sites[0],
    h = g.sides[0].home;
  g.units = g.units.filter((v) => v.side !== 2);
  g.clash.packs = [];
  h.x = s.x;
  h.y = s.y;
  advance(g, 3);
  h.x -= 100;
  g.tick(0.1);
  g.units = g.units.filter((v) => v.side !== 2);
  g.clash.packs = [];
  h.x = s.x;
  advance(g, 4);
  assert.equal(s.owner, null);
  advance(g, 1.1);
  assert.equal(s.owner, 0);
  g.clash.choose(g.clash.pending[0].choices[0]);
  Object.assign(g.sides[1].home, { x: s.x, y: s.y });
  advance(g, 7);
  assert.equal(s.owner, 0);
  assert.equal(g.clash.pending.length, 0);
  assert.ok(g.sides[1].mods.every((k) => k === 0));
});
test("AI contests a cache, retreats when wounded and heals by its anchor", () => {
  const g = clash(),
    b = g.sides[1];
  g.clash.ai();
  assert.equal(b.home.move.side, 2);
  Object.assign(g.sides[0].home, {
    x: g.clash.sites[2].x,
    y: g.clash.sites[2].y,
  });
  g.clash.ai();
  assert.ok(g.clash.sites.includes(b.home.move));
  b.home.hp = 500;
  g.clash.ai();
  assert.equal(b.home.move, b.anchor);
  advance(g, 2);
  assert.ok(b.home.hp > 500);
});

test("a fallen attack target does not cancel subsequent Hero commands", () => {
  const g = clash(),
    h = g.sides[0].home,
    target = g.clash.escorts(1)[0];
  g.clash.command([h], target, target);
  target.hp = 0;
  g.tick(0.1);
  const x = h.x;
  g.clash.command([h], { x: x + 100, y: h.y });
  advance(g, 2);
  assert.ok(h.x > x + 6);
});
