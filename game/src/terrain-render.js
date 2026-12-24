// terrain-render.js — the vale itself: a pre-rendered ground of four
// biomes with roads and rivers, a parallax horizon of landmark silhouettes,
// and every building, tree and monument drawn with relief and shadow.

import {
  WORLD, REGIONS, ROADS, RIVER, LAKE, SEA_BAY, BRIDGE, HOUSES, LANDMARKS,
  BEACONS, makeRng, regionAt,
} from './world-map-data.js';
import { drawShadow } from './character-art.js';

const GROUND_SCALE = 0.5;
let groundCanvas = null;

function strokePath(ctx, pts, width, style, scale = 1) {
  ctx.strokeStyle = style;
  ctx.lineWidth = width * scale;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0] * scale, pts[0][1] * scale);
  for (let i = 1; i + 1 < pts.length; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2 * scale;
    const my = (pts[i][1] + pts[i + 1][1]) / 2 * scale;
    ctx.quadraticCurveTo(pts[i][0] * scale, pts[i][1] * scale, mx, my);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last[0] * scale, last[1] * scale);
  ctx.stroke();
}

// The whole ground painted once at half scale: biome washes, canyon strata,
// the river, the frozen lake, fields, and the road web over everything.
export function buildGroundCanvas() {
  if (groundCanvas) return groundCanvas;
  const c = document.createElement('canvas');
  c.width = WORLD.w * GROUND_SCALE;
  c.height = WORLD.h * GROUND_SCALE;
  const g = c.getContext('2d');
  const s = GROUND_SCALE;
  const rng = makeRng(77123);
  g.fillStyle = '#79a95c';
  g.fillRect(0, 0, c.width, c.height);
  // biome washes with soft rims
  for (const r of REGIONS) {
    for (let ring = 5; ring >= 0; ring--) {
      g.globalAlpha = ring === 0 ? 1 : 0.16;
      g.fillStyle = ring % 2 ? r.deep : r.ground;
      g.beginPath();
      g.ellipse(r.cx * s, r.cy * s, (r.rx + ring * 46) * s, (r.ry + ring * 46) * s, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  // canyon strata bands
  g.save();
  g.beginPath();
  g.ellipse(REGIONS[2].cx * s, REGIONS[2].cy * s, REGIONS[2].rx * s, REGIONS[2].ry * s, 0, 0, Math.PI * 2);
  g.clip();
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = i % 2 ? 'rgba(184,110,52,0.35)' : 'rgba(246,205,140,0.4)';
    g.lineWidth = (10 + rng() * 22) * s;
    g.beginPath();
    const y0 = (1500 + i * 92 + rng() * 30) * s;
    g.moveTo(2700 * s, y0);
    g.bezierCurveTo(3600 * s, y0 - 90 * s, 4500 * s, y0 + 90 * s, 5300 * s, y0 - 40 * s);
    g.stroke();
  }
  g.restore();
  // village fields and plaza
  const fieldCols = ['#c9a94e', '#8fbc62', '#b7c25e', '#d9b85c'];
  const fields = [[420, 3000, 340, 210], [1360, 3020, 360, 220], [380, 2380, 300, 190], [1500, 2320, 330, 200]];
  fields.forEach(([fx, fy, fw, fh], i) => {
    g.fillStyle = fieldCols[i % fieldCols.length];
    g.globalAlpha = 0.75;
    g.fillRect(fx * s, fy * s, fw * s, fh * s);
    g.globalAlpha = 0.35;
    g.strokeStyle = '#7a6428';
    g.lineWidth = 2;
    for (let lx = fx + 26; lx < fx + fw; lx += 26) {
      g.beginPath(); g.moveTo(lx * s, fy * s); g.lineTo(lx * s, (fy + fh) * s); g.stroke();
    }
    g.globalAlpha = 1;
  });
  g.fillStyle = '#cbb083';
  g.beginPath(); g.ellipse(940 * s, 2800 * s, 330 * s, 250 * s, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#bfa272';
  g.beginPath(); g.ellipse(940 * s, 2800 * s, 250 * s, 185 * s, 0, 0, Math.PI * 2); g.fill();
  // harbour sand and sea bay
  g.fillStyle = '#e6cf9a';
  g.beginPath(); g.ellipse(SEA_BAY.cx * s, (SEA_BAY.cy - 60) * s, (SEA_BAY.rx + 90) * s, (SEA_BAY.ry + 60) * s, 0, 0, Math.PI * 2); g.fill();
  const seaGrad = g.createLinearGradient(0, 3200 * s, 0, WORLD.h * s);
  seaGrad.addColorStop(0, '#4d94b8');
  seaGrad.addColorStop(1, '#2e6d96');
  g.fillStyle = seaGrad;
  g.beginPath(); g.ellipse(SEA_BAY.cx * s, SEA_BAY.cy * s, SEA_BAY.rx * s, SEA_BAY.ry * s, 0, 0, Math.PI * 2); g.fill();
  // frozen lake with cracks
  const iceGrad = g.createRadialGradient(LAKE.cx * s, LAKE.cy * s, 40, LAKE.cx * s, LAKE.cy * s, LAKE.rx * s);
  iceGrad.addColorStop(0, '#cfe9f4');
  iceGrad.addColorStop(0.75, '#a9d2e8');
  iceGrad.addColorStop(1, '#8fbcd8');
  g.fillStyle = iceGrad;
  g.beginPath(); g.ellipse(LAKE.cx * s, LAKE.cy * s, LAKE.rx * s, LAKE.ry * s, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 22; i++) {
    const x = (LAKE.cx + (rng() - 0.5) * LAKE.rx * 1.6) * s;
    const y = (LAKE.cy + (rng() - 0.5) * LAKE.ry * 1.6) * s;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rng() - 0.5) * 130 * s, y + (rng() - 0.5) * 60 * s);
    g.lineTo(x + (rng() - 0.5) * 200 * s, y + (rng() - 0.5) * 90 * s);
    g.stroke();
  }
  // the river, bank to bank
  strokePath(g, RIVER, 168, '#c9b384', s);
  strokePath(g, RIVER, 132, '#4d94b8', s);
  strokePath(g, RIVER, 96, '#63a9c9', s);
  // ground speckle for texture
  for (let i = 0; i < 5200; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h;
    const region = regionAt(x, y);
    g.fillStyle = rng() < 0.5 ? region.speck : region.deep;
    g.globalAlpha = 0.28 + rng() * 0.3;
    g.beginPath();
    g.ellipse(x * s, y * s, (5 + rng() * 15) * s, (3 + rng() * 8) * s, rng() * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  // roads: dark rim, pale dirt, worn centre line
  for (const road of ROADS) strokePath(g, road, 76, '#a8895c', s);
  for (const road of ROADS) strokePath(g, road, 62, '#cdb183', s);
  for (const road of ROADS) strokePath(g, road, 30, '#dcc294', s);
  // stepping stones across the shallows near the grotto
  g.fillStyle = '#9aa0a2';
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.ellipse((1560 + i * 34) * s, (1660 + (i % 2) * 16) * s, 17 * s, 11 * s, 0, 0, Math.PI * 2);
    g.fill();
  }
  groundCanvas = c;
  return c;
}

export function groundCanvasForMap() {
  return buildGroundCanvas();
}

// Distant ridge with the vale's landmarks on the horizon, drifting slowly
// against the camera so the world always has a skyline to walk toward.
export function drawHorizon(ctx, cam, time, dayPhase) {
  const sky = ctx.createLinearGradient(0, 0, 0, 66);
  const dusk = dayPhase > 0.62 && dayPhase < 0.8;
  const night = dayPhase >= 0.8 || dayPhase < 0.04;
  sky.addColorStop(0, night ? '#121a30' : dusk ? '#e88a5c' : '#8fc8ee');
  sky.addColorStop(0.62, night ? '#1c2a48' : dusk ? '#f2b183' : '#c4e2f4');
  sky.addColorStop(0.85, night ? 'rgba(28,42,72,0.5)' : dusk ? 'rgba(242,177,131,0.45)' : 'rgba(196,226,244,0.45)');
  sky.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 66);
  if (night) {
    ctx.fillStyle = 'rgba(255,255,240,0.9)';
    const rng = makeRng(4242);
    for (let i = 0; i < 46; i++) {
      const sx = rng() * 1280, sy = rng() * 52;
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(time * 1.4 + i));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f4efdc';
    ctx.beginPath(); ctx.arc(1150 - cam.x * 0.01, 22, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(18,26,48,0.92)';
    ctx.beginPath(); ctx.arc(1143 - cam.x * 0.01, 18, 9.4, 0, Math.PI * 2); ctx.fill();
  } else {
    const sunX = 120 + dayPhase * 1040;
    const sunY = 40 - Math.sin(dayPhase * Math.PI) * 22;
    const glow = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, 42);
    glow.addColorStop(0, dusk ? 'rgba(255,170,90,0.95)' : 'rgba(255,240,180,0.95)');
    glow.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sunX, sunY, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = dusk ? '#ff9a4d' : '#ffe98a';
    ctx.beginPath(); ctx.arc(sunX, sunY, 12.5, 0, Math.PI * 2); ctx.fill();
  }
  // ridge silhouette, two layers of parallax
  for (const [par, baseY, amp, col] of [[0.05, 54, 22, 'rgba(96,128,150,0.55)'], [0.11, 60, 28, 'rgba(70,104,110,0.72)']]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, 64);
    for (let sx = 0; sx <= 1280; sx += 32) {
      const wx = cam.x * par + sx;
      const y = baseY - (Math.sin(wx * 0.006) * 0.5 + Math.sin(wx * 0.017 + 2) * 0.32 + 0.82) * amp * 0.62;
      ctx.lineTo(sx, y);
    }
    ctx.lineTo(1280, 64);
    ctx.closePath();
    ctx.fill();
  }
  // landmark silhouettes riding the ridge: windmill, temple, summit
  const marks = [
    { wx: LANDMARKS.windmill.x, kind: 'windmill' },
    { wx: LANDMARKS.temple.x, kind: 'temple' },
    { wx: LANDMARKS.summitShrine.x, kind: 'summit' },
    { wx: LANDMARKS.standingStones.x, kind: 'stones' },
  ];
  ctx.fillStyle = 'rgba(52,80,88,0.85)';
  for (const m of marks) {
    const sx = 640 + (m.wx - cam.x) * 0.085;
    if (sx < -60 || sx > 1340) continue;
    const base = 56;
    if (m.kind === 'windmill') {
      ctx.beginPath();
      ctx.moveTo(sx - 8, base); ctx.lineTo(sx - 4, base - 34); ctx.lineTo(sx + 4, base - 34); ctx.lineTo(sx + 8, base);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(52,80,88,0.85)';
      ctx.lineWidth = 3.4;
      for (let i = 0; i < 4; i++) {
        const a = time * 0.5 + i * Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(sx, base - 36);
        ctx.lineTo(sx + Math.cos(a) * 19, base - 36 + Math.sin(a) * 19);
        ctx.stroke();
      }
    } else if (m.kind === 'temple') {
      for (let i = 0; i < 3; i++) ctx.fillRect(sx - 26 + i * 8, base - 12 - i * 10, 52 - i * 16, 12);
      ctx.beginPath(); ctx.arc(sx, base - 46, 8, 0, Math.PI * 2); ctx.fill();
    } else if (m.kind === 'summit') {
      ctx.beginPath();
      ctx.moveTo(sx - 34, base); ctx.lineTo(sx, base - 52); ctx.lineTo(sx + 34, base);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.moveTo(sx - 11, base - 36); ctx.lineTo(sx, base - 52); ctx.lineTo(sx + 11, base - 36);
      ctx.lineTo(sx + 4, base - 32); ctx.lineTo(sx - 4, base - 34);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(52,80,88,0.85)';
    } else {
      ctx.fillRect(sx - 14, base - 24, 6, 24);
      ctx.fillRect(sx + 8, base - 20, 6, 20);
      ctx.fillRect(sx - 16, base - 28, 32, 6);
    }
  }
}

function drawTree(ctx, t, time) {
  const sway = Math.sin(time * 1.3 + t.x * 0.01 + t.y * 0.013) * 2.2;
  drawShadow(ctx, t.x + 10 * t.s, t.y + 12 * t.s, 30 * t.s, 11 * t.s);
  if (t.kind === 'cactus') {
    ctx.fillStyle = '#4d8a4a';
    ctx.strokeStyle = '#38663a';
    ctx.lineWidth = 2;
    const w = 15 * t.s, h = 62 * t.s;
    ctx.beginPath();
    ctx.roundRect(t.x - w / 2, t.y - h, w, h, w / 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(t.x + w * 0.7, t.y - h * 0.72, w * 0.62, h * 0.34, w * 0.3); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(t.x - w * 1.32, t.y - h * 0.58, w * 0.62, h * 0.28, w * 0.3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e86a8a';
    ctx.beginPath(); ctx.arc(t.x, t.y - h - 3, 5 * t.s, 0, Math.PI * 2); ctx.fill();
    return;
  }
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(t.x - 4.4 * t.s, t.y - 16 * t.s, 8.8 * t.s, 20 * t.s);
  if (t.kind === 'pine') {
    const greens = t.snow ? ['#3d6b52', '#35604a', '#2c5240'] : ['#35663c', '#2c5834', '#244a2c'];
    for (let layer = 0; layer < 3; layer++) {
      const w = (52 - layer * 12) * t.s;
      const topY = t.y - (34 + layer * 30) * t.s;
      const baseY = t.y - (6 + layer * 26) * t.s;
      ctx.fillStyle = greens[layer];
      ctx.beginPath();
      ctx.moveTo(t.x + sway * (layer + 1) * 0.4, topY);
      ctx.quadraticCurveTo(t.x + w / 2, baseY - 8 * t.s, t.x + w / 2, baseY);
      ctx.quadraticCurveTo(t.x, baseY + 9 * t.s, t.x - w / 2, baseY);
      ctx.quadraticCurveTo(t.x - w / 2, baseY - 8 * t.s, t.x + sway * (layer + 1) * 0.4, topY);
      ctx.fill();
      if (t.snow) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.moveTo(t.x + sway * (layer + 1) * 0.4, topY);
        ctx.quadraticCurveTo(t.x + w * 0.3, topY + 13 * t.s, t.x + w * 0.34, topY + 16 * t.s);
        ctx.quadraticCurveTo(t.x, topY + 10 * t.s, t.x - w * 0.34, topY + 16 * t.s);
        ctx.quadraticCurveTo(t.x - w * 0.3, topY + 13 * t.s, t.x + sway * (layer + 1) * 0.4, topY);
        ctx.fill();
      }
    }
  } else {
    const greens = ['#5d9a4a', '#4d8a3e', '#6cab55'];
    const blobs = [[0, -52, 34], [-26, -36, 26], [26, -36, 26], [-12, -64, 24], [14, -66, 22]];
    blobs.forEach(([bx, by, r], i) => {
      ctx.fillStyle = greens[(i + Math.floor(t.tone * 3)) % 3];
      ctx.beginPath();
      ctx.arc(t.x + bx * t.s + sway, t.y + by * t.s, r * t.s, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,220,0.35)';
    ctx.beginPath(); ctx.arc(t.x - 12 * t.s + sway, t.y - 62 * t.s, 15 * t.s, 0, Math.PI * 2); ctx.fill();
    if (t.tone > 0.72) {
      ctx.fillStyle = '#e85a4a';
      for (const [ax, ay] of [[-18, -44], [10, -56], [24, -34], [-4, -70]]) {
        ctx.beginPath(); ctx.arc(t.x + ax * t.s + sway, t.y + ay * t.s, 4 * t.s, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

function drawRock(ctx, r) {
  drawShadow(ctx, r.x + 8 * r.s, r.y + 8 * r.s, 26 * r.s, 9 * r.s);
  if (r.mesa) {
    const w = 96 * r.s, h = 74 * r.s;
    const g = ctx.createLinearGradient(r.x, r.y - h, r.x, r.y);
    g.addColorStop(0, '#c97e42');
    g.addColorStop(1, '#9a5a2a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(r.x - w / 2, r.y);
    ctx.lineTo(r.x - w * 0.34, r.y - h);
    ctx.lineTo(r.x + w * 0.34, r.y - h);
    ctx.lineTo(r.x + w / 2, r.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e0a05c';
    ctx.beginPath(); ctx.ellipse(r.x, r.y - h, w * 0.34, 9 * r.s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(122,66,28,0.6)';
    ctx.lineWidth = 3;
    for (const fy of [0.35, 0.6]) {
      ctx.beginPath();
      ctx.moveTo(r.x - w * (0.5 - fy * 0.16), r.y - h * fy);
      ctx.lineTo(r.x + w * (0.5 - fy * 0.16), r.y - h * fy);
      ctx.stroke();
    }
    return;
  }
  ctx.fillStyle = r.tone > 0.5 ? '#9aa0a2' : '#868e94';
  ctx.beginPath();
  ctx.moveTo(r.x - 20 * r.s, r.y + 8 * r.s);
  ctx.lineTo(r.x - 12 * r.s, r.y - 14 * r.s);
  ctx.lineTo(r.x + 4 * r.s, r.y - 20 * r.s);
  ctx.lineTo(r.x + 20 * r.s, r.y - 6 * r.s);
  ctx.lineTo(r.x + 16 * r.s, r.y + 9 * r.s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(r.x - 12 * r.s, r.y - 14 * r.s);
  ctx.lineTo(r.x + 4 * r.s, r.y - 20 * r.s);
  ctx.lineTo(r.x + 10 * r.s, r.y - 8 * r.s);
  ctx.lineTo(r.x - 4 * r.s, r.y - 4 * r.s);
  ctx.closePath(); ctx.fill();
}

export function drawHouse(ctx, h, time) {
  drawShadow(ctx, h.x + 14, h.y + h.h / 2 + 8, h.w * 0.58, 20);
  // walls
  ctx.fillStyle = h.wall;
  ctx.fillRect(h.x - h.w / 2, h.y - h.h / 2 + 26, h.w, h.h - 26);
  ctx.strokeStyle = 'rgba(110,82,50,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(h.x - h.w / 2, h.y - h.h / 2 + 26, h.w, h.h - 26);
  // timber beams
  ctx.strokeStyle = 'rgba(122,84,44,0.75)';
  ctx.lineWidth = 5;
  for (const bx of [-h.w / 2 + 4, 0, h.w / 2 - 4]) {
    ctx.beginPath();
    ctx.moveTo(h.x + bx, h.y - h.h / 2 + 28);
    ctx.lineTo(h.x + bx, h.y + h.h / 2);
    ctx.stroke();
  }
  // roof: two slopes with a ridge, overhanging the walls
  const roofTop = h.y - h.h / 2 - 44;
  const roofBase = h.y - h.h / 2 + 34;
  const rg = ctx.createLinearGradient(0, roofTop, 0, roofBase);
  rg.addColorStop(0, h.roof);
  rg.addColorStop(1, shade(h.roof, -34));
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.moveTo(h.x - h.w / 2 - 16, roofBase);
  ctx.lineTo(h.x - h.w * 0.28, roofTop);
  ctx.lineTo(h.x + h.w * 0.28, roofTop);
  ctx.lineTo(h.x + h.w / 2 + 16, roofBase);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,40,20,0.55)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    ctx.beginPath();
    ctx.moveTo(h.x - h.w / 2 - 16 + (h.w * 0.22 + 16) * t, roofBase - (roofBase - roofTop) * t);
    ctx.lineTo(h.x + h.w / 2 + 16 - (h.w * 0.22 + 16) * t, roofBase - (roofBase - roofTop) * t);
    ctx.stroke();
  }
  // chimney with drifting smoke
  ctx.fillStyle = '#9a8a7a';
  ctx.fillRect(h.x + h.w * 0.26, roofTop - 16, 16, 30);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 3; i++) {
    const ph = (time * 0.24 + i / 3 + h.x * 0.001) % 1;
    ctx.globalAlpha = 0.5 * (1 - ph);
    ctx.beginPath();
    ctx.arc(h.x + h.w * 0.26 + 8 + ph * 26, roofTop - 22 - ph * 44, 6 + ph * 11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // door and glowing windows
  ctx.fillStyle = '#6b4526';
  ctx.beginPath();
  ctx.roundRect(h.x - 15, h.y + h.h / 2 - 52, 30, 52, [14, 14, 0, 0]);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(h.x + 8, h.y + h.h / 2 - 26, 3, 0, Math.PI * 2); ctx.fill();
  for (const wx of [-h.w / 2 + 26, h.w / 2 - 26]) {
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(h.x + wx - 11, h.y + 2, 22, 24);
    ctx.strokeStyle = '#7a5228';
    ctx.lineWidth = 3;
    ctx.strokeRect(h.x + wx - 11, h.y + 2, 22, 24);
    ctx.beginPath();
    ctx.moveTo(h.x + wx, h.y + 2); ctx.lineTo(h.x + wx, h.y + 26);
    ctx.moveTo(h.x + wx - 11, h.y + 14); ctx.lineTo(h.x + wx + 11, h.y + 14);
    ctx.stroke();
    ctx.fillStyle = '#e86a8a';
    for (let f = -1; f <= 1; f++) {
      ctx.beginPath(); ctx.arc(h.x + wx + f * 9, h.y + 32, 3.6, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

export function drawWindmill(ctx, time) {
  const m = LANDMARKS.windmill;
  drawShadow(ctx, m.x + 26, m.y + 96, 84, 24);
  // tapered stone tower
  const g = ctx.createLinearGradient(m.x - 58, 0, m.x + 58, 0);
  g.addColorStop(0, '#c9b48e');
  g.addColorStop(0.5, '#e2d0aa');
  g.addColorStop(1, '#b39a72');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(m.x - 60, m.y + 100);
  ctx.lineTo(m.x - 38, m.y - 128);
  ctx.lineTo(m.x + 38, m.y - 128);
  ctx.lineTo(m.x + 60, m.y + 100);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,96,60,0.55)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(140,112,70,0.4)';
  for (let i = 1; i <= 4; i++) {
    const y = m.y + 100 - i * 46;
    const w = 60 - i * 4.4;
    ctx.beginPath(); ctx.moveTo(m.x - w, y); ctx.lineTo(m.x + w, y); ctx.stroke();
  }
  // conical cap
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.moveTo(m.x - 50, m.y - 124);
  ctx.lineTo(m.x, m.y - 196);
  ctx.lineTo(m.x + 50, m.y - 124);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(80,50,24,0.6)';
  ctx.stroke();
  // turning sails with canvas cloth
  const hubX = m.x, hubY = m.y - 138;
  for (let i = 0; i < 4; i++) {
    const a = time * 0.55 + i * Math.PI / 2 + 0.4;
    const tipX = hubX + Math.cos(a) * 118, tipY = hubY + Math.sin(a) * 118;
    const sideX = hubX + Math.cos(a + 0.32) * 104, sideY = hubY + Math.sin(a + 0.32) * 104;
    ctx.fillStyle = 'rgba(248,240,218,0.94)';
    ctx.beginPath();
    ctx.moveTo(hubX + Math.cos(a) * 26, hubY + Math.sin(a) * 26);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(sideX, sideY);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7a5228';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hubX, hubY); ctx.lineTo(tipX, tipY); ctx.stroke();
  }
  ctx.fillStyle = '#6b4526';
  ctx.beginPath(); ctx.arc(hubX, hubY, 11, 0, Math.PI * 2); ctx.fill();
  // door, window, sacks of grain
  ctx.fillStyle = '#5f3d20';
  ctx.beginPath(); ctx.roundRect(m.x - 19, m.y + 42, 38, 58, [18, 18, 0, 0]); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(m.x - 11, m.y - 62, 22, 26);
  ctx.strokeStyle = '#7a5228';
  ctx.lineWidth = 3;
  ctx.strokeRect(m.x - 11, m.y - 62, 22, 26);
  ctx.fillStyle = '#c9a86a';
  for (const [sx, sy] of [[-78, 92], [-58, 100], [66, 96]]) {
    ctx.beginPath(); ctx.ellipse(m.x + sx, m.y + sy, 17, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(122,90,40,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  drawNamePlate(ctx, m.x, m.y - 216, 'The Old Windmill');
}

// Landmark name plates step aside while the win panel is up, so no plate
// is ever half-hidden behind the panel or the minimap.
let namePlatesSuppressed = false;
export function setNamePlatesSuppressed(suppressed) {
  namePlatesSuppressed = suppressed;
}

// The exterior camera, so plates that would be clipped by the screen
// edge are skipped instead of showing half a label.
let namePlateView = null;
export function setNamePlateView(camera, zoom, active) {
  namePlateView = active ? { x: camera.x, y: camera.y, zoom: zoom || 1 } : null;
}

export function drawNamePlate(ctx, x, y, label) {
  if (namePlatesSuppressed) return;
  ctx.font = '600 15px Georgia, serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(label).width + 20;
  if (namePlateView) {
    const sx = 640 + (x - namePlateView.x) * namePlateView.zoom;
    const sy = 360 + (y - namePlateView.y) * namePlateView.zoom;
    if (sx < w / 2 + 6 || sx > 1280 - w / 2 - 6 || sy < 20 || sy > 706) return;
  }
  ctx.fillStyle = 'rgba(24,30,38,0.66)';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 13, w, 24, 12); ctx.fill();
  ctx.fillStyle = '#f6ecd4';
  ctx.fillText(label, x, y + 4);
}

export function drawTemple(ctx, time) {
  const t = LANDMARKS.temple;
  drawShadow(ctx, t.x + 30, t.y + 128, 210, 34);
  // three stepped terraces
  const steps = [
    { w: 380, h: 120, top: t.y + 118, col: '#d9a860' },
    { w: 308, h: 104, top: t.y + 62, col: '#e2b46e' },
    { w: 236, h: 92, top: t.y + 8, col: '#ecc27c' },
  ];
  for (const st of steps) {
    ctx.fillStyle = st.col;
    ctx.beginPath();
    ctx.moveTo(t.x - st.w / 2, st.top);
    ctx.lineTo(t.x - st.w / 2 + 30, st.top - st.h);
    ctx.lineTo(t.x + st.w / 2 - 30, st.top - st.h);
    ctx.lineTo(t.x + st.w / 2, st.top);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(150,96,40,0.55)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,236,190,0.5)';
    ctx.fillRect(t.x - st.w / 2 + 30, st.top - st.h, st.w - 60, 7);
  }
  // central stair
  ctx.fillStyle = '#c98f4c';
  ctx.beginPath();
  ctx.moveTo(t.x - 34, t.y + 126);
  ctx.lineTo(t.x - 26, t.y - 84);
  ctx.lineTo(t.x + 26, t.y - 84);
  ctx.lineTo(t.x + 34, t.y + 126);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(140,88,36,0.6)';
  for (let i = 0; i < 9; i++) {
    const y = t.y + 112 - i * 24;
    ctx.beginPath(); ctx.moveTo(t.x - 33 + i * 0.9, y); ctx.lineTo(t.x + 33 - i * 0.9, y); ctx.stroke();
  }
  // shrine house with columns and sun disc
  ctx.fillStyle = '#f2ddae';
  ctx.fillRect(t.x - 84, t.y - 168, 168, 88);
  ctx.strokeStyle = 'rgba(150,96,40,0.6)';
  ctx.strokeRect(t.x - 84, t.y - 168, 168, 88);
  for (const cx of [-70, -42, 42, 70]) {
    ctx.fillStyle = '#e8cf96';
    ctx.fillRect(t.x + cx - 8, t.y - 162, 16, 82);
    ctx.fillStyle = '#c98f4c';
    ctx.fillRect(t.x + cx - 11, t.y - 166, 22, 9);
    ctx.fillRect(t.x + cx - 11, t.y - 88, 22, 9);
  }
  ctx.fillStyle = '#4a2e14';
  ctx.beginPath(); ctx.roundRect(t.x - 26, t.y - 148, 52, 68, [24, 24, 0, 0]); ctx.fill();
  const glow = ctx.createRadialGradient(t.x, t.y - 112, 2, t.x, t.y - 112, 42);
  glow.addColorStop(0, 'rgba(255,190,90,0.85)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(t.x, t.y - 112, 42, 0, Math.PI * 2); ctx.fill();
  // pediment and radiant sun
  ctx.fillStyle = '#d9a860';
  ctx.beginPath();
  ctx.moveTo(t.x - 104, t.y - 168);
  ctx.lineTo(t.x, t.y - 216);
  ctx.lineTo(t.x + 104, t.y - 168);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(150,96,40,0.6)';
  ctx.stroke();
  const pulse = 1 + Math.sin(time * 2) * 0.06;
  ctx.strokeStyle = '#f2a63c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + time * 0.12;
    ctx.beginPath();
    ctx.moveTo(t.x + Math.cos(a) * 24 * pulse, t.y - 192 + Math.sin(a) * 24 * pulse);
    ctx.lineTo(t.x + Math.cos(a) * 36 * pulse, t.y - 192 + Math.sin(a) * 36 * pulse);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffcf5e';
  ctx.beginPath(); ctx.arc(t.x, t.y - 192, 21 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c97e1e';
  ctx.lineWidth = 3;
  ctx.stroke();
  // guardian statues flanking the stair foot
  for (const side of [-1, 1]) {
    const sx = t.x + side * 128, sy = t.y + 118;
    drawShadow(ctx, sx + 8, sy + 6, 34, 11);
    ctx.fillStyle = '#b98a52';
    ctx.fillRect(sx - 20, sy - 16, 40, 22);
    ctx.beginPath(); ctx.ellipse(sx, sy - 44, 21, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx, sy - 84, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5f30';
    ctx.beginPath(); ctx.arc(sx - 5, sy - 88, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx + 5, sy - 88, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5f30';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(sx + side * 20, sy - 70); ctx.lineTo(sx + side * 26, sy - 18); ctx.stroke();
  }
  drawNamePlate(ctx, t.x, t.y - 246, 'Temple of the Sun Sigil');
}

export function drawIceCaveMouth(ctx, time) {
  const c = LANDMARKS.iceCave;
  drawShadow(ctx, c.x + 20, c.y + 74, 130, 26);
  const g = ctx.createLinearGradient(c.x, c.y - 150, c.x, c.y + 80);
  g.addColorStop(0, '#dfeaf2');
  g.addColorStop(1, '#a9c2d4');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(c.x - 150, c.y + 80);
  ctx.quadraticCurveTo(c.x - 130, c.y - 90, c.x - 40, c.y - 140);
  ctx.quadraticCurveTo(c.x + 60, c.y - 168, c.x + 120, c.y - 80);
  ctx.quadraticCurveTo(c.x + 158, c.y + 10, c.x + 150, c.y + 80);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(110,140,165,0.6)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // dark mouth with a cold glow inside
  ctx.fillStyle = '#16222e';
  ctx.beginPath();
  ctx.moveTo(c.x - 44, c.y + 80);
  ctx.quadraticCurveTo(c.x - 48, c.y - 30, c.x, c.y - 52);
  ctx.quadraticCurveTo(c.x + 48, c.y - 30, c.x + 44, c.y + 80);
  ctx.closePath(); ctx.fill();
  const glow = ctx.createRadialGradient(c.x, c.y + 30, 2, c.x, c.y + 30, 66);
  glow.addColorStop(0, 'rgba(140,220,255,0.55)');
  glow.addColorStop(1, 'rgba(140,220,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(c.x, c.y + 30, 66, 0, Math.PI * 2); ctx.fill();
  // icicles and crystals
  ctx.fillStyle = 'rgba(220,242,255,0.92)';
  for (const [ix, len] of [[-36, 34], [-16, 48], [6, 40], [26, 30]]) {
    ctx.beginPath();
    ctx.moveTo(c.x + ix - 6, c.y - 44);
    ctx.lineTo(c.x + ix + 6, c.y - 44);
    ctx.lineTo(c.x + ix, c.y - 44 + len);
    ctx.closePath(); ctx.fill();
  }
  drawCrystal(ctx, c.x - 104, c.y + 62, 1.1, time);
  drawCrystal(ctx, c.x + 108, c.y + 66, 0.85, time + 2);
  drawNamePlate(ctx, c.x, c.y - 186, 'Frostmere Ice Cave');
}

export function drawCrystal(ctx, x, y, s, time) {
  const glow = 0.55 + Math.sin(time * 2.4 + x) * 0.18;
  ctx.fillStyle = `rgba(130,215,255,${glow * 0.35})`;
  ctx.beginPath(); ctx.arc(x, y - 22 * s, 36 * s, 0, Math.PI * 2); ctx.fill();
  for (const [dx, h, w, lean] of [[0, 58, 15, 0], [-17, 38, 11, -0.24], [17, 44, 12, 0.22]]) {
    ctx.save();
    ctx.translate(x + dx * s, y);
    ctx.rotate(lean);
    const g = ctx.createLinearGradient(0, -h * s, 0, 0);
    g.addColorStop(0, '#c9f0ff');
    g.addColorStop(1, '#5aa8d8');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-w * s / 2, 0);
    ctx.lineTo(0, -h * s);
    ctx.lineTo(w * s / 2, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(240,252,255,0.8)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }
}

export function drawSummitShrine(ctx, time, bellRung) {
  const s = LANDMARKS.summitShrine;
  drawShadow(ctx, s.x + 18, s.y + 66, 130, 26);
  // stone platform and steps
  ctx.fillStyle = '#b9c4cc';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 44, 150, 44, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#cdd8df';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 34, 132, 38, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(120,140,155,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 34, 100, 27, 0, 0, Math.PI * 2); ctx.stroke();
  // twin pillars and lintel gate
  for (const side of [-1, 1]) {
    const px = s.x + side * 78;
    const g = ctx.createLinearGradient(px - 15, 0, px + 15, 0);
    g.addColorStop(0, '#8a99a4');
    g.addColorStop(0.5, '#c3d0d9');
    g.addColorStop(1, '#7d8d99');
    ctx.fillStyle = g;
    ctx.fillRect(px - 15, s.y - 128, 30, 168);
    ctx.fillStyle = '#eef4f8';
    ctx.fillRect(px - 19, s.y - 138, 38, 13);
    ctx.fillStyle = '#9fb0bc';
    ctx.fillRect(px - 19, s.y + 30, 38, 13);
  }
  ctx.fillStyle = '#aebfcc';
  ctx.beginPath();
  ctx.moveTo(s.x - 118, s.y - 126);
  ctx.quadraticCurveTo(s.x, s.y - 152, s.x + 118, s.y - 126);
  ctx.lineTo(s.x + 110, s.y - 106);
  ctx.quadraticCurveTo(s.x, s.y - 128, s.x - 110, s.y - 106);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(s.x - 118, s.y - 126);
  ctx.quadraticCurveTo(s.x, s.y - 152, s.x + 118, s.y - 126);
  ctx.quadraticCurveTo(s.x, s.y - 138, s.x - 118, s.y - 126);
  ctx.fill();
  // the great bell, swaying gently (wildly once rung)
  const sway = Math.sin(time * (bellRung ? 3.4 : 0.9)) * (bellRung ? 0.16 : 0.035);
  ctx.save();
  ctx.translate(s.x, s.y - 116);
  ctx.rotate(sway);
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 18); ctx.stroke();
  const bg = ctx.createLinearGradient(-34, 0, 34, 0);
  bg.addColorStop(0, '#c98a2d');
  bg.addColorStop(0.5, '#f2c14e');
  bg.addColorStop(1, '#b5771e');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(-17, 18);
  ctx.quadraticCurveTo(-30, 52, -38, 76);
  ctx.lineTo(38, 76);
  ctx.quadraticCurveTo(30, 52, 17, 18);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(140,90,20,0.7)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#a56a18';
  ctx.fillRect(-40, 72, 80, 9);
  ctx.beginPath(); ctx.arc(0, 88, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,246,210,0.75)';
  ctx.beginPath(); ctx.ellipse(-13, 44, 7, 20, 0.24, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // altar stone where the sigil rests
  ctx.fillStyle = '#93a5b1';
  ctx.beginPath();
  ctx.moveTo(s.x - 30, s.y + 62);
  ctx.lineTo(s.x - 22, s.y + 26);
  ctx.lineTo(s.x + 22, s.y + 26);
  ctx.lineTo(s.x + 30, s.y + 62);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d7e2ea';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 26, 23, 7, 0, 0, Math.PI * 2); ctx.fill();
  drawNamePlate(ctx, s.x, s.y - 176, 'Summit Shrine');
}

export function drawBeacon(ctx, beacon, lit, time, night) {
  const { x, y } = beacon;
  drawShadow(ctx, x + 16, y + 30, 62, 18);
  // rocky knoll
  ctx.fillStyle = '#8d99a1';
  ctx.beginPath(); ctx.ellipse(x, y + 24, 66, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a7b4bc';
  ctx.beginPath(); ctx.ellipse(x, y + 15, 52, 19, 0, 0, Math.PI * 2); ctx.fill();
  // stone pillar with carved bands
  const g = ctx.createLinearGradient(x - 24, 0, x + 24, 0);
  g.addColorStop(0, '#7d8d99');
  g.addColorStop(0.5, '#b9c8d2');
  g.addColorStop(1, '#6d7f8c');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - 25, y + 22);
  ctx.lineTo(x - 17, y - 96);
  ctx.lineTo(x + 17, y - 96);
  ctx.lineTo(x + 25, y + 22);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(80,100,115,0.6)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90,110,125,0.55)';
  for (const by of [-64, -34, -4]) {
    ctx.beginPath(); ctx.moveTo(x - 21, y + by); ctx.lineTo(x + 21, y + by); ctx.stroke();
  }
  // brazier bowl
  ctx.fillStyle = '#5a4632';
  ctx.beginPath();
  ctx.moveTo(x - 34, y - 96);
  ctx.quadraticCurveTo(x, y - 74, x + 34, y - 96);
  ctx.lineTo(x + 28, y - 108);
  ctx.lineTo(x - 28, y - 108);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3d2f20';
  ctx.beginPath(); ctx.ellipse(x, y - 107, 28, 7, 0, 0, Math.PI * 2); ctx.fill();
  if (lit) {
    const flick = Math.sin(time * 9 + x) * 4 + Math.sin(time * 23 + y) * 2.4;
    const flameH = 64 + flick;
    const fg = ctx.createRadialGradient(x, y - 128, 2, x, y - 128, night ? 150 : 96);
    fg.addColorStop(0, 'rgba(255,200,100,0.75)');
    fg.addColorStop(0.4, 'rgba(255,140,50,0.32)');
    fg.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(x, y - 128, night ? 150 : 96, 0, Math.PI * 2); ctx.fill();
    for (const [w, h, col] of [[24, flameH, '#f2701e'], [16, flameH * 0.78, '#f79c2e'], [9, flameH * 0.54, '#ffd95e']]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x, y - 108 - h);
      ctx.quadraticCurveTo(x + w, y - 108 - h * 0.4, x + w * 0.72, y - 106);
      ctx.quadraticCurveTo(x, y - 98, x - w * 0.72, y - 106);
      ctx.quadraticCurveTo(x - w, y - 108 - h * 0.4, x, y - 108 - h);
      ctx.fill();
    }
    if (night) {
      // a beam of light other beacons answer
      const beam = ctx.createLinearGradient(0, y - 108, 0, y - 560);
      beam.addColorStop(0, 'rgba(255,190,90,0.4)');
      beam.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x - 13, y - 108);
      ctx.lineTo(x + 13, y - 108);
      ctx.lineTo(x + 34, y - 560);
      ctx.lineTo(x - 34, y - 560);
      ctx.closePath(); ctx.fill();
    }
  } else {
    ctx.fillStyle = '#4a3a28';
    for (const [lx, ly, a] of [[-12, -110, 0.5], [10, -112, -0.4], [0, -116, 0.1]]) {
      ctx.save();
      ctx.translate(x + lx, y + ly);
      ctx.rotate(a);
      ctx.fillRect(-16, -3.4, 32, 6.8);
      ctx.restore();
    }
  }
  drawNamePlate(ctx, x, y - (lit ? 196 : 146), beacon.name + (lit ? ' — lit' : ''));
}

export function drawMarketStall(ctx, time) {
  const m = LANDMARKS.marketStall;
  drawShadow(ctx, m.x + 12, m.y + 52, 92, 20);
  // counter with crates of produce
  ctx.fillStyle = '#8a5f36';
  ctx.fillRect(m.x - 78, m.y + 6, 156, 44);
  ctx.fillStyle = '#a5713f';
  ctx.fillRect(m.x - 84, m.y - 2, 168, 13);
  ctx.strokeStyle = 'rgba(90,58,28,0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(m.x - 78, m.y + 6, 156, 44);
  const goods = ['#e85a4a', '#f2a63c', '#7ab648', '#9a7fd4', '#e86a8a'];
  goods.forEach((col, i) => {
    const gx = m.x - 58 + i * 29;
    ctx.fillStyle = '#b98a52';
    ctx.fillRect(gx - 12, m.y - 16, 24, 15);
    ctx.fillStyle = col;
    for (const [ox, oy] of [[-6, -18], [2, -22], [8, -17]]) {
      ctx.beginPath(); ctx.arc(gx + ox, m.y + oy, 5.4, 0, Math.PI * 2); ctx.fill();
    }
  });
  // striped awning on poles, fluttering edge
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#6b4a2c';
    ctx.fillRect(m.x + side * 82 - 3.4, m.y - 96, 6.8, 104);
  }
  const flutter = Math.sin(time * 3.2) * 2.4;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#f4ead2' : '#c94f38';
    const x0 = m.x - 96 + i * 24;
    ctx.beginPath();
    ctx.moveTo(x0, m.y - 104);
    ctx.lineTo(x0 + 24, m.y - 104);
    ctx.lineTo(x0 + 27, m.y - 58 + (i % 2 ? flutter : -flutter));
    ctx.lineTo(x0 - 3, m.y - 58 + (i % 2 ? -flutter : flutter));
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(120,60,40,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(m.x - 99, m.y - 58);
  ctx.lineTo(m.x + 99, m.y - 58);
  ctx.stroke();
  // hanging sign with a shard emblem
  ctx.fillStyle = '#6b4526';
  ctx.beginPath(); ctx.roundRect(m.x - 52, m.y - 140, 104, 30, 7); ctx.fill();
  ctx.strokeStyle = '#4a2e14';
  ctx.stroke();
  drawShardIcon(ctx, m.x - 34, m.y - 125, 0.85, time);
  ctx.fillStyle = '#f6ecd4';
  ctx.font = '600 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('MARKET', m.x - 18, m.y - 119);
}

export function drawShardIcon(ctx, x, y, s = 1, time = 0) {
  const spin = 0.72 + Math.abs(Math.sin(time * 2.6 + x * 0.02)) * 0.28;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * spin, s);
  const g = ctx.createLinearGradient(0, -13, 0, 13);
  g.addColorStop(0, '#ffe98a');
  g.addColorStop(0.55, '#f2b93c');
  g.addColorStop(1, '#d9831e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(8.4, -3);
  ctx.lineTo(5, 13);
  ctx.lineTo(-5, 13);
  ctx.lineTo(-8.4, -3);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(150,90,14,0.8)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(4.4, -3);
  ctx.lineTo(0, 8);
  ctx.lineTo(-3, -3);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawChest(ctx, chest, open, time) {
  const { x, y } = chest;
  drawShadow(ctx, x + 5, y + 15, 27, 9);
  if (!open) {
    const glow = 0.4 + Math.sin(time * 3 + x) * 0.16;
    ctx.fillStyle = `rgba(255,205,90,${glow * 0.4})`;
    ctx.beginPath(); ctx.arc(x, y - 8, 38, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#7a4f26';
  ctx.beginPath(); ctx.roundRect(x - 24, y - 8, 48, 24, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(70,42,16,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#8f5f2e';
  if (open) {
    ctx.save();
    ctx.translate(x, y - 8);
    ctx.rotate(-0.85);
    ctx.beginPath(); ctx.roundRect(-24, -17, 48, 17, [9, 9, 2, 2]); ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#3d2812';
    ctx.fillRect(x - 21, y - 10, 42, 7);
  } else {
    ctx.beginPath(); ctx.roundRect(x - 24, y - 25, 48, 18, [10, 10, 2, 2]); ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#c9a03c';
  ctx.fillRect(x - 24, y - 11, 48, 5);
  ctx.fillRect(x - 5, y - 24, 10, 26);
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.roundRect(x - 7, y - 13, 14, 15, 3); ctx.fill();
  ctx.fillStyle = '#7a5410';
  ctx.beginPath(); ctx.arc(x, y - 7, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 1.4, y - 7, 2.8, 5);
}

export function drawSignpost(ctx, sign) {
  drawShadow(ctx, sign.x + 6, sign.y + 16, 17, 6);
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(sign.x - 3.4, sign.y - 34, 6.8, 50);
  ctx.fillStyle = '#a5713f';
  ctx.save();
  ctx.translate(sign.x, sign.y - 30);
  ctx.rotate(-0.06);
  ctx.beginPath();
  ctx.moveTo(-30, -9); ctx.lineTo(24, -9); ctx.lineTo(34, 0); ctx.lineTo(24, 9); ctx.lineTo(-30, 9);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,58,28,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(sign.x, sign.y - 12);
  ctx.rotate(0.08);
  ctx.fillStyle = '#96682f';
  ctx.beginPath();
  ctx.moveTo(30, -8); ctx.lineTo(-22, -8); ctx.lineTo(-32, 0); ctx.lineTo(-22, 8); ctx.lineTo(30, 8);
  ctx.closePath(); ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawStandingStones(ctx, time, glowing) {
  const c = LANDMARKS.standingStones;
  drawShadow(ctx, c.x + 16, c.y + 40, 120, 26);
  ctx.strokeStyle = 'rgba(120,110,90,0.5)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(c.x, c.y + 18, 108, 40, 0, 0, Math.PI * 2); ctx.stroke();
  const stones = [[-92, 6, 74], [-48, -26, 92], [8, -36, 104], [60, -22, 86], [96, 10, 68], [-30, 30, 54], [44, 34, 58]];
  for (const [dx, dy, h] of stones) {
    const x = c.x + dx, y = c.y + dy;
    const g = ctx.createLinearGradient(x - 15, 0, x + 15, 0);
    g.addColorStop(0, '#7e8a90');
    g.addColorStop(0.5, '#aeb8bc');
    g.addColorStop(1, '#6d7a80');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 16, y + 26);
    ctx.lineTo(x - 12, y + 26 - h);
    ctx.quadraticCurveTo(x, y + 16 - h, x + 12, y + 26 - h);
    ctx.lineTo(x + 16, y + 26);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(80,95,100,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (glowing) {
      ctx.strokeStyle = `rgba(140,230,255,${0.55 + Math.sin(time * 3 + dx) * 0.3})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x, y + 10);
      ctx.lineTo(x, y + 26 - h + 16);
      ctx.stroke();
    }
  }
  drawNamePlate(ctx, c.x, c.y - 104, 'The Standing Stones');
}

export function drawWaterfall(ctx, time) {
  const w = LANDMARKS.waterfall;
  // cliff face behind the falls
  ctx.fillStyle = '#7e8a84';
  ctx.beginPath();
  ctx.moveTo(w.x - 150, w.y + 130);
  ctx.lineTo(w.x - 118, w.y - 130);
  ctx.quadraticCurveTo(w.x, w.y - 176, w.x + 118, w.y - 130);
  ctx.lineTo(w.x + 150, w.y + 130);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#93a29a';
  ctx.beginPath();
  ctx.moveTo(w.x - 118, w.y - 130);
  ctx.quadraticCurveTo(w.x, w.y - 176, w.x + 118, w.y - 130);
  ctx.lineTo(w.x + 96, w.y - 96);
  ctx.quadraticCurveTo(w.x, w.y - 134, w.x - 96, w.y - 96);
  ctx.closePath(); ctx.fill();
  // falling water stripes
  for (let i = 0; i < 7; i++) {
    const fx = w.x - 42 + i * 14;
    const grad = ctx.createLinearGradient(0, w.y - 118, 0, w.y + 118);
    grad.addColorStop(0, 'rgba(220,244,255,0.92)');
    grad.addColorStop(1, 'rgba(130,195,230,0.85)');
    ctx.fillStyle = grad;
    ctx.fillRect(fx - 5.4, w.y - 118, 10.8, 236);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    const ph = (time * 1.6 + i * 0.17) % 1;
    ctx.fillRect(fx - 2, w.y - 118 + ph * 220, 4, 26);
  }
  // plunge pool foam
  ctx.fillStyle = 'rgba(240,250,255,0.85)';
  for (let i = 0; i < 9; i++) {
    const ph = (time * 0.9 + i / 9) % 1;
    ctx.globalAlpha = 0.75 * (1 - ph);
    ctx.beginPath();
    ctx.ellipse(w.x + Math.sin(i * 2.4) * 40, w.y + 122 + ph * 22, 16 + ph * 30, 6 + ph * 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawNamePlate(ctx, w.x, w.y - 196, 'Whisper Falls');
}

export function drawHarbourDock(ctx, time) {
  const h = LANDMARKS.harbour;
  // pier planks reaching into the bay
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(h.x - 130, h.y - 26, 300, 58);
  ctx.strokeStyle = 'rgba(90,58,28,0.65)';
  ctx.lineWidth = 2.4;
  for (let px = h.x - 130; px <= h.x + 170; px += 30) {
    ctx.beginPath(); ctx.moveTo(px, h.y - 26); ctx.lineTo(px, h.y + 32); ctx.stroke();
  }
  ctx.strokeRect(h.x - 130, h.y - 26, 300, 58);
  for (const [px, py] of [[-122, -18], [-122, 26], [40, -18], [40, 26], [162, -18], [162, 26]]) {
    ctx.fillStyle = '#6b4a2c';
    ctx.beginPath(); ctx.arc(h.x + px, h.y + py, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a6238';
    ctx.beginPath(); ctx.arc(h.x + px, h.y + py - 2, 5.4, 0, Math.PI * 2); ctx.fill();
  }
  // barrels, crates, coiled rope, lantern post
  for (const [bx, by] of [[-96, -52], [-66, -58], [120, -54]]) {
    ctx.fillStyle = '#96682f';
    ctx.beginPath(); ctx.ellipse(h.x + bx, h.y + by, 17, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,58,28,0.7)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(h.x + bx, h.y + by - 8, 16, 6, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(h.x + bx, h.y + by + 8, 16, 6, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#a5713f';
  ctx.fillRect(h.x + 66, h.y - 76, 42, 38);
  ctx.strokeStyle = 'rgba(90,58,28,0.7)';
  ctx.strokeRect(h.x + 66, h.y - 76, 42, 38);
  ctx.beginPath();
  ctx.moveTo(h.x + 66, h.y - 76); ctx.lineTo(h.x + 108, h.y - 38);
  ctx.moveTo(h.x + 108, h.y - 76); ctx.lineTo(h.x + 66, h.y - 38);
  ctx.stroke();
  ctx.strokeStyle = '#c9b384';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(h.x - 20, h.y + 8, 15, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(h.x - 20, h.y + 8, 8, 0, Math.PI * 2); ctx.stroke();
  // little fishing boat bobbing beside the pier
  const bob = Math.sin(time * 1.7) * 3.4;
  ctx.save();
  ctx.translate(h.x + 210, h.y + 66 + bob);
  ctx.rotate(Math.sin(time * 1.3) * 0.03);
  ctx.fillStyle = '#7a4f26';
  ctx.beginPath();
  ctx.moveTo(-62, 0);
  ctx.quadraticCurveTo(-40, 26, 0, 28);
  ctx.quadraticCurveTo(44, 26, 66, -4);
  ctx.lineTo(52, -12);
  ctx.lineTo(-48, -12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#96682f';
  ctx.fillRect(-48, -16, 100, 8);
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, -78); ctx.stroke();
  ctx.fillStyle = 'rgba(248,240,218,0.95)';
  ctx.beginPath();
  ctx.moveTo(3, -76);
  ctx.quadraticCurveTo(38, -48, 34, -16);
  ctx.lineTo(3, -16);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(150,125,85,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  drawNamePlate(ctx, h.x, h.y - 116, 'Harbour Dock');
}

export function drawBridge(ctx) {
  const b = BRIDGE;
  drawShadow(ctx, b.x + 8, b.y + b.h / 2 + 10, b.w * 0.52, 16);
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
  ctx.strokeStyle = 'rgba(90,58,28,0.6)';
  ctx.lineWidth = 2.2;
  for (let px = b.x - b.w / 2; px <= b.x + b.w / 2; px += 26) {
    ctx.beginPath(); ctx.moveTo(px, b.y - b.h / 2); ctx.lineTo(px, b.y + b.h / 2); ctx.stroke();
  }
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#6b4a2c';
    ctx.fillRect(b.x - b.w / 2, b.y + side * (b.h / 2 - 7) - 4, b.w, 8);
    for (let px = b.x - b.w / 2 + 8; px < b.x + b.w / 2; px += 42) {
      ctx.fillRect(px - 3.4, b.y + side * (b.h / 2 - 7) - 17, 6.8, 22);
    }
  }
}

export function drawGlowcap(ctx, x, y, time, taken) {
  if (taken) return;
  const pulse = 0.6 + Math.sin(time * 3 + x * 0.05) * 0.25;
  ctx.fillStyle = `rgba(120,240,200,${pulse * 0.3})`;
  ctx.beginPath(); ctx.arc(x, y - 8, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8f2e2';
  ctx.fillRect(x - 3.4, y - 10, 6.8, 12);
  ctx.fillStyle = '#3fae8c';
  ctx.beginPath(); ctx.ellipse(x, y - 12, 14, 9, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8ffe0';
  for (const [ox, oy] of [[-7, -16], [3, -20], [8, -13]]) {
    ctx.beginPath(); ctx.arc(x + ox, y + oy, 2.4, 0, Math.PI * 2); ctx.fill();
  }
}

// Decor within the camera view, split so main can y-sort the tall pieces.
export function decorInView(decor, cam) {
  const x0 = cam.x - 720, x1 = cam.x + 720, y0 = cam.y - 520, y1 = cam.y + 520;
  const inView = (o) => o.x > x0 && o.x < x1 && o.y > y0 && o.y < y1;
  return {
    trees: decor.trees.filter(inView),
    rocks: decor.rocks.filter(inView),
    flowers: decor.flowers.filter(inView),
    tufts: decor.tufts.filter(inView),
  };
}

export function drawGroundDetail(ctx, view, time) {
  for (const t of view.tufts) {
    const col = t.region === 'canyon' ? '#c98f4c' : t.region === 'frost' ? '#c4d6e2' : t.region === 'forest' ? '#3f683e' : '#5d8f47';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    const sway = Math.sin(time * 2 + t.x * 0.02) * 1.8;
    for (const dx of [-5, 0, 5]) {
      ctx.beginPath();
      ctx.moveTo(t.x + dx, t.y);
      ctx.quadraticCurveTo(t.x + dx + sway, t.y - 7, t.x + dx * 1.6 + sway * 1.6, t.y - 12 - t.tone * 5);
      ctx.stroke();
    }
  }
  for (const f of view.flowers) {
    ctx.fillStyle = f.c;
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      ctx.beginPath();
      ctx.arc(f.x + Math.cos(a) * 3.6, f.y + Math.sin(a) * 3.6, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(f.x, f.y, 2.2, 0, Math.PI * 2); ctx.fill();
  }
}

export { drawTree, drawRock };

// Interiors: one room each for windmill, temple and ice cave, drawn in
// room coordinates (1000x640) with the exit door at the bottom centre.
export const ROOM = { w: 1000, h: 640 };

export function drawInteriorRoom(ctx, kind, state, time) {
  const { w, h } = ROOM;
  if (kind === 'windmill') {
    ctx.fillStyle = '#8a6a44';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(100,72,40,0.55)';
    ctx.lineWidth = 3;
    for (let y = 44; y < h; y += 44) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    // round tower wall ring
    ctx.strokeStyle = '#c9b48e';
    ctx.lineWidth = 42;
    ctx.beginPath(); ctx.ellipse(w / 2, h / 2 + 30, 430, 272, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,96,60,0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(w / 2, h / 2 + 30, 452, 294, 0, 0, Math.PI * 2); ctx.stroke();
    // great gear and turning shaft
    ctx.save();
    ctx.translate(w / 2, 218);
    ctx.rotate(time * 0.4);
    ctx.fillStyle = '#7a5a34';
    for (let i = 0; i < 10; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI / 5);
      ctx.fillRect(-9, -86, 18, 30);
      ctx.restore();
    }
    ctx.beginPath(); ctx.arc(0, 0, 66, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a6a44';
    ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#5f4630';
    ctx.beginPath(); ctx.arc(w / 2, 218, 17, 0, Math.PI * 2); ctx.fill();
    // grain sacks, barrels, ladder to the loft
    for (const [sx, sy] of [[180, 470], [236, 500], [770, 480], [826, 446]]) {
      ctx.fillStyle = '#c9a86a';
      ctx.beginPath(); ctx.ellipse(sx, sy, 34, 26, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(122,90,40,0.6)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    ctx.strokeStyle = '#6b4a2c';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(660, 520); ctx.lineTo(660, 300); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(706, 520); ctx.lineTo(706, 300); ctx.stroke();
    ctx.lineWidth = 5;
    for (let y = 330; y < 520; y += 36) {
      ctx.beginPath(); ctx.moveTo(660, y); ctx.lineTo(706, y); ctx.stroke();
    }
    ctx.fillStyle = '#a5713f';
    ctx.fillRect(620, 262, 130, 40);
    drawNamePlate(ctx, w / 2, 66, 'Inside the Old Windmill');
  } else if (kind === 'temple') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#e8cf96');
    g.addColorStop(1, '#d9b46e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // chequered stone floor
    for (let ix = 0; ix < 10; ix++) {
      for (let iy = 0; iy < 7; iy++) {
        if ((ix + iy) % 2) continue;
        ctx.fillStyle = 'rgba(190,140,70,0.35)';
        ctx.fillRect(ix * 100, iy * 100, 100, 100);
      }
    }
    ctx.strokeStyle = 'rgba(150,96,40,0.4)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= w; x += 100) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += 100) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    // walls with mural band telling the brazier order
    ctx.fillStyle = '#c98f4c';
    ctx.fillRect(0, 0, w, 96);
    ctx.fillRect(0, 0, 54, h);
    ctx.fillRect(w - 54, 0, 54, h);
    ctx.fillStyle = '#b57a38';
    ctx.fillRect(0, 96, w, 12);
    const mural = [['sun', 'SUN'], ['river', 'RIVER'], ['star', 'STAR'], ['flame', 'FLAME']];
    mural.forEach(([sym, label], i) => {
      const mx = 200 + i * 200;
      ctx.fillStyle = '#f2ddae';
      ctx.beginPath(); ctx.roundRect(mx - 66, 12, 132, 76, 9); ctx.fill();
      ctx.strokeStyle = 'rgba(150,96,40,0.7)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      drawSigilSymbol(ctx, sym, mx, 42, 1, state.braziersLit > i);
      ctx.fillStyle = '#7a4f16';
      ctx.font = 'bold 15px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${i + 1}. ${label}`, mx, 80);
    });
    // pillars
    for (const [px, py] of [[150, 250], [850, 250], [150, 470], [850, 470]]) {
      drawShadow(ctx, px + 10, py + 34, 40, 13);
      ctx.fillStyle = '#e2c184';
      ctx.fillRect(px - 24, py - 66, 48, 104);
      ctx.fillStyle = '#c98f4c';
      ctx.fillRect(px - 30, py - 76, 60, 14);
      ctx.fillRect(px - 30, py + 30, 60, 14);
      ctx.strokeStyle = 'rgba(150,96,40,0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px - 24, py - 66, 48, 104);
    }
    // sun disc altar at the far end
    const pulse = 1 + Math.sin(time * 2) * 0.05;
    ctx.strokeStyle = '#f2a63c';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 + time * 0.1;
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(a) * 40 * pulse, 196 + Math.sin(a) * 40 * pulse);
      ctx.lineTo(w / 2 + Math.cos(a) * 58 * pulse, 196 + Math.sin(a) * 58 * pulse);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffcf5e';
    ctx.beginPath(); ctx.arc(w / 2, 196, 36 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c97e1e';
    ctx.lineWidth = 3.4;
    ctx.stroke();
    drawNamePlate(ctx, w / 2, 128, 'Temple of the Sun Sigil — light the braziers in mural order');
  } else {
    // ice cave
    const g = ctx.createRadialGradient(w / 2, h / 2, 80, w / 2, h / 2, 620);
    g.addColorStop(0, '#33506a');
    g.addColorStop(1, '#14222e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#22405a';
    ctx.beginPath(); ctx.ellipse(w / 2, h / 2 + 40, 420, 252, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c506e';
    ctx.beginPath(); ctx.ellipse(w / 2, h / 2 + 40, 380, 224, 0, 0, Math.PI * 2); ctx.fill();
    const rng = makeRng(9911);
    ctx.strokeStyle = 'rgba(190,230,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const x = 120 + rng() * 760, y = 130 + rng() * 420;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rng() - 0.5) * 90, y + (rng() - 0.5) * 44);
      ctx.stroke();
    }
    for (const [cx, cy, s] of [[170, 300, 1.25], [830, 320, 1.1], [250, 150, 0.8], [760, 150, 0.9], [500, 128, 0.7]]) {
      drawCrystal(ctx, cx, cy, s, time + cx);
    }
    // icicles from the dark above
    ctx.fillStyle = 'rgba(210,238,255,0.9)';
    for (let i = 0; i < 14; i++) {
      const x = 60 + i * 68 + (i % 3) * 9;
      const len = 44 + (i % 4) * 22;
      ctx.beginPath();
      ctx.moveTo(x - 11, 0);
      ctx.lineTo(x + 11, 0);
      ctx.lineTo(x, len);
      ctx.closePath(); ctx.fill();
    }
    drawNamePlate(ctx, w / 2, 66, 'Inside the Frostmere Ice Cave');
  }
  // exit door at the bottom centre of every room
  ctx.fillStyle = kind === 'iceCave' ? '#0e1a26' : '#5f3d20';
  ctx.beginPath(); ctx.roundRect(w / 2 - 40, h - 58, 80, 58, [34, 34, 0, 0]); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#f6ecd4';
  ctx.font = '600 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', w / 2, h - 22);
}

export function drawSigilSymbol(ctx, sym, x, y, s = 1, lit = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  if (sym === 'sun') {
    ctx.strokeStyle = lit ? '#f2701e' : '#c97e1e';
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 13, Math.sin(a) * 13);
      ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
      ctx.stroke();
    }
    ctx.fillStyle = lit ? '#ffb84d' : '#ffcf5e';
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
  } else if (sym === 'river') {
    ctx.strokeStyle = lit ? '#2e8fc9' : '#4d94b8';
    for (const dy of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.moveTo(-19, dy);
      ctx.quadraticCurveTo(-9, dy - 7, 0, dy);
      ctx.quadraticCurveTo(9, dy + 7, 19, dy);
      ctx.stroke();
    }
  } else if (sym === 'star') {
    ctx.fillStyle = lit ? '#ffe98a' : '#e8d28a';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 ? 8.4 : 19;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#b58a2e';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    ctx.fillStyle = lit ? '#f2701e' : '#e8834a';
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.quadraticCurveTo(14, -4, 10, 10);
    ctx.quadraticCurveTo(6, 19, 0, 19);
    ctx.quadraticCurveTo(-6, 19, -10, 10);
    ctx.quadraticCurveTo(-14, -4, 0, -21);
    ctx.fill();
    ctx.fillStyle = '#ffd95e';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(7, 4, 4, 12);
    ctx.quadraticCurveTo(0, 16, -4, 12);
    ctx.quadraticCurveTo(-7, 4, 0, -6);
    ctx.fill();
  }
  ctx.restore();
}

export function drawBrazier(ctx, brazier, lit, time) {
  const { x, y } = brazier;
  drawShadow(ctx, x + 6, y + 22, 34, 11);
  ctx.fillStyle = '#6d5638';
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 22);
  ctx.lineTo(x - 6, y - 6);
  ctx.lineTo(x + 6, y - 6);
  ctx.lineTo(x + 10, y + 22);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4a3826';
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 16);
  ctx.quadraticCurveTo(x, y + 2, x + 30, y - 16);
  ctx.lineTo(x + 24, y - 26);
  ctx.lineTo(x - 24, y - 26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e2114';
  ctx.beginPath(); ctx.ellipse(x, y - 25, 24, 6.4, 0, 0, Math.PI * 2); ctx.fill();
  drawSigilSymbol(ctx, brazier.symbol, x, y + 44, 0.9, lit);
  if (lit) {
    const flick = Math.sin(time * 10 + x) * 3.4;
    const fg = ctx.createRadialGradient(x, y - 44, 2, x, y - 44, 84);
    fg.addColorStop(0, 'rgba(255,200,100,0.8)');
    fg.addColorStop(1, 'rgba(255,140,50,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(x, y - 44, 84, 0, Math.PI * 2); ctx.fill();
    for (const [w, h, col] of [[17, 46 + flick, '#f2701e'], [11, 34 + flick, '#f79c2e'], [6, 22 + flick, '#ffd95e']]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x, y - 26 - h);
      ctx.quadraticCurveTo(x + w, y - 26 - h * 0.4, x + w * 0.7, y - 24);
      ctx.quadraticCurveTo(x, y - 17, x - w * 0.7, y - 24);
      ctx.quadraticCurveTo(x - w, y - 26 - h * 0.4, x, y - 26 - h);
      ctx.fill();
    }
  }
}
