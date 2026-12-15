// Level definitions and the seeded scene model. Both panels render from
// one item list; the right panel applies a mutation to a few items, and
// each mutation becomes one findable difference with a hit circle.

import { mulberry32, shuffle, pick, range } from "./rng.js";

export const PANEL_W = 600;
export const PANEL_H = 600;

export const LEVELS = [
  { name: "Lantern Lane", seed: 20261215, differences: 5, seconds: 90, scale: 1.0,
    sky: ["#131a45", "#2b2a6b", "#6b3a7d"], awning: ["#c8433c", "#e8e3d5"], glow: "#ffb84d" },
  { name: "Market Row", seed: 771203, differences: 8, seconds: 115, scale: 0.94,
    sky: ["#0d2b3e", "#175263", "#7d4a63"], awning: ["#1f8a70", "#f2e8cf"], glow: "#ffd166" },
  { name: "Festival Night", seed: 445091, differences: 12, seconds: 150, scale: 0.88,
    sky: ["#1d103f", "#43236e", "#8a3a6b"], awning: ["#7b4bb7", "#f6d365"], glow: "#ffcf6e" },
];

const PALETTES = {
  lantern: [["#e8483f", "#2ec4b6"], ["#f4a259", "#4361ee"], ["#ffd166", "#ef476f"],
            ["#ef476f", "#06d6a0"], ["#ff8fa3", "#118ab2"]],
  sign: [["#8a3324", "#1d7874"], ["#274156", "#c8433c"], ["#5b2a86", "#e07a2f"]],
  banner: [["#c8433c", "#1f8a70"], ["#e07a2f", "#4361ee"], ["#7b4bb7", "#e8b93c"]],
  jar: [["#2a9d8f", "#e76f51"], ["#e9c46a", "#4361ee"], ["#bc6c25", "#2ec4b6"]],
  fruit: [["#e8483f", "#7bc950"], ["#f4a259", "#9b5de5"], ["#ffd166", "#ef476f"]],
  crate: [["#a9713f", "#3d7ea6"], ["#8a5a33", "#7b4bb7"]],
  stool: [["#c8433c", "#2a9d8f"], ["#4361ee", "#f4a259"]],
  teapot: [["#3d7ea6", "#e8483f"], ["#7bc950", "#9b5de5"]],
  drum: [["#c8433c", "#274156"], ["#e07a2f", "#1d7874"]],
  umbrella: [["#ef476f", "#06d6a0"], ["#ffd166", "#4361ee"], ["#2ec4b6", "#e8483f"]],
  kite: [["#ffd166", "#4361ee"], ["#ef476f", "#7bc950"]],
  bulb: [["#ffd166", "#ff5d8f"], ["#ffb84d", "#4cc9f0"], ["#ffe8a3", "#06d6a0"]],
  cat: [["#2b2d42", "#e8e3d5"], ["#e07a2f", "#2b2d42"]],
  moon: [["#f6ead2", "#ffd166"]],
};

function slotsFor(levelIndex) {
  const slots = [];
  const row = (kind, y, xs, s) => xs.forEach((x) => slots.push({ kind, x, y, s }));
  row("lantern", 126, [72, 172, 272, 372, 472, 548], 1);
  row("bulb", 216, [52, 128, 204, 280, 356, 432, 508, 566], 0.8);
  row("banner", 292, [84, 196, 308, 420, 524], 1);
  row("sign", 292, [140, 364, 476], 0.9);
  row("jar", 404, [70, 150, 310, 470], 1);
  row("fruit", 408, [228, 388, 540], 1);
  row("teapot", 400, [186, 430], 0.95);
  row("drum", 402, [268, 512], 0.95);
  row("crate", 516, [82, 252, 428], 1);
  row("stool", 522, [166, 342, 512], 0.95);
  row("umbrella", 500, [214, 382], 1);
  row("cat", 530, [118, 468], 0.9);
  row("kite", 66, [128, 330], 0.9);
  slots.push({ kind: "moon", x: 528, y: 64, s: 1 });
  if (levelIndex === 0) {
    // Opening street is calmer: drop some clutter so five finds teach the game.
    return slots.filter((_, i) => i % 5 !== 4);
  }
  return slots;
}

export function buildLevel(levelIndex) {
  const def = LEVELS[levelIndex];
  const rng = mulberry32(def.seed);
  const items = slotsFor(levelIndex).map((slot, i) => {
    const [color, alt] = pick(rng, PALETTES[slot.kind]);
    return {
      id: i, kind: slot.kind,
      x: slot.x + range(rng, -7, 7), y: slot.y + range(rng, -5, 5),
      s: slot.s * def.scale * range(rng, 0.94, 1.06),
      color, alt, pattern: Math.floor(rng() * 3),
      phase: rng() * Math.PI * 2,
    };
  });

  const types = shuffle(rng,
    ["color", "missing", "extra", "moved", "pattern", "color", "missing",
     "pattern", "extra", "moved", "color", "pattern"]);
  const candidates = shuffle(rng, items.filter((it) => it.kind !== "bulb" || levelIndex > 0));
  const differences = [];
  for (const item of candidates) {
    if (differences.length >= def.differences) break;
    const farEnough = differences.every((d) =>
      Math.hypot(d.x - item.x, d.y - item.y) > (levelIndex === 2 ? 78 : 96));
    if (!farEnough) continue;
    const type = types[differences.length % types.length];
    const dx = type === "moved" ? (rng() < 0.5 ? -34 : 34) : 0;
    const dy = type === "moved" ? range(rng, -20, 14) : 0;
    differences.push({
      id: differences.length, itemId: item.id, type,
      x: item.x + dx / 2, y: item.y + dy / 2, dx, dy,
      r: levelIndex === 2 ? 40 : 46, found: false,
    });
  }
  // Extremely defensive: if spacing starved the list, top it up ignoring spacing.
  for (const item of candidates) {
    if (differences.length >= def.differences) break;
    if (differences.some((d) => d.itemId === item.id)) continue;
    differences.push({ id: differences.length, itemId: item.id, type: "color",
      x: item.x, y: item.y, dx: 0, dy: 0, r: 46, found: false });
  }

  const stars = Array.from({ length: 90 }, () => ({
    x: rng() * PANEL_W, y: rng() * 250, r: range(rng, 0.7, 2.1), tw: rng() * 6.28,
  }));
  const windows = Array.from({ length: 46 }, () => ({
    x: range(rng, 8, PANEL_W - 18), y: range(rng, 128, 196),
    lit: rng() < 0.72, warm: rng(),
  }));
  return { def, items, differences, stars, windows };
}

// How one item appears on a panel: null means it is absent there.
export function itemView(level, item, side) {
  const diff = level.differences.find((d) => d.itemId === item.id);
  const view = { ...item };
  if (!diff) return view;
  if (diff.type === "missing" && side === "right") return null;
  if (diff.type === "extra" && side === "left") return null;
  if (side === "right") {
    if (diff.type === "color") view.color = item.alt;
    if (diff.type === "pattern") view.pattern = (item.pattern + 1) % 3;
    if (diff.type === "moved") { view.x += diff.dx; view.y += diff.dy; }
  }
  return view;
}
