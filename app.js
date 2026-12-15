import { PanGesture, ResourceChanges } from "./controls.js";
import {
  upgrades,
  escortCap,
  channelSeconds,
  fabricationCap,
} from "./clash.js";
import {
  OrderPreview,
  progress as fraction,
  unitTypes,
  research,
  Game,
  missions,
  names,
  rank,
  specs,
  dist,
} from "./engine.js";
import { ready, prepare, sprites, terrain, draw } from "./art.js";
const $ = (id) => document.getElementById(id),
  field = $("field"),
  ctx = field.getContext("2d"),
  map = $("map"),
  mini = map.getContext("2d");
let xp = Number(localStorage.voidXP) || 0,
  squad =
    (localStorage.voidMode ||
      (navigator.maxTouchPoints ? "Squad" : "Classic")) === "Squad";
let g,
  mission,
  hard = false,
  running = false,
  cam = { x: 0, y: 0 },
  selected = [],
  groups = {},
  placing,
  pointer,
  drag,
  context,
  rally,
  page = 0,
  notice,
  keys = {},
  last = 0;
const preview = new OrderPreview(),
  pan = new PanGesture();
let changes;
function device(event) {
  return (
    event.pointerType ||
    (event.sourceCapabilities?.firesTouchEvents ||
    (navigator.maxTouchPoints && !matchMedia("(hover:hover)").matches)
      ? "touch"
      : "mouse")
  );
}
function hover(el, t, u) {
  el.onpointerenter = (e) => {
    if (device(e) === "mouse") {
      preview.hovered = t;
      describe(u);
    }
  };
  el.onpointerleave = () => {
    if (preview.hovered === t) {
      preview.hovered = null;
      describe(u);
    }
  };
}

let showingSite = false,
  choosing = false;
const clock = (t) =>
  [Math.floor(t / 60), Math.floor(t % 60)]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
function button(parent, label, fn, active = false) {
  const b = document.createElement("button");
  b.textContent = label;
  b.onclick = fn;
  b.classList.toggle("active", active);
  $(parent).append(b);
  return b;
}
function screen(title, info, options) {
  running = false;
  choosing = false;
  $("groupBar").hidden = true;
  $("status").inert = true;
  $("battle").inert = true;
  drag = null;
  pan.reset();
  preview.hovered = null;
  keys = {};
  $("overlay").hidden = false;
  $("overlay").className = g ? "paused" : "";
  $("panel").innerHTML =
    "<small>⩔ &nbsp; COMMANDER &nbsp; / &nbsp; RANK " +
    rank(xp) +
    "</small>" +
    (title === "VOIDFRONT" ? "<h1>VOIDFRONT</h1>" : "<h2>" + title + "</h2>") +
    "<p>" +
    info +
    "</p>";
  for (let [label, fn, locked] of options)
    button("panel", label, fn).disabled = !!locked;
  $("overlay").scrollTop = 0;
}
function menu() {
  g = null;
  $("status").hidden = $("battle").hidden = true;
  screen("VOIDFRONT", "<small>TACTICAL COMMAND &nbsp; // &nbsp; 01</small>", [
    ["▶  Deploy", modes],
    ["Commander Rank", progress],
    ["Settings & Controls", settings],
  ]);
  $("panel").insertAdjacentHTML("beforeend", '<div id="banner"></div>');
}
function progress() {
  screen(
    "Commander Rank",
    xp +
      " XP · " +
      (100 - (xp % 100)) +
      ' to next rank<progress max="100" value="' +
      (xp % 100) +
      '"></progress><br>Earn XP for time in combat and match results.<br><br>' +
      [
        "Mission 1 · First Light",
        "Tier II damage & armor",
        "Siege Coil",
        "Hard AI",
        "Mission 2 · Black Ridge",
      ]
        .map((s, i) => (rank(xp) > i ? "◆ " : "◇ ") + (i + 1) + " &nbsp; " + s)
        .join("<br>"),
    [["Back", menu]],
  );
}
function modes() {
  screen("Select mode", "Choose a battlefield and objective.", [
    ["Skirmish · 10–15 min", () => start("Skirmish")],
    ["Blitz · 5 min", () => start("Blitz")],
    [
      "Hero Clash · 5–7 min",
      () =>
        screen(
          "Hero Clash",
          "Lead Commander Vale. Tap ground to move or an enemy to attack. Pan with two fingers. Hunt wandering packs for resources and XP. Scout for gold ruins and stand on one for 5 seconds to dig. Hold the red Pylon for 7 seconds or defeat its commander. Return to your Pylon to heal. Escort groups take one order, then follow again.",
          [
            ["Deploy Hero", () => start("Hero Clash")],
            ["Back", modes],
          ],
        ),
    ],
    ["Endurance · survive", () => start("Endurance")],
    ["Campaign", campaign],
    [
      "AI / " + (rank(xp) < 4 ? "Hard at rank 4" : hard ? "Hard" : "Standard"),
      () => {
        hard = !hard;
        modes();
      },
      rank(xp) < 4,
    ],
    ["Back", menu],
  ]);
}
function campaign() {
  screen(
    "Campaign",
    "Kestrel sector",
    missions
      .map((m) => [
        m.name + (rank(xp) < m.rank ? " · Rank " + m.rank : ""),
        () =>
          screen(m.name, m.text, [
            ["Begin mission", () => start("Campaign", m)],
            ["Back", campaign],
          ]),
        rank(xp) < m.rank,
      ])
      .concat([["Back", modes]]),
  );
}
function settings() {
  screen(
    "Controls",
    g?.clash
      ? "Tap to move Vale or attack an enemy. Select an escort type for one group order. Tap Hero to recenter. Pan with two fingers. Calls fabricate using Pylon Ore. Gold caches take 5 seconds and the red Pylon takes 7. Return to the teal ring to heal."
      : (squad
          ? "Tap a soldier for its squad or a truck to select it individually. Tap ground to move or an enemy to attack. Pan with two fingers."
          : "Drag a selection box or click a unit. Right-click to move or attack. On touch, tap a destination. Two-finger scroll or WASD to pan. Ctrl + 1–3 saves groups, 1–3 recalls.") +
          "<br><br>Tap the map to jump. Select harvesters and order them to blue ore or purple plasma. Build near your structures. Hover to inspect and click to order. On touch, tap twice. Select HQ to build, Barracks or Factory to train and Tech Lab to research. Flag sets a rally point.<br><br>B select HQ and build · Q select army · H home · Esc pause / cancel",
    [
      [
        squad ? "Squad → Switch to Classic" : "Classic → Switch to Squad",
        () => {
          squad = !squad;
          localStorage.voidMode = squad ? "Squad" : "Classic";
          settings();
        },
      ],
      ["Back", g ? pause : menu],
    ],
  );
}
function pause() {
  screen("Paused", g.mode + " / " + clock(g.time / g.rate), [
    ["Resume", resume],
    ["Settings & Controls", settings],
    [
      "Return to menu · forfeit",
      () =>
        screen("Withdraw?", "This match will end without XP.", [
          ["Withdraw", menu],
          ["Resume", resume],
        ]),
    ],
  ]);
}
function resume() {
  running = true;
  choosing = false;
  $("groupBar").hidden = !g.groups().length;
  $("status").inert = false;
  $("battle").inert = false;
  $("overlay").hidden = true;
  last = performance.now();
}
function finish() {
  const seconds = Math.floor(g.time / g.rate),
    gain = Math.floor(seconds / 6) + (g.result === "Victory" ? 100 : 40),
    old = rank(xp);
  xp += gain;
  localStorage.voidXP = xp;
  screen(
    g.endless ? "Signal lost" : g.result,
    (g.endless ? "Survived " : "Match time ") +
      clock(seconds) +
      " · " +
      (g.clash ? "Level " + g.sides[0].level : g.wave + " waves") +
      "<br>+" +
      gain +
      " XP" +
      (old < rank(xp) ? " · Rank advanced" : ""),
    [
      ["Play again", () => start(g.mode, mission)],
      ["Main menu", menu],
    ],
  );
}
function toast(s) {
  $("toast").textContent = s;
  clearTimeout(notice);
  notice = setTimeout(() => ($("toast").textContent = ""), 2400);
}
function start(mode, m) {
  mission = m;
  g = new Game(mode, rank(xp), hard || m?.hard);
  g.land = terrain(g.grid);
  $("status").hidden = $("battle").hidden = false;
  selected = [g.sides[0].home];
  groups = {};
  placing = pointer = null;
  resize();
  center({ x: 240, y: g.h / 2 });
  context = null;
  changes = { ore: new ResourceChanges(), gas: new ResourceChanges() };
  document.querySelectorAll(".delta").forEach((el) => el.remove());
  hud();
  resume();
  toast(
    g.clash
      ? "Tap to move · Hold gold ruins to dig"
      : squad
        ? "Squad · Tap to command"
        : "Classic · Right-click to command",
  );
}
function resize() {
  if (!g) return;
  const ratio = field.clientWidth / field.clientHeight;
  field.height = Math.round(
    Math.min(g.h, Math.max(235, Math.min(460, 790 / ratio))),
  );
  field.width = Math.round(field.height * ratio);
  ctx.imageSmoothingEnabled = false;
  clamp();
}
function clamp() {
  for (let [k, size, view] of [
    ["x", g.w, field.width],
    ["y", g.h, field.height],
  ])
    cam[k] =
      view > size
        ? (size - view) / 2
        : Math.max(0, Math.min(size - view, cam[k]));
}
function center(p) {
  cam.x = p.x - field.width / 2;
  cam.y = p.y - field.height / 2;
  clamp();
}
window.onresize = resize;
const descriptions = [
  "Command & training",
  "Drop-off · +60% yield",
  "Infantry production",
  "Vehicle production",
  "Supply +8",
  "Base defense",
  "Research & heavy units",
  "Gather resources",
  "Line infantry",
  "Anti-armor · ×1.8 vs heavy targets",
  "Fast flanker",
  "Heavy mech",
  "Artillery",
  "Repairs friendly structures · 18 HP per game second",
  "Damage +23%",
  "Armor +15%",
  "Damage +23%",
  "Armor +15%",
];
function icon(parent, t) {
  if (!sprites[t]) return;
  const img = sprites[t],
    c = img.cloneNode();
  c.getContext("2d").drawImage(img, 0, 0);
  parent.append(c);
}
function clashCommands(u, offset) {
  const b = g.sides[0],
    c = g.clash;
  button("controls", "Hero", () => {
    selected = [b.home];
    center(b.home);
    hud();
  });
  if (u !== b.home) {
    $("actions").textContent =
      (u?.type || "Escort") + " · Tap a destination or enemy";
    return;
  }
  const pages = Math.ceil(c.roster.length / 3);
  chevron(1, () => {
    commands(u, "main", (offset + 1) % pages);
    hud();
  });
  for (const t of c.roster.slice(3 * offset, 3 * offset + 3)) {
    const el = button("actions", "", () => {
      if (c.call(t)) toast(t + " queued");
      hud();
    });
    el.dataset.call = t;
    icon(el, t);
    el.insertAdjacentHTML(
      "beforeend",
      "<b>" + t + "</b><span>◆ " + specs[t][0] + " ORE</span>",
    );
  }
}
function showChoice() {
  const reward = g.clash.pending[0];
  screen(
    reward.source,
    "Choose one upgrade for this match.",
    reward.choices.map((k) => {
      const [symbol, title, detail] = upgrades[k];
      return [
        symbol + " " + title + " · " + detail,
        () => {
          g.clash.choose(k);
          resume();
          hud();
        },
      ];
    }),
  );
  choosing = true;
}
function heroCard(panel, b) {
  const h = b.home;
  icon(panel, "Hero");
  const badges = b.mods
    .map((n, k) => (n ? upgrades[k][0] + (n > 1 ? n : "") : ""))
    .join("");
  panel.insertAdjacentHTML(
    "beforeend",
    "<div>Vale · LV " +
      b.level +
      "<br>HP " +
      Math.ceil(h.hp) +
      "/" +
      h.max +
      '<progress value="' +
      h.hp +
      '" max="' +
      h.max +
      '"></progress>XP ' +
      b.xp +
      "/" +
      b.needed +
      '<span class="mods">' +
      badges +
      "</span></div>",
  );
}
function chevron(direction, fn) {
  const b = button("controls", direction > 0 ? "›" : "‹", fn);
  b.className = "chevron";
  b.setAttribute("aria-label", direction > 0 ? "Next" : "Previous");
}
function commands(u, menu = "main", offset = 0) {
  context = u;
  preview.hovered = preview.type = null;
  showingSite = !!u?.site;
  $("description").hidden = true;
  placing = rally = null;
  page = offset;
  $("controls").replaceChildren();
  $("actions").replaceChildren();
  if (g.clash) return clashCommands(u, offset);
  const control = (label, fn) => button("controls", label, fn);
  if (u?.site) {
    $("actions").textContent = "Construction in progress";
    return;
  }
  if (!u || u.speed) {
    $("actions").textContent =
      u?.type === "Welder"
        ? "Order to a damaged structure · Auto-repair nearby"
        : u?.type === "Harvester"
          ? "Order to blue ore or violet plasma"
          : u
            ? "Combat patrol · Auto-attack on"
            : "Select a building for orders";
    control("HQ", () => {
      selected = [g.sides[0].home];
      center(selected[0]);
      hud();
    });
    return;
  }
  const type = u.type;
  let options = [];
  if (menu !== "main")
    control("‹ Back", () => {
      commands(u);
      hud();
    });
  if (menu === "build") options = names.slice(0, 7);
  else if (menu === "support") {
    const repair = button("actions", "Repair HQ +300", () => {
      if (u.hp < u.max && g.sides[0].ore >= 40) {
        g.sides[0].ore -= 40;
        u.hp = Math.min(u.max, u.hp + 300);
        hud();
      }
    });
    repair.dataset.repair = "true";
    cost(repair, 40, 0);
    button("actions", "Select defenders", () => {
      selected = g
        .own(0)
        .filter((v) => v.speed && v.damage && dist(v, u) < 220);
      center(u);
      hud();
    });
  } else {
    if (type === "HQ") {
      control("Build", () => {
        commands(u, "build");
        hud();
      });
      control("Support", () => {
        commands(u, "support");
        hud();
      });
    }
    if (["HQ", "Barracks", "Factory"].includes(type)) {
      const flagButton = control("⚑", () => {
        preview.type = null;
        rally = rally ? null : u;
        hud();
      });
      flagButton.id = "flag";
      flagButton.setAttribute("aria-label", "Flag");
      flagButton.title = "Set rally point";
      options = unitTypes.filter((t) => specs[t][3] === type);
    } else if (type === "Tech Lab") options = research;
    else $("actions").textContent = descriptions[names.indexOf(type)];
  }
  const limit = type === "Factory" || type === "Tech Lab" ? 4 : 3;
  if (options.length > limit) {
    const pages = Math.ceil(options.length / limit);
    chevron(-1, () => {
      commands(u, menu, (page + pages - 1) % pages);
      hud();
    });
    chevron(1, () => {
      commands(u, menu, (page + 1) % pages);
      hud();
    });
  }
  for (const t of options.slice(page * limit, (page + 1) * limit)) {
    const [ore, gas, , , speed] = specs[t];
    const el = button("actions", "", (e) => {
      if (preview.type !== t) placing = rally = null;
      preview.select(
        t,
        () => {
          const reason = g.check(t, 0, null, u);
          if (reason) return toast(reason);
          if (menu === "build") {
            placing = placing === t ? null : t;
            preview.type = null;
          } else {
            const error = g.buy(t, 0, null, u);
            if (!speed || (!error && g.check(t, 0, null, u)))
              preview.type = null;
            toast(error || t + (speed ? " queued" : " researched"));
          }
        },
        device(e),
      );
      hud();
    });
    hover(el, t, u);
    el.dataset.type = t;
    if (!sprites[t] && !specs[t][2]) {
      const badge = document.createElement("i");
      badge.className = "techIcon";
      badge.textContent = t.startsWith("Armor") ? "⬟" : "✦";
      el.append(badge);
    } else icon(el, t);
    el.insertAdjacentHTML("beforeend", "<b>" + t + "</b>");
    cost(el, ore, gas, speed);
  }
}
function cost(el, ore, gas, speed) {
  el.insertAdjacentHTML(
    "beforeend",
    '<div class="price"><span>◆' +
      ore +
      "</span> <span>⬢" +
      gas +
      "</span>" +
      (speed ? " <span>▣1</span>" : "") +
      "</div><em></em>",
  );
}
function updateCommands() {
  const u = selected[0];
  if (context !== u || showingSite !== !!u?.site) commands(u);
  if (g.clash) {
    for (const el of $("actions").querySelectorAll("[data-call]")) {
      el.disabled = !g.clash.available(el.dataset.call);
      el.lastChild.classList.toggle(
        "short",
        g.sides[0].ore < specs[el.dataset.call][0],
      );
    }
    return;
  }
  describe(u);
  const b = g.sides[0],
    [used, cap] = g.supply(0);
  for (const el of $("actions").querySelectorAll("button")) {
    const t = el.dataset.type;
    if (!t && !el.dataset.repair) continue;
    const [ore, gas] = t ? specs[t] : [40, 0];
    const error = t
      ? g.check(t, 0, null, u)
      : u.hp >= u.max
        ? "Full HP"
        : b.ore < 40
          ? "Need ore"
          : null;
    if (t) el.setAttribute("aria-disabled", String(!!error));
    else el.disabled = !!error;
    el.classList.toggle(
      "active",
      !!t && !error && (placing === t || preview.type === t),
    );
    el.querySelectorAll("span").forEach((span, i) =>
      span.classList.toggle(
        "short",
        [b.ore < ore, b.plasma < gas, used >= cap][i],
      ),
    );
    el.querySelector("em").textContent =
      error && !error.startsWith("Need")
        ? error.replace("Requires ", "Needs ")
        : "";
    el.title = error || descriptions[names.indexOf(t)] || "Restore hull";
  }
}
function describe(u) {
  const panel = $("description"),
    t = preview.shown;
  panel.hidden = !t;
  if (!t) return;
  const [ore, gas, hp, , speed, range, damage] = specs[t];
  const reason = g.check(t, 0, null, u);
  panel.innerHTML =
    "<b>" +
    t +
    " · " +
    descriptions[names.indexOf(t)] +
    "</b>" +
    "<div>◆ " +
    ore +
    " ORE · ⬢ " +
    gas +
    " PLASMA" +
    (speed ? " · 1 SUPPLY" : "") +
    "</div>" +
    (hp
      ? "HP " +
        hp +
        (speed
          ? " · DMG " +
            (damage || 0) +
            " · RNG " +
            (range || 0) +
            " · SPD " +
            speed
          : "")
      : "") +
    "<div>" +
    (reason ||
      (preview.hovered ? "Click to " : "Tap again to ") +
        (!hp ? "research" : speed ? "train" : "place")) +
    "</div>";
}
function flag(p) {
  if (!g.setRally(rally, p)) return toast("Choose open ground");
  rally = null;
  toast("Rally point set");
  hud();
}
function objective() {
  if (g.clash) {
    const [b, e] = g.sides;
    if (e.channel > 0)
      return (
        "Defend your Pylon · " +
        Math.floor((e.channel * 100) / channelSeconds) +
        "%"
      );
    if (b.channel > 0)
      return (
        "Hold enemy Pylon · " +
        Math.floor((b.channel * 100) / channelSeconds) +
        "%"
      );
    const dig = g.clash.sites.find(
      (s) => s.owner === null && s.progress[0] > 0,
    );
    if (dig) return "Digging · " + Math.floor(dig.progress[0] * 20) + "%";
    const job = b.home.queue[0];
    if (job)
      return (
        "Fabricating " +
        job.type +
        " · " +
        Math.floor(fraction(job) * 100) +
        "% · " +
        b.home.queue.length +
        "/" +
        fabricationCap
      );
    return (
      "Hold red Pylon 7s · Escort in " + Math.ceil(Math.max(0, b.next)) + "s"
    );
  }

  if (rally) return "Tap ground or minimap to rally · Flag cancels";
  if (placing) return "Place " + placing + " inside radius · Back cancels";
  const own = g.active(0),
    has = (t) => own.some((u) => u.type === t);
  if (mission) {
    if (!g.sides[0].mined)
      return "01 / HQ → Build a Refinery · truck mines blue ore";
    if (!has("Refinery"))
      return "02 / Build a Refinery beside the crystals to boost income";
    if (!has("Barracks")) return "03 / Build a Barracks for infantry";
    if (own.filter((u) => u.damage && u.speed).length < 6)
      return "04 / Train six soldiers · Supply Depots add 8 capacity";
    if (!has("Factory"))
      return "05 / HQ → train a truck for violet plasma and build a Factory";
    if (!has("Tech Lab")) return "06 / Build a Tech Lab, select it to research";
    if (!g.sides[0].tech.length)
      return "07 / Research Damage or Armor at the Tech Lab";
    return "08 / Select your army · jump east on map · attack red HQ";
  }
  return g.endless
    ? "Hold HQ · Wave " +
        g.wave +
        " · Next " +
        clock(Math.max(0, (g.next - g.time) / g.rate))
    : "Destroy enemy HQ  →  " + (g.wave ? "Wave " + g.wave : "");
}
function statusText(id, value) {
  const el = $(id);
  if (el.textContent !== value) el.textContent = value;
}
function resource(id, value, label) {
  const el = $(id),
    log = changes[id],
    item = log.sample(value, performance.now());
  const text = label + Math.floor(value);
  if (!el.firstChild) el.append(document.createTextNode(text));
  else if (el.firstChild.data !== text) el.firstChild.data = text;
  if (!item) return;
  if (!item.node) {
    const node = document.createElement("i");
    node.className = "delta";
    item.node = node;
    node.onanimationend = () => node.remove();
    el.append(node);
  }
  const amount = Number(item.amount.toFixed(2));
  item.node.textContent = amount
    ? (amount > 0 ? "+" : "−") + Math.abs(amount)
    : "";
  item.node.classList.toggle("spent", amount < 0);
}
function hud() {
  setupGroups();
  if (g.clash) selected = selected.filter((u) => u.hp > 0);
  if (g.clash && !selected.length) selected = [g.sides[0].home];
  let b = g.sides[0];
  resource("ore", b.ore, g.clash ? "◆ BANK " : "◆ ORE ");
  resource("gas", b.plasma, "⬢ PLASMA ");
  statusText(
    "cap",
    "SUP " +
      (g.clash
        ? g.clash.population(0) + "/" + escortCap
        : g.supply(0).join("/")),
  );
  statusText("clock", clock(g.time / g.rate));
  $("hint").textContent = objective();
  selected = selected.filter((u) => u.hp > 0);
  updateCommands();
  let u = selected[0],
    panel = $("selection");
  panel.replaceChildren();
  if (g.clash) return heroCard(panel, b);
  if (!u) {
    panel.textContent = "No selection";
    return;
  }
  if (u.site || u.queue.length) {
    const job = u.site || u.queue[0];
    panel.innerHTML =
      '<div class="work"><b>' +
      u.type +
      " · " +
      (u.site ? "Building" : u.queue.length + "/5") +
      '</b><div class="jobs"></div><progress max="1" value="' +
      fraction(job) +
      '"></progress></div>';
    const row = panel.querySelector(".jobs");
    for (const item of u.site ? [{ t: u.type }] : u.queue) {
      icon(row, item.t);
      row.lastChild.title = item.t;
    }
    row.insertAdjacentHTML(
      "beforeend",
      "<span>" + Math.floor(fraction(job) * 100) + "%</span>",
    );
    return;
  }
  icon(panel, u.type === "Trooper" ? "Pilot" : u.type);
  let hp = Math.ceil(selected.reduce((a, v) => a + v.hp, 0)),
    max = selected.reduce((a, v) => a + v.max, 0);
  let info =
    u.type === "Welder"
      ? "Repair crew"
      : u.field
        ? "Mining " + u.field.type
        : descriptions[names.indexOf(u.type)];
  panel.insertAdjacentHTML(
    "beforeend",
    "<div>" +
      (selected.length > 1 ? selected.length + " selected" : u.type) +
      "<small>" +
      info +
      "</small>HP " +
      hp +
      "/" +
      max +
      '<progress value="' +
      hp +
      '" max="' +
      max +
      '"></progress></div>',
  );
}
function radar() {
  mini.fillStyle = "#050707";
  mini.fillRect(0, 0, 240, 170);
  mini.save();
  mini.scale(240 / g.w, 170 / g.h);
  mini.drawImage(g.land, 0, 0);
  for (let u of [...g.fields, ...g.units]) {
    mini.fillStyle =
      u.type === "Ore"
        ? "#6188ff"
        : u.type === "Plasma"
          ? "#ce75ff"
          : u.side === 2
            ? "#ffad43"
            : u.side
              ? "#ff4545"
              : "#95eb52";
    let r = u.speed ? 8 : 16;
    mini.fillRect(u.x - r, u.y - r, r * 2, r * 2);
  }
  for (const u of g.units)
    if (!u.side && u.rally && selected.includes(u)) {
      mini.fillStyle = "#ffef82";
      mini.fillRect(u.rally.x - 12, u.rally.y - 12, 24, 24);
    }
  if (g.clash) {
    for (const site of g.clash.sites)
      if (site.owner === null && site.scouted) {
        mini.fillStyle = "#ffda52";
        mini.fillRect(site.x - 26, site.y - 26, 52, 52);
      }
    g.sides.forEach(({ home, anchor }, i) => {
      mini.strokeStyle = i ? "#ff5548" : "#88ffdb";
      mini.lineWidth = 8;
      mini.strokeRect(anchor.x - 45, anchor.y - 45, 90, 90);
      mini.beginPath();
      mini.arc(home.x, home.y, 36, 0, 7);
      mini.stroke();
    });
  }
  mini.strokeStyle = "#eee";
  mini.lineWidth = 5;
  mini.strokeRect(cam.x, cam.y, field.width, field.height);
  mini.restore();
}
map.onpointerdown = (e) => {
  if (rally)
    return flag({
      x: (e.offsetX / map.clientWidth) * g.w,
      y: (e.offsetY / map.clientHeight) * g.h,
    });
  map.setPointerCapture(e.pointerId);
  center({
    x: (e.offsetX / map.clientWidth) * g.w,
    y: (e.offsetY / map.clientHeight) * g.h,
  });
};
map.onpointermove = (e) => {
  if (map.hasPointerCapture(e.pointerId)) map.onpointerdown(e);
};
function visible(u) {
  return (
    u.x >= cam.x &&
    u.x <= cam.x + field.width &&
    u.y >= cam.y &&
    u.y <= cam.y + field.height
  );
}
function army() {
  placing = null;
  selected = g.own(0).filter((u) => u.speed && u.damage && u.type !== "Hero");
  toast(selected.length + " combat units");
}
$("pause").onclick = pause;
function setupGroups() {
  const list = g.groups(),
    bar = $("groupBar");
  bar.hidden = !list.length || $("battle").inert;
  const key = list.map((v) => v.type || "ALL").join(",");
  bar.classList.toggle("full", list.length > 6);
  if (key === bar.dataset.key) {
    list.forEach(({ n }, i) => (bar.children[i].firstChild.textContent = n));
    return;
  }
  bar.dataset.key = key;
  bar.replaceChildren();
  for (const { type, n } of list) {
    const el = button("groupBar", "", () => {
      if (type) selected = g.own(0).filter((u) => u.type === type);
      else army();
      hud();
    });
    el.append(document.createElement("span"));
    el.firstChild.textContent = n;
    el.setAttribute("aria-label", type || "All combat units");
    if (type) {
      el.dataset.type = type;
      icon(el, type);
    } else el.append("ALL");
  }
}
function order(p, target) {
  let field = g.fields.find((f) => dist(f, p) < 34);
  let troops = selected.filter((u) => u.speed);
  if (!troops.length) return toast("Select mobile units first");
  troops.forEach((u, j) => {
    u.repair = u.move = u.target = u.field = null;
    if (
      u.type === "Welder" &&
      target &&
      !target.side &&
      !target.speed &&
      target.hp < target.max
    )
      u.repair = target;
    else if (field && u.type === "Harvester") u.field = field;
    else if (target?.side && u.damage) u.target = target;
    else {
      const a = j * 2.4,
        r = troops.length === 1 ? 0 : 13 * Math.sqrt(j);
      u.move = { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r };
    }
  });
  toast(
    troops.some((u) => u.repair)
      ? "Repair " + target.type
      : field && troops.some((u) => u.type === "Harvester")
        ? "Harvest " + field.type
        : target?.side
          ? "Attack " + target.type
          : "Moving",
  );
}
function point(e) {
  return {
    x: cam.x + (e.offsetX * field.width) / field.clientWidth,
    y: cam.y + (e.offsetY * field.height) / field.clientHeight,
  };
}
field.oncontextmenu = (e) => e.preventDefault();
function panBy(dx, dy) {
  cam.x += (dx * field.width) / field.clientWidth;
  cam.y += (dy * field.height) / field.clientHeight;
  clamp();
}
field.addEventListener(
  "wheel",
  (e) => {
    if (!running) return;
    e.preventDefault();
    const scale =
      e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? field.clientHeight : 1;
    panBy(e.deltaX * scale, e.deltaY * scale);
  },
  { passive: false },
);
field.onpointerdown = (e) => {
  field.setPointerCapture(e.pointerId);
  if (pan.down(e.pointerId, e.clientX, e.clientY)) {
    drag = null;
    return;
  }
  pointer = point(e);
  drag = {
    ...pointer,
    button: e.button,
    box: !squad && !g.clash && e.button === 0,
  };
};
field.onpointermove = (e) => {
  const delta = pan.move(e.pointerId, e.clientX, e.clientY);
  if (delta) panBy(delta.x, delta.y);
  pointer = point(e);
};
field.onpointercancel = (e) => {
  pan.up(e.pointerId);
  drag = null;
};
field.onpointerup = (e) => {
  if (!pan.up(e.pointerId) || !drag) return;
  const d = drag,
    p = point(e);
  drag = null;
  if (g.clash) {
    const b = g.sides[0],
      enemy = g.units
        .filter((v) => v.side !== 0)
        .filter(
          (v) =>
            dist(v, p) < Math.max(22, v.r * 1.5) ||
            (v.type === "Hero" &&
              Math.abs(v.x - p.x) < 26 &&
              v.y - p.y > 0 &&
              v.y - p.y < 84),
        )
        .sort((a, b) => dist(a, p) - dist(b, p))[0];
    if (dist(b.home, p) < 23 && !enemy) {
      selected = [b.home];
      hud();
      return;
    }
    g.clash.command(selected, p, enemy);
    selected = [b.home];
    hud();
    return;
  }
  if (rally) return flag(p);
  if (placing) {
    if (d.button === 2) {
      placing = null;
      return;
    }
    let err = g.buy(placing, 0, p, context);
    if (err) return toast(err);
    selected = [g.units.at(-1)];
    placing = null;
    return;
  }
  if (d.box && dist(p, d) > 6) {
    selected = g
      .own(0)
      .filter(
        (u) =>
          u.speed &&
          (u.x - p.x) * (u.x - d.x) <= 0 &&
          (u.y - p.y) * (u.y - d.y) <= 0,
      );
    return;
  }
  let hit = g.units
    .filter((u) => dist(u, p) < Math.max(u.r * 1.2, 16))
    .sort((a, b) => dist(a, p) - dist(b, p))[0];
  if (
    d.button === 2 ||
    ((squad || e.pointerType === "touch") &&
      hit &&
      !hit.side &&
      !hit.speed &&
      hit.hp < hit.max &&
      selected.some((u) => u.type === "Welder"))
  )
    return order(p, hit);
  if (hit && !hit.side) {
    selected =
      squad && hit.speed && hit.damage
        ? g.own(0).filter((u) => u.type === hit.type && visible(u))
        : [hit];
    commands(hit);
    hud();
  } else if (squad || e.pointerType === "touch") order(p, hit);
  else selected = [];
};
window.onkeydown = (e) => {
  if (!running) return;
  let k = e.key.toLowerCase();
  if (!g.clash && ["1", "2", "3"].includes(k)) {
    e.preventDefault();
    if (e.ctrlKey) groups[k] = selected.slice();
    else selected = groups[k] || [];
    return;
  }
  keys[k] = true;
  if (k === "escape") {
    if (rally || placing || preview.type) {
      rally = placing = preview.type = null;
      hud();
    } else pause();
  }
  if (k === "h") {
    selected = [g.sides[0].home];
    center(selected[0]);
    hud();
  }
  if (k === "q" && g.groups().some((v) => !v.type)) army();
  if (!g.clash && k === "b") {
    selected = [g.sides[0].home];
    commands(selected[0], "build");
    hud();
  }
};
window.onkeyup = (e) => delete keys[e.key.toLowerCase()];
window.onblur = () => {
  if (running) pause();
};
let refresh = 0,
  alarm = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (!running && !choosing) return;
  let dt = Math.max(0, Math.min(0.12, (now - last) / 1000));
  last = now;
  cam.x += dt * 380 * ((keys.d || 0) - (keys.a || 0));
  cam.y += dt * 380 * ((keys.s || 0) - (keys.w || 0));
  clamp();
  const before = g.sides[0].home.hp,
    wave = g.wave;
  const player = g.sides[0],
    ore = player.ore,
    gas = player.plasma,
    count = g.units.length;
  g.tick(dt);
  if (
    selected[0] !== context ||
    ore !== player.ore ||
    gas !== player.plasma ||
    count !== g.units.length
  )
    hud();
  if (g.wave !== wave) toast("Wave " + g.wave + " inbound");
  if (before > g.sides[0].home.hp && now > alarm) {
    toast(g.clash ? "Hero under attack" : "HQ under attack");
    alarm = now + 6000;
  }
  if (g.result) return finish();
  if (g.clash?.pending.length && !choosing) showChoice();
  draw(ctx, g, cam, selected, placing, pointer, drag?.box ? drag : null);
  if (now > refresh) {
    hud();
    radar();
    refresh = now + 140;
  }
}
await ready;
prepare();
menu();
requestAnimationFrame(loop);
