import { Basin } from "./terrain.js";
// Ore, plasma, hull, producer, speed, range, damage, cooldown, rank
export const specs = {
  HQ: [500, 100, 1800, null, 0, 100, 12, 1],
  Refinery: [100, 0, 450],
  Barracks: [140, 0, 550],
  Factory: [225, 65, 650, "Barracks"],
  "Supply Depot": [100, 0, 350],
  Turret: [130, 35, 420, null, 0, 122, 22, 1],
  "Tech Lab": [180, 90, 420, "Factory"],
  Harvester: [80, 0, 135, "HQ", 31],
  Trooper: [55, 0, 85, "Barracks", 24, 79, 11, 0.85],
  Lancer: [90, 20, 80, "Barracks", 22, 113, 17, 1.35],
  Wraith: [115, 35, 118, "Factory", 48, 73, 16, 0.75],
  Bulwark: [175, 65, 340, "Factory", 16, 95, 34, 1.45],
  "Siege Coil": [240, 105, 150, "Factory", 14, 168, 68, 2.5, 3],
  Damage: [155, 70, 0, "Tech Lab"],
  Armor: [155, 70, 0, "Tech Lab"],
  "Damage II": [220, 110, 0, "Tech Lab", 0, 0, 0, 0, 2],
  "Armor II": [220, 110, 0, "Tech Lab", 0, 0, 0, 0, 2],
};
export const names = Object.keys(specs),
  dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const missions = [
  {
    name: "01 / First Light",
    rank: 1,
    text: "Our convoy has landed in the Kestrel basin. Secure the blue ore and violet vents, establish production and destroy the eastern HQ. Keep your command post alive.",
  },
  {
    name: "02 / Black Ridge",
    rank: 5,
    text: "The garrison has been reinforced. Survive an early offensive and eliminate the eastern HQ.",
    hard: true,
  },
];
export const rank = (xp) => 1 + Math.floor(xp / 100);
export class Game {
  constructor(mode, level = 1, hard = false) {
    this.mode = mode;
    this.rank = level;
    this.hard = hard;
    this.endless = mode === "Endurance";
    this.fast = mode === "Blitz";
    this.rate = this.fast ? 0.95 : 0.54;
    this.grid = new Basin(this.fast);
    this.w = this.grid.w;
    this.h = this.grid.h;
    this.time = this.wave = this.order = this.plan = 0;
    this.next = hard ? 90 : 150;
    this.units = [];
    this.fields = [];
    this.fx = [];
    this.sides = [0, 1].map((i) => {
      const home = this.add(i, "HQ", i ? this.w - 156 : 156, this.h / 2);
      const point = (x, y) => ({ x: home.x + (i ? -x : x), y: home.y + y });
      for (let [x, y, type] of [
        [-60, 112, "Ore"],
        [112, -110, "Plasma"],
        [this.w / 2 - 236, 144, "Ore"],
        [this.w / 2 - 236, -144, "Plasma"],
      ])
        this.fields.push({ ...point(x, y), type });
      this.add(i, "Harvester", home.x, home.y + 44).field = this.fields[i * 4];
      for (let j = 0; j < (i && hard ? 6 : 3); j++)
        this.add(i, "Trooper", home.x + (i ? -94 : 94), home.y + j * 20 - 24);
      return {
        home,
        ore: 100,
        plasma: 100,
        tech: [],
        mined: 0,
      };
    });
  }
  add(side, type, x, y) {
    const [, , hp, , speed, range, damage, cool] = specs[type];
    const u = {
      side,
      type,
      x,
      y,
      hp,
      max: hp,
      speed,
      range,
      damage,
      cool,
      r: speed
        ? speed === 24 || speed === 22
          ? 8
          : 14
        : type === "HQ"
          ? 48
          : 30,
      cd: 0,
    };
    this.units.push(u);
    return u;
  }
  own(i) {
    return this.units.filter((u) => u.side === i);
  }
  supply(i) {
    let a = this.own(i);
    return [
      a.filter((u) => u.speed).length +
        a.reduce((n, u) => n + Number(!!u.job), 0),
      12 + 8 * a.filter((u) => u.type === "Supply Depot").length,
    ];
  }
  check(t, i = 0, p, producer) {
    const [o, g, h, req, s, , , , unlock] = specs[t],
      a = this.own(i),
      b = this.sides[i],
      has = (n) => a.some((u) => u.type === n);
    if (
      producer &&
      (!a.includes(producer) ||
        producer.hp <= 0 ||
        producer.type !== (h && !s ? "HQ" : req))
    )
      return "Invalid producer";
    if (!i && unlock > this.rank) return "Rank " + unlock;
    if (!h && b.tech.includes(t)) return "Researched";
    if (t.endsWith(" II") && !b.tech.includes(t.split(" ")[0]))
      return "Requires " + t.split(" ")[0];
    if (["Bulwark", "Siege Coil"].includes(t) && !has("Tech Lab"))
      return "Requires Tech Lab";
    if (req && !has(req)) return "Requires " + req;
    if (s) {
      let [used, cap] = this.supply(i);
      if (used >= cap) return "Build Supply Depot";
      if (producer?.job || !a.some((u) => u.type === req && !u.job))
        return req + " busy";
    }
    if (b.ore < o || b.plasma < g)
      return "Need " + o + " ore / " + g + " plasma";
    if (h && !s && p) {
      if (!this.grid.fits(p, t === "HQ" ? 48 : 32)) return "Rock formation";
      if (
        p.x < 40 ||
        p.y < 40 ||
        p.x > this.w - 40 ||
        p.y > this.h - 40 ||
        !a.some((u) => !u.speed && dist(u, p) < 185)
      )
        return "Place within base radius";
      if (
        [...this.fields, ...this.units.filter((u) => !u.speed)].some(
          (u) => dist(u, p) < (u.r || 32) + (t === "HQ" ? 48 : 32),
        )
      )
        return "Site occupied";
    }
  }
  buy(t, i = 0, p, producer) {
    const error = this.check(t, i, p, producer);
    if (error) return error;
    const [o, g, h, req, s] = specs[t],
      b = this.sides[i];
    b.ore -= o;
    b.plasma -= g;
    if (!h) b.tech.push(t);
    else if (s)
      (producer ?? this.own(i).find((u) => u.type === req && !u.job)).job = {
        t,
        left: o / 17,
      };
    else this.add(i, t, p.x, p.y);
  }
  setRally(producer, p) {
    if (
      !this.units.includes(producer) ||
      !["HQ", "Barracks", "Factory"].includes(producer.type) ||
      !this.grid.open(p)
    )
      return false;
    producer.rally = { x: p.x, y: p.y };
    return true;
  }
  ai() {
    const a = this.own(1),
      base = this.sides[1].home;
    const order = [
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
    let t = order[this.order];
    if (t) {
      const [x, y] = [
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
      ][this.order];
      if (!this.buy(t, 1, { x: base.x + x, y: base.y + y })) this.order++;
    }
    if (a.filter((u) => u.field).length < 3 && this.order >= 2)
      this.buy("Harvester", 1);
    if (
      this.order >= 2 &&
      a.filter((u) => u.speed && u.damage && !u.raid).length <
        (this.hard ? 12 : 6) + this.wave * 2
    ) {
      const list = [
        "Trooper",
        "Trooper",
        "Lancer",
        "Wraith",
        "Bulwark",
        "Lancer",
      ];
      let unit = list[this.plan % list.length];
      if (this.check(unit, 1)?.startsWith("Requires")) unit = "Trooper";
      if (!this.buy(unit, 1)) this.plan++;
      else if (unit !== "Trooper") this.buy("Trooper", 1);
    }
    if (this.order >= 6) for (let tech of names.slice(13)) this.buy(tech, 1);
    if (this.time >= this.next) {
      this.wave++;
      this.next += Math.max(32, (this.hard ? 66 : 93) - this.wave * 4);
      let force = a.filter((u) => u.speed && u.damage && !u.raid);
      let count = 1 + this.wave * (this.hard ? 3 : 2);
      if (this.endless)
        while (force.length < count + 2)
          force.push(
            this.add(1, this.wave > 3 ? "Bulwark" : "Lancer", base.x, base.y),
          );
      for (let u of force.slice(
        0,
        Math.min(count, Math.max(0, force.length - 2)),
      ))
        u.raid = true;
    }
  }
  tick(dt) {
    if (this.result) return;
    dt *= this.rate;
    let prev = this.time;
    this.time += dt;
    if (Math.floor(prev / 6) !== Math.floor(this.time / 6)) this.ai();
    this.fx = this.fx.filter((f) => (f.life -= dt) > 0);
    const teams = [this.own(0), this.own(1)];
    for (let u of [...this.units]) {
      if (u.hp <= 0) continue;
      let i = u.side,
        b = this.sides[i],
        allies = teams[i],
        enemy = this.sides[1 - i].home;
      if (u.job && (u.job.left -= dt) <= 0) {
        const spawn = this.grid.nearest({
          x: u.x + (i ? -1 : 1) * (u.r + 15),
          y: u.y + 18,
        });
        const v = this.add(i, u.job.t, spawn.x, spawn.y);
        if (u.rally) v.move = { ...u.rally };
        else if (v.type === "Harvester") {
          const plasma = i && !allies.some((a) => a.field?.type === "Plasma");
          v.field = this.fields[i * 4 + Number(plasma)];
        }
        u.job = null;
      }
      let goal = u.move,
        stop = 8;
      if (u.field) {
        let drop = allies
          .filter((v) => ["HQ", "Refinery"].includes(v.type))
          .sort((a, b) => dist(a, u) - dist(b, u))[0];
        goal = u.load ? drop : u.field;
        stop = u.load ? drop.r + 4 : 13;
        if (dist(u, goal) <= stop + 1) {
          if (u.load) {
            b[u.load.toLowerCase()] +=
              (u.load === "Ore" ? 54 : 30) *
              0.8 *
              (allies.some((v) => v.type === "Refinery") ? 1.6 : 1);
            b.mined++;
            u.load = null;
          } else if ((u.work = (u.work || 0) + dt) >= 2) {
            u.load = u.field.type;
            u.work = 0;
          }
        }
      }
      if (u.damage) {
        u.cd -= dt;
        if (u.target?.hp <= 0) u.target = null;
        let target = u.target,
          nearest = Infinity;
        if (target && dist(u, target) > u.range + target.r + 1) target = null;
        if (!target)
          for (let v of teams[1 - i]) {
            let d = dist(u, v) - v.r;
            if (v.hp > 0 && d < nearest && d <= u.range + 1) {
              target = v;
              nearest = d;
            }
          }
        if (!target && u.target) {
          goal = u.target;
          stop = u.range + goal.r;
        }
        if (!target && !goal && u.raid) goal = enemy;
        if (target) {
          goal = target;
          stop = u.range + target.r;
          if (dist(u, target) <= stop + 1 && u.cd <= 0) {
            u.cd = u.cool;
            let bonus = u.type === "Lancer" && target.r >= 14 ? 1.8 : 1;
            let armor = this.sides[1 - i].tech.filter((t) =>
              t.startsWith("Armor"),
            ).length;
            target.hp -=
              u.damage *
              bonus *
              (1 + 0.23 * b.tech.filter((t) => t.startsWith("Damage")).length) *
              (1 - 0.15 * armor);
            this.fx.push({ x: u.x, y: u.y - 9, to: target, life: 0.2 });
            if (target.hp <= 0)
              this.fx.push({ x: target.x, y: target.y, life: 0.65 });
          }
        }
      }
      if (!u.speed || u.hp <= 0) continue;
      if (goal) {
        if (!this.grid.open(goal) && goal === u.move)
          goal = u.move = this.grid.nearest(goal);
        const distance = dist(u, goal);
        if (distance > stop + 0.01) {
          const point = this.grid.waypoint(u, goal);
          const d = dist(u, point);
          if (d > 0) {
            const f =
              Math.min(point === goal ? distance - stop : d, dt * u.speed) / d;
            u.x += (point.x - u.x) * f;
            u.y += (point.y - u.y) * f;
          }
        } else if (goal === u.move) u.move = null;
      }
      const prevPos = { x: u.x, y: u.y };
      for (let v of allies) {
        if (u.field || v === u || !v.speed || Math.abs(u.x - v.x) > 30)
          continue;
        let d = dist(u, v),
          over = (u.r + v.r) * 0.84 - d;
        if (over > 0) {
          u.x += d ? ((u.x - v.x) / d) * over * 0.18 : 0.4;
          u.y += d ? ((u.y - v.y) / d) * over * 0.18 : 0.2;
        }
      }
      if (!this.grid.open(u) || !this.grid.clear(prevPos, u))
        Object.assign(u, prevPos);
      u.x = Math.max(8, Math.min(this.w - 8, u.x));
      u.y = Math.max(8, Math.min(this.h - 8, u.y));
    }
    this.units = this.units.filter((u) => u.hp > 0);
    if (this.sides[0].home.hp <= 0) this.result = "Defeat";
    else if (this.sides[1].home.hp <= 0) {
      if (this.endless) {
        let b = this.sides[1];
        b.home = this.add(1, "HQ", b.home.x, b.home.y);
        this.next = this.time;
      } else this.result = "Victory";
    }
  }
}
