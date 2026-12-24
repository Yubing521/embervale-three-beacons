// world-map-data.js — the whole vale as data: regions, roads, landmarks,
// houses, people, treasure and every solid thing. No drawing happens here.

export const WORLD = { w: 5200, h: 3800 };
export const VIEW = { w: 1280, h: 720 };

// Four regions the player crosses in any order. Ellipses blend into each
// other on the ground canvas and give the minimap its colours.
export const REGIONS = [
  { id: 'meadow', name: 'Ember Village Meadows', cx: 1050, cy: 2750, rx: 1500, ry: 1150, ground: '#79a95c', deep: '#67924c', speck: '#8cbc6c' },
  { id: 'forest', name: 'Whisperpine Forest', cx: 1120, cy: 930, rx: 1300, ry: 1020, ground: '#4d7a4a', deep: '#3f683e', speck: '#5d8a55' },
  { id: 'canyon', name: 'Sunbaked Canyon', cx: 4250, cy: 2720, rx: 1520, ry: 1280, ground: '#dfa963', deep: '#cf9450', speck: '#eec07e' },
  { id: 'frost', name: 'Frostmere Snowfields', cx: 4180, cy: 690, rx: 1480, ry: 960, ground: '#e8eef2', deep: '#d3dfe8', speck: '#ffffff' },
];

export function regionAt(x, y) {
  let best = REGIONS[0], bestScore = 1e9;
  for (const r of REGIONS) {
    const dx = (x - r.cx) / r.rx, dy = (y - r.cy) / r.ry;
    const score = dx * dx + dy * dy;
    if (score < bestScore) { bestScore = score; best = r; }
  }
  return best;
}

// The road network: one visible route web tying every region together.
export const ROADS = [
  // village -> canyon temple (the long east road)
  [[900, 2780], [1450, 2560], [2120, 2470], [2880, 2520], [3450, 2560], [3980, 2640], [4240, 2640]],
  // village -> windmill -> river bridge -> mushroom grove
  [[980, 2620], [1210, 2360], [1420, 1960], [1600, 1520], [1420, 1180], [1080, 920], [860, 800]],
  // east junction -> frost pass -> lake shore -> summit shrine
  [[2880, 2520], [3180, 1980], [3520, 1420], [3920, 1240], [4380, 980], [4620, 660], [4740, 470]],
  // village -> harbour dock
  [[940, 2920], [1520, 3120], [2050, 3260], [2400, 3310]],
  // spur up to the canyon beacon mesa
  [[3450, 2560], [3580, 2280], [3660, 2080]],
  // spur to the meadow beacon hill
  [[980, 2620], [700, 2360], [480, 2140]],
];

export const RIVER = [[1490, -40], [1440, 420], [1560, 900], [1630, 1420], [1760, 1980], [2080, 2580], [2380, 3180], [2560, 3560]];
export const LAKE = { cx: 4040, cy: 820, rx: 640, ry: 350 };
export const SEA_BAY = { cx: 2680, cy: 3720, rx: 760, ry: 340 };
export const BRIDGE = { x: 1608, y: 1500, w: 210, h: 92 };

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const qx = ax + t * dx, qy = ay + t * dy;
  return Math.hypot(px - qx, py - qy);
}

export function distToRoads(x, y) {
  let d = 1e9;
  for (const road of ROADS)
    for (let i = 0; i + 1 < road.length; i++)
      d = Math.min(d, distToSegment(x, y, road[i][0], road[i][1], road[i + 1][0], road[i + 1][1]));
  return d;
}

export function distToRiver(x, y) {
  let d = 1e9;
  for (let i = 0; i + 1 < RIVER.length; i++)
    d = Math.min(d, distToSegment(x, y, RIVER[i][0], RIVER[i][1], RIVER[i + 1][0], RIVER[i + 1][1]));
  return d;
}

export function inEllipse(x, y, e, pad = 0) {
  const dx = (x - e.cx) / (e.rx + pad), dy = (y - e.cy) / (e.ry + pad);
  return dx * dx + dy * dy <= 1;
}

export function waterKindAt(x, y) {
  if (inEllipse(x, y, LAKE)) return 'ice';
  if (inEllipse(x, y, SEA_BAY)) return 'sea';
  if (distToRiver(x, y) < 62 && !(Math.abs(x - BRIDGE.x) < BRIDGE.w / 2 && Math.abs(y - BRIDGE.y) < BRIDGE.h / 2)) return 'river';
  return null;
}

// Landmarks: the silhouettes that pull the player across the vale.
export const LANDMARKS = {
  elderHouse: { x: 872, y: 2660, name: 'Elder Mira’s House' },
  marketStall: { x: 1092, y: 2830, name: 'Bram’s Market Stall' },
  windmill: { x: 1286, y: 2206, name: 'The Old Windmill', door: { x: 1286, y: 2306 } },
  temple: { x: 4370, y: 2560, name: 'Temple of the Sun Sigil', door: { x: 4370, y: 2706 } },
  iceCave: { x: 3390, y: 430, name: 'Frostmere Ice Cave', door: { x: 3390, y: 512 } },
  summitShrine: { x: 4790, y: 396, name: 'Summit Shrine' },
  harbour: { x: 2520, y: 3370, name: 'Harbour Dock' },
  waterfall: { x: 1466, y: 210, name: 'Whisper Falls' },
  standingStones: { x: 2060, y: 1640, name: 'The Standing Stones' },
  mushroomGrove: { x: 840, y: 770, name: 'Glowcap Grove' },
};

export const BEACONS = [
  { id: 'meadow', x: 448, y: 2096, name: 'Meadow Beacon' },
  { id: 'canyon', x: 3672, y: 2036, name: 'Canyon Beacon' },
  { id: 'frost', x: 4552, y: 612, name: 'Frost Beacon' },
];

export const HOUSES = [
  { x: 872, y: 2660, w: 168, h: 124, roof: '#b3552f', wall: '#f0dfC0', label: 'Elder' },
  { x: 690, y: 2820, w: 138, h: 108, roof: '#8a5a33', wall: '#eed9b4' },
  { x: 1120, y: 2648, w: 146, h: 112, roof: '#7d8f4a', wall: '#f2e3c2' },
  { x: 760, y: 2506, w: 128, h: 100, roof: '#a06a3a', wall: '#ecd6ae' },
  { x: 1180, y: 2960, w: 140, h: 106, roof: '#93502e', wall: '#f0dfc0' },
  { x: 560, y: 2660, w: 120, h: 96, roof: '#6d7f45', wall: '#e9d3a8' },
];

export const SIGNPOSTS = [
  { x: 1010, y: 2580, text: 'Signpost — North: Windmill & Whisperpine. East: Sunbaked Canyon. South: Harbour.' },
  { x: 2900, y: 2440, text: 'Signpost — East: Canyon Temple. North-east: Frostmere & the Summit. West: Ember Village.' },
  { x: 1660, y: 1410, text: 'Signpost — Whisper Falls north. Glowcap Grove west. Mind the slimes.' },
  { x: 3960, y: 1160, text: 'Signpost — Frostmere Lake: the ice is slick. Summit Shrine north-east. Ice Cave west.' },
  { x: 3560, y: 2470, text: 'Signpost — Canyon Beacon north. Temple east. Scorpions about — keep your sword up.' },
];

// Named villagers. Dialogue lives in npc-and-dialogue.js.
export const NPC_DEFS = [
  { id: 'mira', name: 'Elder Mira', x: 952, y: 2772, homeX: 952, homeY: 2772, cloak: '#7a4a8c', hair: '#e8e2d4', hat: 'bun', wander: 46 },
  { id: 'bram', name: 'Bram the Trader', x: 982, y: 2896, homeX: 982, homeY: 2896, cloak: '#2e6f6a', hair: '#4a3220', hat: 'cap', wander: 20 },
  { id: 'sana', name: 'Sana the Shepherd', x: 742, y: 2946, homeX: 742, homeY: 2946, cloak: '#b3552f', hair: '#2c1c10', hat: 'scarf', wander: 90 },
  { id: 'wren', name: 'Wren', x: 1018, y: 2662, homeX: 1018, homeY: 2662, cloak: '#d9a441', hair: '#6b4423', hat: 'none', wander: 130, small: true },
  { id: 'tam', name: 'Old Tam', x: 2462, y: 3332, homeX: 2462, homeY: 3332, cloak: '#3d5a80', hair: '#cfcfcf', hat: 'cap', wander: 40 },
  { id: 'asha', name: 'Hermit Asha', x: 4176, y: 2722, homeX: 4176, homeY: 2722, cloak: '#c98a2d', hair: '#1e140c', hat: 'hood', wander: 36 },
  { id: 'pip', name: 'Pip', x: 712, y: 512, homeX: 712, homeY: 512, cloak: '#4a7a3d', hair: '#8a5a2b', hat: 'none', wander: 26, small: true },
];

export const CHEST_DEFS = [
  { id: 'village-chest', x: 872, y: 2566, shards: 15, where: 'world' },
  { id: 'waterfall-chest', x: 1466, y: 268, shards: 30, where: 'world', discovery: 'A cave behind Whisper Falls!' },
  { id: 'buried-chest', x: 612, y: 3168, shards: 35, where: 'world', discovery: 'A buried chest under odd blue flowers!' },
  { id: 'bridge-grotto', x: 1608, y: 1612, shards: 25, where: 'world', discovery: 'A secret grotto under the bridge!' },
  { id: 'summit-chest', x: 4920, y: 470, shards: 50, where: 'world' },
  { id: 'cave-chest', x: 760, y: 190, shards: 40, where: 'iceCave' },
  { id: 'temple-chest', x: 180, y: 190, shards: 30, where: 'temple' },
  { id: 'windmill-chest', x: 190, y: 200, shards: 20, where: 'windmill' },
];

export const GLOWCAP_SPOTS = [
  [780, 720], [880, 800], [820, 860], [920, 700], [740, 820], [960, 840], [700, 700],
];

export const SHEEP_SPOTS = [[596, 2910], [1490, 2960], [1140, 3210]];
export const CHICKEN_SPOTS = [[820, 2860], [980, 2960], [700, 2760], [1060, 2740], [900, 3040]];

export const FOE_SPAWNS = [
  // forest slimes
  ['slime', 980, 1080], ['slime', 620, 940], ['slime', 1240, 640], ['slime', 420, 620], ['slime', 1820, 1120], ['slime', 900, 1420],
  // canyon scorpions
  ['scorpion', 3780, 2820], ['scorpion', 4080, 3000], ['scorpion', 4560, 2920], ['scorpion', 3920, 2260], ['scorpion', 4720, 2380], ['scorpion', 3420, 2900],
  // frost wisps
  ['wisp', 3820, 560], ['wisp', 4300, 1080], ['wisp', 3560, 900], ['wisp', 4620, 860], ['wisp', 4080, 330],
];

// Deterministic scatter so the vale is the same every visit (and every shot).
export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clearOfLandmarks(x, y, pad) {
  const pts = [
    ...HOUSES.map(h => [h.x, h.y, 150]),
    [LANDMARKS.windmill.x, LANDMARKS.windmill.y, 170],
    [LANDMARKS.temple.x, LANDMARKS.temple.y, 260],
    [LANDMARKS.summitShrine.x, LANDMARKS.summitShrine.y, 200],
    [LANDMARKS.harbour.x, LANDMARKS.harbour.y, 220],
    [LANDMARKS.iceCave.x, LANDMARKS.iceCave.y, 170],
    ...BEACONS.map(b => [b.x, b.y, 130]),
    [920, 2800, 260], // village plaza
  ];
  for (const [px, py, r] of pts) if (Math.hypot(x - px, y - py) < r + pad) return false;
  return true;
}

// Trees, cacti, rocks, flowers: generated once, drawn only near the camera.
export function generateDecor() {
  const rng = makeRng(20261224);
  const trees = [], rocks = [], flowers = [], tufts = [], shards = [];
  let guard = 0;
  while (trees.length < 760 && guard++ < 9000) {
    const x = 60 + rng() * (WORLD.w - 120), y = 60 + rng() * (WORLD.h - 120);
    const region = regionAt(x, y).id;
    const density = region === 'forest' ? 0.96 : region === 'meadow' ? 0.34 : region === 'frost' ? 0.4 : 0.3;
    if (rng() > density) continue;
    if (distToRoads(x, y) < 74 || waterKindAt(x, y) || distToRiver(x, y) < 96) continue;
    if (!clearOfLandmarks(x, y, 0)) continue;
    const kind = region === 'canyon' ? 'cactus' : region === 'meadow' && rng() < 0.55 ? 'round' : 'pine';
    trees.push({ x, y, kind, s: 0.8 + rng() * 0.55, tone: rng(), snow: region === 'frost' });
  }
  guard = 0;
  while (rocks.length < 260 && guard++ < 4000) {
    const x = 50 + rng() * (WORLD.w - 100), y = 50 + rng() * (WORLD.h - 100);
    if (distToRoads(x, y) < 56 || waterKindAt(x, y) || !clearOfLandmarks(x, y, -40)) continue;
    rocks.push({ x, y, s: 0.6 + rng() * 1.5, tone: rng(), mesa: regionAt(x, y).id === 'canyon' && rng() < 0.3 });
  }
  guard = 0;
  while (flowers.length < 420 && guard++ < 5000) {
    const x = 40 + rng() * (WORLD.w - 80), y = 40 + rng() * (WORLD.h - 80);
    const region = regionAt(x, y).id;
    if (region === 'frost' || waterKindAt(x, y)) continue;
    flowers.push({ x, y, c: ['#e86a8a', '#f2c14e', '#ffffff', '#9a7fd4', '#e8834a'][Math.floor(rng() * 5)] });
  }
  guard = 0;
  while (tufts.length < 700 && guard++ < 7000) {
    const x = 40 + rng() * (WORLD.w - 80), y = 40 + rng() * (WORLD.h - 80);
    if (waterKindAt(x, y) || distToRoads(x, y) < 40) continue;
    tufts.push({ x, y, tone: rng(), region: regionAt(x, y).id });
  }
  // Sun Shards glint along roads and out in the wilds: route choice pays.
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.length; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const steps = Math.floor(Math.hypot(bx - ax, by - ay) / 330);
      for (let k = 1; k <= steps; k++) {
        const t = k / (steps + 1);
        shards.push({ x: ax + (bx - ax) * t + (rng() - 0.5) * 130, y: ay + (by - ay) * t + (rng() - 0.5) * 130 });
      }
    }
  }
  guard = 0;
  while (shards.length < 130 && guard++ < 3000) {
    const x = 80 + rng() * (WORLD.w - 160), y = 80 + rng() * (WORLD.h - 160);
    if (waterKindAt(x, y) === 'sea') continue;
    shards.push({ x, y });
  }
  return { trees, rocks, flowers, tufts, shards };
}

// Everything the player cannot walk through, as circles and rectangles.
export function buildSolids(decor) {
  const circles = [], rects = [];
  for (const h of HOUSES) rects.push({ x: h.x - h.w / 2, y: h.y - h.h / 2, w: h.w, h: h.h });
  circles.push({ x: LANDMARKS.windmill.x, y: LANDMARKS.windmill.y + 26, r: 62 });
  rects.push({ x: LANDMARKS.temple.x - 150, y: LANDMARKS.temple.y - 130, w: 300, h: 240 });
  circles.push({ x: LANDMARKS.iceCave.x, y: LANDMARKS.iceCave.y - 30, r: 86 });
  circles.push({ x: LANDMARKS.marketStall.x, y: LANDMARKS.marketStall.y, r: 58 });
  for (const b of BEACONS) circles.push({ x: b.x, y: b.y, r: 34 });
  circles.push({ x: LANDMARKS.summitShrine.x, y: LANDMARKS.summitShrine.y, r: 44 });
  for (const t of decor.trees) if (t.kind !== 'cactus') circles.push({ x: t.x, y: t.y + 6, r: 13 * t.s });
  for (const r of decor.rocks) if (r.mesa) circles.push({ x: r.x, y: r.y, r: 44 * r.s });
  return { circles, rects };
}

export function collideSolids(solids, x, y, r) {
  for (const c of solids.circles) {
    const dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy), min = r + c.r;
    if (d > 0.01 && d < min) { x = c.x + (dx / d) * min; y = c.y + (dy / d) * min; }
  }
  for (const b of solids.rects) {
    const nx = Math.max(b.x, Math.min(b.x + b.w, x));
    const ny = Math.max(b.y, Math.min(b.y + b.h, y));
    const dx = x - nx, dy = y - ny, d = Math.hypot(dx, dy);
    if (d < r) {
      if (d > 0.01) { x = nx + (dx / d) * r; y = ny + (dy / d) * r; }
      else y = b.y + b.h + r;
    }
  }
  return { x, y };
}
