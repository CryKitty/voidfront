import { dist, specs, unitTypes } from "./roster.js";

export const clashSpecs = {
  Hero: [0, 0, 4200, null, 4.15, 114, 32, 1.3],
  "Core Pylon": [0, 0, 2100, null, 0, 130, 9, 2],
};
export const upgrades = [
  ["✦", "Power", "Army damage +20%"],
  ["»", "Rapid fire", "Army fire rate +20%"],
  ["♥", "Vitality", "+700 maximum HP and heal 1100"],
  ["➤", "Stride", "Hero movement +18%"],
  ["⬟", "Plating", "Incoming damage −15%"],
  ["+", "Reinforce", "Free escorts arrive 18% faster"],
  ["⁂", "Multishot", "One extra projectile per escort volley"],
  ["✚", "Repair aura", "Heal nearby escorts and Pylon 3 HP/s"],
  ["◎", "Optics", "+22 attack range for your army"],
  ["✹", "Blast rounds", "35% splash damage within 42 units"],
];
const pylon = "Core Pylon";
export const escortCap = 24;
const nearest = (u, list) =>
  list.reduce((a, b) => (!a || dist(u, b) < dist(u, a) ? b : a), null);
export class Clash {
  constructor(g) {
    this.g = g;
    this.pending = [];
    this.roster = unitTypes.filter((t) => !(specs[t][8] > g.rank));
    this.sites = [
      [0, -168],
      [0, 168],
      [-160, 0],
    ].map(([x, y]) => ({
      x: g.w / 2 + x,
      y: g.h / 2 + y,
      progress: [0, 0],
      owner: null,
    }));
    g.sides = [0, 1].map((i) => {
      const x = i ? g.w - 156 : 156,
        y = g.h / 2,
        dir = i ? -1 : 1;
      const anchor = g.add(i, pylon, x, y);
      const home = g.add(i, "Hero", x + dir * 62, y);
      home.r = 23;
      g.fields.push(
        { type: "Ore", x: x + dir * 78, y: y + 102 },
        { type: "Ore", x: g.w / 2 - dir * 244, y: y - 125 },
      );
      return {
        home,
        anchor,
        ore: 100,
        plasma: 0,
        level: 1,
        xp: 0,
        needed: 3,
        mods: upgrades.map(() => 0),
        channel: 0,
        next: 32,
        index: 0,
        serial: 0,
      };
    });
    for (const i of [0, 1])
      for (const t of ["Harvester", "Trooper", "Lancer"]) this.spawn(i, t);
    this.think = 0;
  }
  escorts(i) {
    return this.g
      .own(i)
      .filter((u) => u.speed && u.type !== "Hero" && u.hp > 0);
  }
  spawn(i, t) {
    const g = this.g,
      b = g.sides[i],
      a = 2.4 * b.serial++,
      r = 47 + 12 * (b.serial % 3);
    const offset = { x: r * Math.cos(a), y: r * Math.sin(a) };
    const p = g.grid.nearest({
      x: b.home.x + offset.x,
      y: b.home.y + offset.y,
    });
    const v = g.add(i, t, p.x, p.y);
    v.offset = offset;
    v.speed *= 0.65;
    return v;
  }
  available(t, i = 0) {
    return (
      this.roster.includes(t) &&
      this.g.sides[i].ore >= specs[t][0] &&
      this.escorts(i).length < escortCap
    );
  }
  call(t, i = 0) {
    if (!this.available(t, i)) return false;
    this.g.sides[i].ore -= specs[t][0];
    return this.spawn(i, t);
  }
  reward(i, source) {
    const pool = upgrades.map((_, k) => k),
      choices = [];
    while (choices.length < 3)
      choices.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    if (i) this.apply(i, choices[0]);
    else this.pending.push({ source, choices });
  }
  choose(k) {
    if (!this.pending[0]?.choices.includes(k)) return false;
    this.pending.shift();
    this.apply(0, k);
    return true;
  }
  apply(i, k) {
    const b = this.g.sides[i],
      h = b.home;
    b.mods[k]++;
    if (k === 2) {
      h.max += 700;
      h.hp = Math.min(h.max, h.hp + 1100);
    }
    if (k === 3) h.speed *= 1.18;
    if (k === 5) b.next /= 1.18;
  }
  impact(shot) {
    const g = this.g,
      b = g.sides[shot.side],
      other = g.sides[1 - shot.side];
    for (const v of g.own(1 - shot.side)) {
      const direct = v === shot.target;
      if (v.hp <= 0 || (!direct && (!b.mods[9] || dist(v, shot.target) > 42)))
        continue;
      const damage =
        shot.damage * (direct ? 1 : 0.35 * b.mods[9]) * 0.85 ** other.mods[4];
      // A disabled anchor can be repaired but never replaces the channel objective.
      v.hp = Math.max(0, v.hp - damage);
      g.float(v, "−" + Math.round(damage), "#ffd9a1");
      g.fx.push({ x: v.x, y: v.y, life: 0.16, kill: !v.hp });
      if (!v.hp && v.speed) {
        b.xp++;
        if (b.xp >= b.needed) {
          b.xp -= b.needed;
          b.level++;
          b.needed += 2;
          this.reward(shot.side, "Level " + b.level);
        }
      }
    }
  }
  command(group, p, target) {
    const g = this.g;
    for (const u of group) {
      u.target = target?.side === 1 && target.speed && u.damage ? target : null;
      u.move = u.target ? null : g.grid.nearest({ x: p.x, y: p.y });
      if (u.offset) u.until = g.time + (dist(u, p) / u.speed) * 1.7 + 8;
    }
  }
  ai() {
    const g = this.g,
      b = g.sides[1],
      h = b.home,
      player = g.sides[0],
      hard = g.hard;
    if (h.hp < h.max * (hard ? 0.33 : 0.27) && !b.channel) this.retreat = true;
    if (h.hp > h.max * 0.75) this.retreat = false;
    const cache = nearest(
      h,
      this.sites.filter((s) => s.owner === null),
    );
    const strength = (i) =>
      g.sides[i].home.hp / 400 + this.escorts(i).filter((v) => v.damage).length;
    const push =
      strength(1) > strength(0) + (hard ? 0 : 2) || g.time > (hard ? 235 : 310);
    const contest = cache && dist(cache, player.home) < 180;
    if (this.retreat) h.move = b.anchor;
    else if (cache && (contest || !push || !this.dug)) h.move = cache;
    else if (push) h.move = player.anchor;
    else h.move = player.home;
    if (b.ore >= 90 && this.escorts(1).length < (hard ? 11 : 7))
      this.call(g.hard ? "Lancer" : "Trooper", 1);
  }
  objectives(dt) {
    const g = this.g;
    for (const [i, b] of g.sides.entries()) {
      const h = b.home;
      if (dist(h, b.anchor) < 115) h.hp = Math.min(h.max, h.hp + dt * 14);
      b.channel =
        dist(h, g.sides[1 - i].anchor) <= 88
          ? b.channel + dt
          : Math.max(0, b.channel - dt * 2);
      if (b.channel >= 10 - 1e-7) {
        g.result = i ? "Defeat" : "Victory";
        return;
      }
      for (const s of this.sites) {
        if (s.owner !== null) continue;
        s.progress[i] = dist(h, s) < 48 ? s.progress[i] + dt : 0;
        if (s.progress[i] >= 5 - 1e-7) {
          s.owner = i;
          if (i) this.dug = true;
          this.reward(i, "Cache excavated");
        }
      }
    }
  }
  tick(dt) {
    const g = this.g;
    if (this.pending.length) dt *= 0.045;
    g.time += dt;
    g.effects(dt);
    if (g.sides.some((b) => b.home.hp <= 0)) {
      g.sides.forEach((b) => (b.channel = 0));
      g.result = g.sides[0].home.hp <= 0 ? "Defeat" : "Victory";
      return;
    }
    g.units = g.units.filter((u) => u.hp > 0 || u.type === pylon);
    if (g.time >= this.think) {
      this.ai();
      this.think = g.time + (g.hard ? 1 : 3);
    }
    for (const [i, b] of g.sides.entries()) {
      if ((b.next -= dt) <= 0 && this.escorts(i).length < escortCap) {
        this.spawn(i, this.roster[b.index++ % this.roster.length]);
        b.next = 32 / 1.18 ** b.mods[5];
      }
    }
    const teams = [g.own(0), g.own(1)];
    for (const u of g.units) {
      const i = u.side,
        b = g.sides[i],
        h = b.home,
        allies = teams[i],
        mods = b.mods;
      if (u !== h && mods[7] && dist(h, u) < 140)
        u.hp = Math.min(u.max, u.hp + 3 * mods[7] * dt);
      if (u.hp <= 0) continue;
      if (u.target?.hp <= 0 || (u.until != null && u.until < g.time)) {
        u.target = u.move = u.until = null;
      }
      let goal = u.move,
        stop = 7;
      const range = (u.range || 0) + mods[8] * 22;
      if (u.damage) {
        u.cd -= dt;
        const inRange = (v) => v.speed && v.hp > 0 && dist(u, v) <= range + v.r;
        const enemyAnchor = g.sides[1 - i].anchor;
        const target =
          u.target && inRange(u.target)
            ? u.target
            : (nearest(u, teams[1 - i].filter(inRange)) ??
              (enemyAnchor.hp > 0 &&
              dist(u, enemyAnchor) < range + enemyAnchor.r
                ? enemyAnchor
                : null));
        if (u.target) {
          goal = u.target;
          stop = range + goal.r;
        }
        if (target && u.cd <= 0) {
          u.cd = u.cool / (1 + 0.2 * mods[1]);
          for (let n = 0; n <= (u.offset ? mods[6] : 0); n++) {
            g.fire(
              u,
              target,
              u.damage * (u.offset ? 0.36 : 1) * (1 + 0.2 * mods[0]),
            );
            g.shots.at(-1).duration += n * 0.1;
          }
        }
      }
      if (!u.speed) continue;
      if (u.offset && !goal) {
        if (u.type === "Harvester") {
          const field = nearest(h, g.fields);
          goal = u.load ? h : field;
          stop = u.load ? 32 : 16;
          if (dist(u, goal) <= stop + 0.1) {
            if (u.load) {
              b.ore += 24;
              u.load = null;
              g.float(h, "◆ +24", "#89ffda");
            } else if ((u.work = (u.work || 0) + dt) >= 6) {
              u.load = "Ore";
              u.work = 0;
            }
          }
        } else {
          goal = g.grid.nearest({ x: h.x + u.offset.x, y: h.y + u.offset.y });
          if (u.type === "Welder" && dist(u, b.anchor) < 110)
            b.anchor.hp = Math.min(b.anchor.max, b.anchor.hp + 18 * dt);
        }
      }
      // Formation separation must never push a stationary commander off a dig.
      g.moveUnit(u, goal, stop, dt, u === h ? [] : allies);
      if (u.offset && u.until && u.move && dist(u, u.move) < 35)
        u.move = u.until = null;
    }
    this.objectives(dt);
  }
}
