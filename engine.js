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
  Welder: [110, 35, 135, "Factory", 29, 54],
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
export const unitTypes = names.filter((t) => specs[t][4]);
export const research = names.filter((t) => !specs[t][2]);
export const queueCap = 5;
export const buildSeconds = (ore, plasma) => Math.sqrt(ore + plasma) - 1;
export const progress = (job) => 1 - job.left / job.total;
export class OrderPreview {
  select(type, issue) {
    if (this.type !== type) {
      this.type = type;
      return;
    }
    issue();
  }
}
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
    this.shots = [];
    this.numbers = [];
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
      queue: [],
    };
    this.units.push(u);
    return u;
  }
  own(i) {
    return this.units.filter((u) => u.side === i);
  }
  counts(i = 0) {
    const counts = Object.fromEntries(unitTypes.map((t) => [t, 0]));
    for (const u of this.units)
      if (u.side === i && u.speed && u.hp > 0) counts[u.type]++;
    return counts;
  }
  active(i) {
    return this.own(i).filter((u) => !u.site && u.hp > 0);
  }
  supply(i) {
    let a = this.active(i);
    return [
      a.filter((u) => u.speed).length +
        a.reduce((n, u) => n + u.queue.length, 0),
      12 + 8 * a.filter((u) => u.type === "Supply Depot").length,
    ];
  }
  check(t, i = 0, p, producer) {
    const [o, g, h, req, s, , , , unlock] = specs[t],
      a = this.active(i),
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
      if (
        !(producer ? [producer] : a).some(
          (u) => u.type === req && u.queue.length < queueCap,
        )
      )
        return "Queue full";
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
    else if (s) {
      const building =
        producer ??
        this.active(i)
          .filter((u) => u.type === req)
          .sort((a, b) => a.queue.length - b.queue.length)[0];
      building.queue.push({ t, total: o / 17, left: o / 17 });
    } else {
      const total = buildSeconds(o, g);
      this.add(i, t, p.x, p.y).site = { total, left: total };
    }
  }
  setRally(producer, p) {
    if (
      producer.site ||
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
    if (this.order >= 6) for (let tech of research) this.buy(tech, 1);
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
  float(unit, text, color) {
    if (this.numbers.length >= 36) this.numbers.shift();
    this.numbers.push({
      x: unit.x,
      y: unit.y - unit.r * 2 - 10,
      text,
      color,
      life: 1,
    });
  }
  fire(u, target, damage) {
    const heavy = ["Bulwark", "Siege Coil", "Turret"].includes(u.type);
    const speed = heavy ? 220 : u.type === "Lancer" ? 470 : 330;
    const distance = dist(u, target);
    const offset = Math.min(0.5, u.r / Math.max(1, distance));
    const x = u.x + (target.x - u.x) * offset,
      y = u.y + (target.y - u.y) * offset - u.r * 0.7;
    this.shots.push({
      x,
      y,
      target,
      damage,
      side: u.side,
      heavy,
      weapon: u.type,
      age: 0,
      duration: Math.max(0.14, distance / speed),
    });
    this.fx.push({ x, y, life: 0.09, flash: true });
  }
  effects(seconds) {
    this.fx = this.fx.filter((f) => (f.life -= seconds) > 0);
    this.numbers = this.numbers.filter((f) => (f.life -= seconds) > 0);
    this.shots = this.shots.filter((shot) => {
      shot.age += seconds;
      if (shot.age < shot.duration) return true;
      const v = shot.target;
      if (v.hp > 0) {
        v.hp -= shot.damage;
        this.float(
          v,
          "−" + Math.round(shot.damage),
          v.side ? "#ffdd90" : "#ff9280",
        );
        this.fx.push({
          x: v.x,
          y: v.y - v.r * 0.5,
          life: v.hp <= 0 ? 0.45 : 0.14,
          kill: v.hp <= 0,
        });
      }
      return false;
    });
  }
  tick(dt) {
    if (this.result) return;
    const seconds = dt;
    dt *= this.rate;
    let prev = this.time;
    this.time += dt;
    if (Math.floor(prev / 6) !== Math.floor(this.time / 6)) this.ai();
    this.effects(seconds);
    const teams = [this.own(0), this.own(1)];
    for (let u of [...this.units]) {
      if (u.hp <= 0) continue;
      let i = u.side,
        b = this.sides[i],
        allies = teams[i],
        enemy = this.sides[1 - i].home;
      if (u.site) {
        u.site.left -= seconds;
        if (u.site.left > 1e-8) continue;
        u.site = null;
      }
      const job = u.queue[0];
      if (job && (job.left -= dt) <= 1e-8) {
        const spawn = this.grid.nearest({
          x: u.x + (i ? -1 : 1) * (u.r + 15),
          y: u.y + 18,
        });
        const v = this.add(i, job.t, spawn.x, spawn.y);
        if (u.rally) v.move = { ...u.rally };
        else if (v.type === "Harvester") {
          const plasma = i && !allies.some((a) => a.field?.type === "Plasma");
          v.field = this.fields[i * 4 + Number(plasma)];
        }
        u.queue.shift();
      }
      let goal = u.move,
        stop = 8;
      if (u.type === "Welder" && !goal) {
        const damaged = (v) =>
          v && v.side === i && !v.speed && !v.site && v.hp > 0 && v.hp < v.max;
        if (!damaged(u.repair)) u.repair = null;
        const patient =
          u.repair ??
          allies
            .filter((v) => damaged(v) && dist(v, u) <= u.range + v.r)
            .sort((a, b) => dist(a, u) - dist(b, u))[0];
        u.welding = null;
        if (patient) {
          goal = patient;
          stop = patient.r + u.range;
          if (dist(u, patient) <= stop + 0.1) {
            patient.hp = Math.min(patient.max, patient.hp + dt * 18);
            u.welding = patient;
          }
        }
      } else u.welding = null;
      if (u.field) {
        let drop = allies
          .filter((v) => !v.site && ["HQ", "Refinery"].includes(v.type))
          .sort((a, b) => dist(a, u) - dist(b, u))[0];
        goal = u.load ? drop : u.field;
        stop = u.load ? drop.r + 4 : 13;
        if (dist(u, goal) <= stop + 1) {
          if (u.load) {
            const amount =
              (u.load === "Ore" ? 54 : 30) *
              0.8 *
              (allies.some((v) => !v.site && v.type === "Refinery") ? 1.6 : 1);
            b[u.load.toLowerCase()] += amount;
            this.float(
              drop,
              (u.load === "Ore" ? "◆" : "⬢") + " +" + Number(amount.toFixed(2)),
              u.load === "Ore" ? "#87ffd8" : "#e6acff",
            );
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
            const damage =
              u.damage *
              bonus *
              (1 + 0.23 * b.tech.filter((t) => t.startsWith("Damage")).length) *
              (1 - 0.15 * armor);
            this.fire(u, target, damage);
          }
        }
      }
      if (!u.speed || u.hp <= 0) continue;
      u.destinationPoint = null;
      if (goal) {
        if (!this.grid.open(goal) && goal === u.move)
          goal = u.move = this.grid.nearest(goal);
        const distance = dist(u, goal);
        if (distance > stop + 0.01) {
          u.destinationPoint = goal;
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
