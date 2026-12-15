import { channelSeconds } from "./clash.js";
import { makeSprites, activeSprite } from "./sprites.js";
import { tile } from "./terrain.js";
import { names } from "./engine.js";
const source = new Image();
source.src = "mockup-a-faithful-ps1.png";
export const ready = source.decode();
function canvas(w, h) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return el.getContext("2d");
}
// Silhouettes in the supplied 900-wide composition
const shapes = [
  [
    48,
    50,
    218,
    165,
    "0 89 21 71 42 72 53 55 54 0 67 48 102 39 111 9 131 0 153 8 139 23 134 36 151 41 177 91 199 92 218 141 68 165 7 126",
  ],
  [
    275,
    73,
    154,
    106,
    "0 66 27 55 27 8 59 5 67 23 68 50 76 31 99 30 113 33 114 0 123 0 124 52 142 56 154 86 31 106",
  ],
  [49, 214, 160, 90, "0 46 12 19 46 0 61 20 133 15 160 66 38 90 0 74"],
  [
    269,
    189,
    117,
    84,
    "0 49 8 15 25 18 46 23 47 0 57 28 97 24 117 66 33 84 0 68",
  ],
  [270, 215, 112, 57, "0 18 90 0 112 45 29 57 0 46"],
  [767, 75, 70, 81, "0 76 24 42 30 0 40 0 47 44 70 77 33 81"],
  [
    138,
    49,
    99,
    105,
    "0 44 35 39 37 24 21 10 42 0 66 8 49 26 48 36 68 51 99 104 14 105",
  ],
  [192, 290, 66, 41, "0 24 17 19 24 4 51 0 66 9 66 30 14 41 0 35"],
  [
    445,
    211,
    30,
    28,
    "0 26 6 9 12 0 19 3 20 10 30 9 30 14 20 15 24 28 14 26 12 19 8 28",
  ],
  [
    477,
    173,
    32,
    31,
    "0 29 6 20 5 10 13 0 20 5 19 11 32 8 32 14 18 17 23 29 15 30 11 22 8 31",
  ],
  [705, 116, 46, 28, "0 15 11 3 36 0 46 9 45 24 8 28"],
  [
    463,
    255,
    68,
    59,
    "0 54 11 37 9 8 38 0 50 10 58 8 68 20 68 28 49 27 46 37 57 56 43 59 29 42 20 42 13 58",
  ],
  [
    544,
    291,
    79,
    64,
    "0 59 13 39 11 10 46 0 58 10 79 12 79 24 58 25 47 38 62 59 48 64 34 44 22 44 17 61",
  ],
  [193, 428, 94, 67],
  [255, 315, 76, 45],
  [
    97,
    326,
    83,
    61,
    "0 49 4 28 13 16 19 32 30 21 38 0 47 9 49 23 62 10 71 30 82 22 83 50 58 56 43 51 34 60 5 56",
  ],
  [
    500,
    59,
    153,
    91,
    "0 42 17 24 27 4 63 0 116 7 129 26 135 51 153 76 117 89 63 72 21 66",
  ],
  [645, 53, 48, 85, "0 74 14 46 22 0 26 0 35 41 48 76 21 85"],
];
export const sprites = {};
export function prepare() {
  shapes.forEach(([x, y, w, h, path], i) => {
    let c = canvas(w, h);
    if (path) {
      c.beginPath();
      let points = path.split(" ").map(Number);
      while (points.length) c.lineTo(points.shift(), points.shift());
      c.clip();
    }
    c.drawImage(source, -x, -y, 900, 507);
    sprites[
      names.slice(0, 13)[i] ||
        ["Pilot", "Loaded", "Ore", "Ridge", "Relay"][i - 13]
    ] = c.canvas;
  });
  const truck = canvas(66, 41);
  truck.drawImage(sprites.Harvester, 0, 0);
  truck.fillStyle = "#a78038";
  truck.fillRect(26, 6, 26, 14);
  truck.fillRect(47, 1, 16, 5);
  truck.fillStyle = "#77f8df";
  truck.fillRect(34, 6, 5, 14);
  truck.fillRect(30, 11, 13, 4);
  sprites.Welder = truck.canvas;
  makeSprites(sprites);
}
export function terrain(grid) {
  const { w, h } = grid;
  let c = canvas(w, h),
    rand = Math.random;
  c.fillStyle = "#332e31";
  c.fillRect(0, 0, w, h);
  for (let j = 0; j < (w * h) / 35; j++) {
    c.fillStyle = rand() < 0.5 ? "#17161c29" : "#836f6022";
    c.fillRect(rand() * w, rand() * h, rand() * 24, rand() * 7);
  }
  for (let x = 0; x < w; x += 80)
    for (let y = 0; y < h; y += 56) {
      c.strokeStyle = "#96826c27";
      c.strokeRect(x, y, 79, 55);
    }
  // Broken service roads, apron markings and basalt outcrops
  for (let side of [0, 1]) {
    c.save();
    if (side) {
      c.translate(w, 0);
      c.scale(-1, 1);
    }
    c.translate(156, h / 2);
    c.transform(1, -0.09, 0.3, 1, 0, 0);
    for (let j = -2; j <= 5; j++)
      for (let i = -1; i <= 1; i++) {
        c.fillStyle = "#14151950";
        c.fillRect(j * 58 - 25, i * 36 - 16, 56, 34);
        c.strokeStyle = "#87725855";
        c.strokeRect(j * 58 - 25, i * 36 - 16, 56, 34);
      }
    c.fillStyle = "#b2943e77";
    for (let x = -116; x < 299; x += 18)
      for (let y of [-47, 48]) if (rand() > 0.22) c.fillRect(x, y, 10, 2);
    c.restore();
  }
  for (let j = 0; j < 36; j++) {
    let x = rand() * w,
      y = rand() * h;
    for (let k = 0; k < 21; k++) {
      let a = x + rand() * 50,
        b = y + rand() * 26,
        r = rand() * 6;
      c.fillStyle = "#141219";
      c.fillRect(a, b, r, r * 0.7);
      c.fillStyle = "#564955";
      c.fillRect(a, b, r, 1);
    }
  }
  grid.rocks.forEach((blocked, i) => {
    if (!blocked) return;
    const { x, y } = grid.center(i);
    c.fillStyle = "#100e16";
    c.fillRect(x - tile / 2, y - tile / 2, tile, tile);
    c.drawImage(sprites.Ridge, x - 19, y - 22, 39, 38);
    if (!grid.rocks[i + grid.cols]) {
      c.fillStyle = "#675961";
      c.fillRect(x - 16, y + 14, 32, 2);
    }
  });
  let pixels = c.getImageData(0, 0, w, h),
    data = pixels.data;
  for (let j = 0; j < data.length; j += 4) {
    let n = rand() * 23 - 11 + (((j / 4 + Math.floor(j / 4 / w)) % 2) * 7 - 3);
    for (let k = 0; k < 3; k++)
      data[j + k] = Math.round((data[j + k] + n) / 6) * 6;
  }
  c.putImageData(pixels, 0, 0);
  return c.canvas;
}
export function draw(c, g, cam, selected, placing, pointer, box) {
  const time = g.time;
  c.fillStyle = "#09090c";
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.save();
  c.translate(-Math.round(cam.x), -Math.round(cam.y));
  c.drawImage(g.land, 0, 0);
  function ring(u, r, color, f = 0.48) {
    c.beginPath();
    c.ellipse(u.x, u.y, r, r * f, 0, 0, 7);
    c.strokeStyle = color;
    c.stroke();
  }
  if (g.clash) {
    for (const s of g.clash.sites) {
      c.globalAlpha = s.owner === null ? 1 : 0.35;
      c.drawImage(sprites.Cache, s.x - 30, s.y - 35);
      if (s.owner === null) {
        ring(s, 48, "#ffda60", 1);
        c.fillStyle = "#ffda60";
        c.fillRect(s.x - 26, s.y + 16, (52 * Math.max(...s.progress)) / 5, 4);
      }
      c.globalAlpha = 1;
    }
    g.sides.forEach((b, i) => ring(b.anchor, 88, i ? "#ff7265" : "#75ffcb", 1));
  }
  for (let f of g.fields) {
    let { x, y } = f;
    if (f.type === "Ore") {
      for (let j = -1; j <= 1; j++)
        c.drawImage(
          sprites.Ore,
          x - 27 + j * 26,
          y - 29 + Math.abs(j) * 9,
          54,
          40,
        );
    } else {
      c.fillStyle = "#16111c";
      c.fillRect(x - 20, y - 7, 40, 14);
      for (let j = 0; j < 5; j++) {
        ring({ x, y: y - j * 2 }, 21 - j, "#9954fe");
        c.fillStyle = "#db92ff";
        c.fillRect(x - 12 + j * 6, y - 9, 3, -10 - 8 * Math.sin(time * 4 + j));
      }
    }
  }
  for (let u of [...g.units].sort((a, b) => a.y - b.y)) {
    const { x, y, type, r } = u,
      color = u.side === 2 ? "#ffa340" : u.side ? "#fa4145" : "#95ee54";
    if (x < cam.x - 90 || x > cam.x + c.canvas.width + 90) continue;
    let img = activeSprite(u, time, sprites[u.load ? "Loaded" : type]),
      w = type === "Hero" ? 102 : r * (u.speed ? 3 : type === "HQ" ? 2.65 : 3),
      h = (w * img.height) / img.width;
    c.fillStyle = "#0008";
    c.beginPath();
    c.ellipse(x - 4, y, w * 0.54, w * 0.17, 0, 0, 7);
    c.fill();
    if (selected.includes(u)) ring(u, r * 1.4, color);
    if (placing && !u.side && !u.speed && !u.site) ring(u, 185, "#bdd87766", 1);
    c.save();
    c.translate(Math.round(x), Math.round(y));
    if (u.side) c.scale(-1, 1);
    if (u.site) c.globalAlpha = 0.4;
    c.drawImage(img, -w / 2, -h * 0.85, w, h);
    if (u.site) {
      c.globalAlpha = 1;
      const fill = 1 - u.site.left / u.site.total;
      c.fillStyle = "#bb9247";
      for (let j = -1; j <= 1; j++)
        c.fillRect(j * w * 0.42, -h * 0.8, 2, h * 0.9);
      for (let j = 0; j < 4; j++)
        c.fillRect(-w * 0.42, -j * h * 0.24, w * 0.84, 2);
      c.fillStyle = "#fff7ac";
      c.fillRect(-w * 0.42, -h * 0.8 * ((time * 1.7) % 1), w * 0.84, 2);
      c.fillStyle = "#0a1007";
      c.fillRect(-r, 5, 2 * r, 6);
      c.fillStyle = "#f6ce65";
      c.fillRect(-r, 6, 2 * r * fill, 4);
    }
    if (u.welding) {
      c.fillStyle = "#89ffe2";
      c.fillRect(12, -16, 4 + Math.sin(time * 28) * 3, 5);
    }

    if (u.load === "Plasma") {
      c.fillStyle = "#cb79ff";
      c.fillRect(2, -16, 10, 6);
    }
    if (type === "Siege Coil" || type === "Lancer") {
      c.fillStyle = "#a89d87";
      c.fillRect(w * 0.25, -h * 0.62, w * 0.56, 3);
    }
    if (!u.speed || (u.side && type !== "Hero" && u.side !== 2)) {
      c.fillStyle = color;
      c.fillRect(-w * 0.14, -h * 0.44, w * 0.28, 3);
    }
    c.fillStyle = "#090908";
    c.fillRect(-r - 1, -h * 0.85 - 7, r * 2 + 2, 5);
    c.fillStyle = color;
    c.fillRect(-r, -h * 0.85 - 6, (r * 2 * u.hp) / u.max, 2);
    c.restore();
    if (type === "Hero") {
      const side = g.sides[u.side],
        tint = u.side ? "#ff6f54" : "#60ffe3";
      const meter = (yy, f) => {
        c.fillStyle = "#080d12";
        c.fillRect(x - 31, yy, 62, 6);
        c.fillStyle = tint;
        c.fillRect(x - 30, yy + 1, 60 * f, 4);
      };
      if (u.queue.length) meter(y + 15, 1 - u.queue[0].left / u.queue[0].total);
      if (
        side.channel > 0 &&
        Math.hypot(
          x - g.sides[1 - u.side].anchor.x,
          y - g.sides[1 - u.side].anchor.y,
        ) <= 88
      ) {
        meter(y + 23, side.channel / channelSeconds);
        ring(u, 39 + Math.sin(time * 7) * 5, tint);
        for (let j = 0; j < 10; j++) {
          const a = (j * Math.PI) / 5 + time * 3;
          c.fillStyle = tint;
          c.fillRect(
            x + Math.cos(a) * 35,
            y + Math.sin(a) * 14 - ((time * 44 + j * 9) % 85),
            2,
            8,
          );
        }
      }
    }
  }
  for (const u of selected) {
    if (u.destinationPoint) {
      const { x, y } = u.destinationPoint;
      c.strokeStyle = u.target ? "#fa9a69" : "#a3dfb5";
      c.setLineDash([3, 4]);
      c.beginPath();
      c.moveTo(u.x, u.y);
      c.lineTo(x, y);
      c.stroke();
      c.setLineDash([]);
      ring({ x, y }, 9, c.strokeStyle);
      c.fillStyle = c.strokeStyle;
      c.fillRect(x - 2, y - 2, 4, 4);
    }
    if (!u.rally || u.side) continue;
    const { x, y } = u.rally;
    {
      c.setLineDash([4, 5]);
      c.strokeStyle = "#d1ec9e";
      c.beginPath();
      c.moveTo(u.x, u.y);
      c.lineTo(x, y);
      c.stroke();
      c.setLineDash([]);
    }
    c.fillStyle = "#ffef82";
    c.fillRect(x, y - 27, 2, 28);
    c.fillRect(x + 2, y - 27, 15, 10);
    ring({ x, y }, 8, "#ffef82");
  }
  for (const shot of g.shots) {
    const t = shot.age / shot.duration,
      dx = shot.target.x - shot.x,
      dy = shot.target.y - shot.target.r * 0.5 - shot.y;
    const size = shot.heavy ? 4 : 2;
    const tracer = shot.side
      ? shot.weapon === "Lancer"
        ? "#ff75bf"
        : shot.heavy
          ? "#ff3621"
          : "#ff7959"
      : shot.weapon === "Lancer"
        ? "#92ccff"
        : shot.heavy
          ? "#ff9837"
          : "#ffdf61";
    const arc = shot.weapon === "Siege Coil" ? 38 : shot.heavy ? 12 : 4;
    for (let n = 3; n >= 0; n--) {
      const a = Math.max(0, t - n * 0.035);
      c.fillStyle = n === 0 ? "#fff6c0" : tracer;
      c.globalAlpha = 1 - n * 0.2;
      c.fillRect(
        shot.x + dx * a,
        shot.y + dy * a - 4 * arc * a * (1 - a),
        size,
        size,
      );
    }
    c.globalAlpha = 1;
  }
  for (const f of g.fx) {
    const spread = f.kill ? 25 : f.flash ? 5 : 8;
    for (let j = 0; j < (f.kill ? 22 : 7); j++) {
      c.fillStyle = j % 2 ? "#ff8a35" : "#fff8bd";
      c.fillRect(
        f.x + (Math.random() - 0.5) * spread,
        f.y + (Math.random() - 0.5) * spread,
        3,
        3,
      );
    }
  }
  c.save();
  c.font = "bold 11px monospace";
  c.textAlign = "center";
  c.lineWidth = 3;
  c.strokeStyle = "#0a090a";
  for (const f of g.numbers) {
    const y = f.y - (1 - f.life) * 26;
    c.globalAlpha = Math.min(1, f.life * 2);
    c.fillStyle = f.color;
    c.strokeText(f.text, f.x, y);
    c.fillText(f.text, f.x, y);
  }
  c.restore();
  if (pointer && placing)
    ring(pointer, 32, g.check(placing, 0, pointer) ? "red" : "lime", 1);
  if (box) {
    c.strokeStyle = "#abff65";
    c.strokeRect(box.x, box.y, pointer.x - box.x, pointer.y - box.y);
  }
  c.restore();
}
