import { dist } from "./roster.js";

export function randomSource(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// Stratified sampling reserves one western, central and eastern search region.
export function digSites(g, random) {
  const sites = [],
    grid = g.grid,
    fromWest = grid.flow(grid.index(g.sides[0].anchor));
  for (const [left, right] of [
    [0.15, 0.31],
    [0.42, 0.58],
    [0.69, 0.85],
  ]) {
    const options = [];
    grid.rocks.forEach((rock, i) => {
      if (rock || fromWest[i] < 0) return;
      const p = grid.center(i);
      if (p.x < left * g.w || p.x > right * g.w || !grid.fits(p, 24)) return;
      if (
        g.sides.some((b) => dist(p, b.anchor) < 345) ||
        sites.some((s) => dist(p, s) < 500) ||
        g.fields.some((f) => dist(p, f) < 82)
      )
        return;
      options.push(p);
    });
    sites.push({
      ...options[Math.floor(random() * options.length)],
      progress: [0, 0],
      owner: null,
    });
  }
  return sites;
}

// Each brood has a patrol area and a short pursuit leash outside either base.
export class Brood {
  constructor(g, x, y, random) {
    this.g = g;
    this.nest = g.grid.nearest({ x, y });
    this.random = random;
    this.spawn();
  }
  spawn() {
    const { g, nest } = this;
    this.members = Array.from({ length: 3 }, (_, j) => {
      const p = g.grid.nearest({
        x: nest.x + 20 * (j - 1),
        y: nest.y + 14 * (j % 2),
      });
      return g.add(2, "Skitter", p.x, p.y);
    });
    this.turn = 0;
    this.respawn = null;
  }
  tick(dt, army) {
    const { g, nest, random } = this;
    this.members = this.members.filter((v) => v.hp > 0);
    if (!this.members.length) {
      this.respawn ??= g.time + 70;
      if (g.time >= this.respawn && army.every((v) => dist(v, nest) > 160))
        this.spawn();
      return;
    }
    if (g.time >= this.turn) {
      this.turn = g.time + 5 + random() * 4;
      this.waypoint = g.grid.nearest({
        x: nest.x + random() * 190 - 95,
        y: nest.y + random() * 180 - 90,
      });
    }
    for (const v of this.members) {
      v.cd -= dt;
      let target,
        d = 165;
      for (const u of army) {
        const r = dist(u, v);
        if (r < d && u.speed && dist(u, nest) < 260) {
          d = r;
          target = u;
        }
      }
      if (target && d <= v.range + target.r && v.cd <= 0) {
        g.fire(v, target, v.damage);
        v.cd = v.cool;
      }
      const { x, y } = v;
      g.moveUnit(
        v,
        target || this.waypoint,
        target ? v.range + target.r : 14,
        dt,
        this.members,
      );
      if (g.sides.some((b) => dist(b.anchor, v) < 205)) {
        v.x = x;
        v.y = y;
      }
    }
  }
}
