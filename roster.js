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
export const unitTypes = names.filter((t) => specs[t][4]);
