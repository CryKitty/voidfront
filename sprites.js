// Low-resolution sprite sheets are drawn once. Activity is a frame lookup.
const frames = {};
export function makeSprites(sprites) {
  const originals = { ...sprites };
  const sizes = {
    HQ: [112, 104],
    Refinery: [96, 74],
    Barracks: [106, 49],
    Factory: [108, 76],
    "Supply Depot": [88, 68],
    Turret: [84, 62],
    "Tech Lab": [100, 84],
    Hero: [88, 92],
    Skitter: [46, 32],
    "Core Pylon": [76, 90],
    Cache: [60, 46],
  };
  for (const [name, [w, h]] of Object.entries(sizes)) {
    frames[name] = Array.from(
      {
        length:
          name === "Turret"
            ? 32
            : name === "Hero"
              ? 12
              : ["Skitter", "Core Pylon", "Cache"].includes(name)
                ? 1
                : 9,
      },
      (_, frame) => {
        const el = document.createElement("canvas");
        el.width = w;
        el.height = h;
        const c = el.getContext("2d");
        const dark = "#15161c",
          steel = "#56545a",
          rim = "#928e81",
          olive = "#535545",
          gold = "#d4a74c",
          glow = "#92fff0";
        function box(x, y, width, height, color) {
          c.fillStyle = color;
          c.fillRect(Math.round(x), Math.round(y), width, height);
        }
        function oval(x, y, rx, ry, color) {
          c.fillStyle = color;
          c.beginPath();
          c.ellipse(x, y, rx, ry, 0, 0, 7);
          c.fill();
        }
        function poly(color, ...points) {
          c.fillStyle = color;
          c.beginPath();
          for (let j = 0; j < points.length; j += 2)
            c.lineTo(points[j], points[j + 1]);
          c.closePath();
          c.fill();
        }
        function block(x, y, a, b, color = steel) {
          box(x, y, a, b, dark);
          box(x + 2, y + 2, a - 5, b - 5, color);
          poly(rim, x, y, x + 6, y - 5, x + a + 5, y - 5, x + a, y);
          poly(
            "#303038",
            x + a,
            y,
            x + a + 5,
            y - 5,
            x + a + 5,
            y + b - 6,
            x + a,
            y + b,
          );
          for (let i = 3; i < a - 5; i += 9) box(x + i, y + 3, 2, 2, dark);
        }
        function dish(x, y) {
          box(x - 1, y, 3, 15, steel);
          const r = frame ? 3 + 9 * Math.abs(Math.cos(frame * 0.78)) : 11;
          poly(rim, x - r, y - 6, x + r, y - 6, x + 3, y + 2, x - 3, y + 2);
          box(x, y - 11, 2, 9, dark);
          box(x, y - 11, 2, 2, glow);
        }
        function bay(x, y, a, b) {
          box(x, y, a, b, dark);
          for (let j = 2; j < b - 3; j += 4)
            box(x + 3, y + j, a - 6, 2, "#494849");
          for (let i = 0; i < 4; i++)
            for (const edge of [x - 4, x + a]) box(edge, y + i * 5, 4, 3, gold);
        }
        switch (name) {
          case "HQ":
            c.drawImage(originals.HQ, 0, 16, w, h - 16);
            block(47, 30, 22, 27, olive);
            box(51, 35, 14, 5, dark);
            box(52, 36, 12, 2, glow);
            dish(56, 12);
            box(39, 6, 2, 40, rim);
            box(38, 5, 4, 3, gold);
            if (frame) box(43 + frame * 3, 76, 6, 3, glow);
            break;
          case "Refinery":
            block(5, 45, 81, 24);
            for (const x of [9, 32]) {
              box(x, 20, 20, 40, steel);
              box(x + 3, 21, 4, 37, rim);
              for (const y of [20, 34, 53]) oval(x + 10, y, 11, 4, dark);
              oval(x + 10, 19, 10, 3, rim);
            }
            for (const x of [60, 77]) {
              box(x, 14, 8, 35, dark);
              box(x + 2, 14, 3, 33, rim);
              box(x, 21, 8, 5, "#a85433");
              if (frame)
                oval(
                  x + 3 + frame * 0.7,
                  14 - frame * 1.7,
                  2 + frame * 0.45,
                  4,
                  "#bcb6ab90",
                );
            }
            block(51, 40, 36, 28, olive);
            box(55, 43, 6, 20, dark);
            box(56, 62 - frame * 2, 4, frame * 2 + 1, glow);
            for (let j = 0; j < 4; j++) box(66, 46 + j * 4, 16, 2, dark);
            break;
          case "Barracks":
            c.drawImage(originals.Barracks, 0, 5, w, 44);
            block(9, 16, 84, 28, olive);
            bay(27, 23, 49, 21);
            box(25, 16, 53, 3, gold);
            if (frame) box(24 + frame * 5, 15, 11, 5, glow);
            break;
          case "Factory":
            block(6, 39, 91, 32);
            block(19, 30, 64, 13, olive);
            bay(24, 40, 59, 31);
            for (const x of [9, 90]) {
              box(x, 10, 5, 32, dark);
              box(x, 10, 2, 30, gold);
            }
            box(4, 7, 98, 9, dark);
            for (let x = 6; x < 98; x += 8) box(x, 9, 5, 5, gold);
            {
              const x = 18 + (frame ? Math.abs(4 - frame) * 14 : 0);
              box(x, 6, 12, 12, rim);
              box(x + 5, 18, 2, 11, dark);
              box(x + 3, 27, 6, 3, gold);
              if (frame)
                for (let j = 0; j < 5; j++)
                  box(
                    x + ((j * 3 + frame) % 14),
                    55 + ((j * 7 + frame) % 13),
                    2,
                    3,
                    j % 2 ? glow : gold,
                  );
            }
            break;
          case "Supply Depot":
            box(67, 6, 3, 46, rim);
            box(65, 2, 7, 7, frame % 2 ? "#ffdc57" : "#7c4128");
            for (const [x, y] of [
              [18, 22],
              [42, 22],
              [4, 44],
              [29, 44],
              [54, 44],
            ]) {
              block(x, y, 23, 20, olive);
              box(x + 4, y, 3, 19, dark);
              box(x + 16, y, 3, 19, dark);
              box(x + 9, y + 7, 5, 4, gold);
            }
            break;
          case "Turret":
            oval(42, 46, 31, 13, dark);
            oval(42, 42, 29, 12, steel);
            oval(42, 40, 23, 10, olive);
            c.save();
            c.translate(42, 32);
            c.scale(1, 0.76);
            c.rotate(((frame % 16) * Math.PI) / 8);
            box(0, -4, frame >= 16 ? 28 : 36, 9, dark);
            box(0, -3, frame >= 16 ? 27 : 35, 3, rim);
            block(-14, -8, 25, 18, olive);
            box(-9, -5, 8, 3, gold);
            c.restore();
            break;
          case "Tech Lab":
            block(9, 56, 75, 22);
            oval(49, 51, 32, 26, dark);
            oval(49, 50, 29, 24, "#426269");
            for (let j = -2; j <= 2; j++)
              oval(
                49 + j * 9,
                49,
                3,
                Math.sqrt(400 - j * j * 58),
                frame && frame % 4 < 2 ? glow : "#73928d",
              );
            box(16, 60, 66, 7, dark);
            box(20, 62, 58, 2, glow);
            for (const x of [34, 48, 61]) box(x, 4 + (x % 9), 2, 22, rim);
            dish(15, 24);
            dish(83, 20);
            break;
          case "Core Pylon":
            block(9, 68, 54, 18);
            poly(steel, 15, 66, 28, 17, 48, 17, 60, 66);
            poly(dark, 37, 18, 48, 18, 60, 66, 39, 66);
            poly(glow, 37, 2, 48, 21, 37, 40, 26, 21);
            box(35, 10, 4, 49, "#ecffdd");
            break;
          case "Cache":
            block(4, 27, 45, 14, olive);
            block(9, 13, 11, 19);
            block(35, 9, 10, 22);
            poly(gold, 28, 8, 35, 17, 28, 26, 21, 17);
            break;
          case "Skitter":
            for (const dir of [-1, 1]) {
              for (let k = 0; k < 3; k++) {
                const x = 23 + dir * (9 + k * 4);
                poly(
                  "#c86b38",
                  23,
                  13,
                  x,
                  6 + k * 5,
                  x + dir * 3,
                  26 + k * 2,
                  x - dir * 2,
                  14 + k * 4,
                );
              }
            }
            oval(23, 15, 13, 10, "#492e3b");
            poly("#ba5f46", 9, 14, 21, 2, 35, 11, 26, 16, 18, 19);
            box(24, 11, 9, 3, "#ffda65");
            box(30, 17, 7, 3, gold);
            break;
          case "Hero": {
            // Paired six-frame sheets: idle, four steps, recoil.
            const enemy = frame >= 6,
              phase = frame % 6,
              step = [0, 4, 0, -4, 0, 0][phase];
            const trim = enemy ? "#fc5449" : "#48ded0",
              light = enemy ? "#ffce82" : "#caffdf",
              cloth = enemy ? "#632432" : "#174c55";
            const shadow = "#11141e",
              plate = "#495361",
              edge = "#899499",
              hair = "#482529",
              skin = "#cb8560";
            const pull = phase === 5 ? 6 : 0;
            c.translate(0, step ? -2 : 0);
            // Windblown split command coat
            poly(
              shadow,
              33,
              26,
              54,
              27,
              59,
              76,
              44,
              72,
              34,
              83,
              20,
              76,
              1,
              82,
              14,
              55,
            );
            poly(cloth, 31, 30, 45, 31, 27 + step, 72, 4, 78, 18, 55);
            poly(trim, 31, 30, 15, 62, 6, 76, 11, 61, 22, 43);
            poly("#273641", 35, 31, 40, 49, 23, 74, 14, 72);
            poly(trim, 5, 77, 26 + step, 69, 25 + step, 73, 3, 81);
            for (const sign of [-1, 1]) {
              const x = 39 + sign * (8 + step);
              poly(
                shadow,
                36 + sign * 4,
                48,
                46 + sign * 5,
                51,
                x + 7,
                85,
                x - 6,
                85,
              );
              box(x - 5, 65, 11, 14, plate);
              box(x - 5, 63, 11, 4, edge);
              box(x - 6, 80, 16, 7, shadow);
              box(x - 4, 81, 11, 2, rim);
            }
            // Fitted breastplate, mantle, belt and rank bars
            poly(shadow, 25, 26, 49, 24, 58, 37, 50, 54, 28, 54);
            poly(plate, 29, 27, 48, 28, 54, 36, 45, 48, 34, 43);
            poly(edge, 37, 34, 51, 30, 54, 36, 42, 38);
            box(29, 47, 21, 6, dark);
            box(38, 47, 7, 5, gold);
            poly(cloth, 26, 50, 38, 53, 30, 76, 16 + step, 72);
            poly(trim, 36, 52, 38, 53, 32, 76, 28, 76);
            poly(cloth, 46, 52, 51, 50, 63, 74, 53, 72);
            poly(trim, 46, 52, 48, 52, 56, 72, 53, 72);
            // Profile, tied hair, swept officer cap and illuminated monocle
            poly(hair, 35, 10, 21, 9, 7, 35, 23, 27, 30, 15);
            poly("#994c38", 27, 11, 14, 19, 8, 32, 22, 18);
            oval(40, 16, 11, 12, hair);
            poly(skin, 38, 11, 50, 11, 54, 20, 51, 21, 49, 27, 39, 24, 35, 18);
            poly("#ffc498", 45, 17, 50, 16, 53, 20, 49, 20, 48, 24, 45, 23);
            poly(shadow, 28, 13, 27, 5, 45, 2, 53, 8, 61, 13, 41, 12);
            poly(plate, 29, 6, 44, 3, 50, 7, 36, 10);
            box(31, 10, 21, 2, trim);
            box(43, 5, 4, 4, gold);
            box(40, 14, 12, 4, shadow);
            box(45, 15, 7, 2, light);
            box(33, 14, 5, 8, edge);
            poly(trim, 21, 20, 40, 26, 54, 24, 49, 31, 30, 30);
            poly(plate, 21, 30, 34, 25, 42, 36, 30, 42, 20, 38);
            box(22, 31, 14, 3, trim);
            box(25, 36, 8, 2, gold);
            // Long forked plasma caster
            c.translate(-pull, phase === 5 ? -3 : 0);
            poly(
              shadow,
              30,
              39,
              49,
              34,
              80,
              34,
              85,
              42,
              56,
              44,
              47,
              50,
              40,
              45,
            );
            box(49, 35, 32, 3, edge);
            box(61, 39, 23, 2, trim);
            box(74, 32, 12, 4, dark);
            box(75, 42, 11, 3, dark);
            box(53, 30, 11, 5, plate);
            box(61, 30, 4, 3, light);
            box(33, 40, 13, 6, rim);
            box(44, 39, 6, 7, shadow);
            box(55, 42, 6, 5, steel);
            if (pull) oval(85, 39, 3, 6, light);
            break;
          }
        }
        // Static grain is seeded identically across frames.
        let seed = 17;
        c.globalCompositeOperation = "source-atop";
        for (let j = 0; j < (w * h) / 3; j++) {
          seed = (seed * 16807) % 2147483647;
          box(
            seed % w,
            (seed >> 9) % h,
            1,
            1,
            seed % 2 ? "#0003" : "#ffdfa920",
          );
        }
        return el;
      },
    );
    sprites[name] = frames[name][0];
  }
}
export function activeSprite(u, time, base) {
  const sheet = frames[u.type];
  if (!sheet || sheet.length === 1 || u.site) return base;
  if (u.type === "Hero") {
    const phase =
      time - u.lastShot < 0.18
        ? 5
        : u.destinationPoint
          ? 1 + (Math.floor(time * 7) % 4)
          : 0;
    return sheet[u.side * 6 + phase];
  }
  if (u.type === "Turret") {
    const v = u.tracking;
    if (v)
      u.heading =
        Math.round(
          (Math.atan2(v.y - u.y, (v.x - u.x) * (u.side ? -1 : 1)) * 8) /
            Math.PI +
            16,
        ) % 16;
    return sheet[(u.heading || 0) + (u.cd > u.cool - 0.13 ? 16 : 0)];
  }
  return u.queue.length || u.type === "Supply Depot" || u.activeUntil > time
    ? sheet[1 + (Math.floor(time * 6) % 8)]
    : base;
}
