// Mouse hover is transient and never primes a touchscreen confirmation.
export class OrderPreview {
  get shown() {
    return this.hovered ?? this.type;
  }
  select(type, issue, device = "touch") {
    if (device === "mouse") {
      issue();
      return;
    }
    this.hovered = null;
    if (this.type === type) issue();
    else this.type = type;
  }
}

export class PanGesture {
  points = new Map();
  cancelled = false;
  down(id, x, y) {
    this.points.set(id, { x, y });
    if (this.points.size > 1) this.cancelled = true;
    return this.cancelled;
  }
  move(id, x, y) {
    const old = this.points.get(id);
    if (!old) return;
    this.points.set(id, { x, y });
    if (this.points.size === 2)
      return { x: (old.x - x) / 2, y: (old.y - y) / 2 };
  }
  up(id) {
    const allow = this.points.delete(id) && !this.cancelled;
    if (!this.points.size) this.cancelled = false;
    return allow;
  }
  reset() {
    this.points.clear();
    this.cancelled = false;
  }
}

export class ResourceChanges {
  entries = [];
  sample(value, now) {
    const delta = value - (this.last ?? value);
    this.last = value;
    this.entries = this.entries.filter((item) => now - item.start < 1450);
    if (!delta) return;
    const last = this.entries.at(-1);
    if (last && now - last.start <= 500) last.amount += delta;
    else this.entries.push({ amount: delta, start: now });
    if (this.entries.length > 3) this.entries.shift();
    return this.entries.at(-1);
  }
}
