// Reverse breadth-first searches are shared by squads headed to the same tile.
export const tile = 32;
export class Basin {
  constructor(fast) {
    this.cols = fast ? 52 : 76;
    this.rows = fast ? 24 : 32;
    this.w = this.cols * tile;
    this.h = this.rows * tile;
    this.rocks = new Uint8Array(this.cols * this.rows);
    this.routes = new Map();
    const mid = this.cols / 2,
      half = this.rows / 2;
    // Mirrored passes, a broken central ridge, and two outer lanes.
    for (let y = 0; y < this.rows; y++)
      for (let x = 0; x < this.cols; x++) {
        const dx = Math.min(x, this.cols - 1 - x),
          dy = Math.min(y, this.rows - 1 - y);
        const gate = Math.floor(mid * 0.54);
        if (
          dy === 0 ||
          (dx >= gate &&
            dx < gate + 4 &&
            dy >= 4 &&
            dy < half - 2 - Math.abs(dx - gate - 2)) ||
          (dx >= mid - 3 && dy >= half - 3 + (mid - 1 - dx)) ||
          (dx >= mid - 6 && dx < mid - 4 && dy < 5) ||
          (dx >= 10 && dx <= 12 && dy < 3)
        )
          this.rocks[y * this.cols + x] = 1;
      }
  }
  index({ x, y }) {
    return Math.floor(y / tile) * this.cols + Math.floor(x / tile);
  }
  center(i) {
    return {
      x: ((i % this.cols) + 0.5) * tile,
      y: (Math.floor(i / this.cols) + 0.5) * tile,
    };
  }
  open(p) {
    return (
      p.x >= 0 &&
      p.y >= 0 &&
      p.x < this.w &&
      p.y < this.h &&
      !this.rocks[this.index(p)]
    );
  }
  fits(p, r) {
    for (
      let x = Math.floor((p.x - r) / tile);
      x <= Math.floor((p.x + r) / tile);
      x++
    )
      for (
        let y = Math.floor((p.y - r) / tile);
        y <= Math.floor((p.y + r) / tile);
        y++
      )
        if (!this.open({ x: x * tile, y: y * tile })) return false;
    return true;
  }
  nearest(p) {
    if (this.open(p)) return p;
    let best = Infinity,
      result;
    this.rocks.forEach((blocked, i) => {
      if (blocked) return;
      const c = this.center(i),
        d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2;
      if (d < best) {
        best = d;
        result = c;
      }
    });
    return result;
  }
  flow(end) {
    if (this.routes.has(end)) return this.routes.get(end);
    const next = new Int16Array(this.rocks.length).fill(-1),
      queue = new Int16Array(next.length);
    let tail = 1;
    queue[0] = end;
    next[end] = end;
    for (let head = 0; head < tail; head++) {
      const i = queue[head],
        x = i % this.cols;
      for (const j of [
        i - this.cols,
        i + this.cols,
        x ? i - 1 : -1,
        x < this.cols - 1 ? i + 1 : -1,
      ]) {
        if (next[j] !== -1 || this.rocks[j]) continue;
        next[j] = i;
        queue[tail++] = j;
      }
    }
    if (this.routes.size >= 64)
      this.routes.delete(this.routes.keys().next().value);
    this.routes.set(end, next);
    return next;
  }
  // Traverse every crossed grid edge, including both neighbors at a corner.
  clear(a, b) {
    let i = this.index(a),
      end = this.index(b);
    const dx = b.x - a.x,
      dy = b.y - a.y,
      sx = Math.sign(dx),
      sy = Math.sign(dy) * this.cols;
    let tx = dx
      ? ((Math.floor(a.x / tile) + (dx > 0)) * tile - a.x) / dx
      : Infinity;
    let ty = dy
      ? ((Math.floor(a.y / tile) + (dy > 0)) * tile - a.y) / dy
      : Infinity;
    while (i !== end) {
      if (i % this.cols === end % this.cols) tx = Infinity;
      if (Math.floor(i / this.cols) === Math.floor(end / this.cols))
        ty = Infinity;
      if (tx === ty && (this.rocks[i + sx] || this.rocks[i + sy])) return false;
      if (tx < ty) {
        i += sx;
        tx += tile / Math.abs(dx);
      } else {
        i += sy;
        ty += tile / Math.abs(dy);
      }
      if (this.rocks[i] !== 0) return false;
    }
    return true;
  }
  waypoint(u, goal) {
    const end = this.index(goal);
    if (
      u.destination === end &&
      u.waypoint &&
      Math.hypot(u.waypoint.x - u.x, u.waypoint.y - u.y) > 2 &&
      this.clear(u, u.waypoint)
    )
      return u.waypoint;
    u.destination = end;
    u.waypoint = null;
    if (this.clear(u, goal)) return goal;
    const next = this.flow(end);
    let i = this.index(u);
    while (i !== end && next[i] >= 0) {
      i = next[i];
      const p = this.center(i);
      if (!this.clear(u, p)) break;
      u.waypoint = p;
    }
    return u.waypoint || this.center(this.index(u));
  }
}
