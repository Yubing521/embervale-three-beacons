// hud-minimap-and-map.js — hearts, quest tracker, the corner minimap with
// its gold route line, the full map of Embervale, and every overlay screen.

import { WORLD, LANDMARKS, BEACONS, REGIONS } from './world-map-data.js';
import { groundCanvasForMap, drawShardIcon } from './terrain-render.js';
import { currentObjective, sideTaskLines } from './quest-chain.js';

export function panel(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = 'rgba(22,30,40,0.78)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(246,236,212,0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

export function drawHeart(ctx, x, y, filled, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = filled ? '#e85a6a' : 'rgba(120,130,145,0.55)';
  ctx.strokeStyle = filled ? '#a52f42' : 'rgba(90,100,115,0.7)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, 9);
  ctx.bezierCurveTo(-13, -2, -9, -13, -3.4, -13);
  ctx.bezierCurveTo(-0.8, -13, 0, -10, 0, -8);
  ctx.bezierCurveTo(0, -10, 0.8, -13, 3.4, -13);
  ctx.bezierCurveTo(9, -13, 13, -2, 0, 9);
  ctx.fill();
  ctx.stroke();
  if (filled) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(-4.4, -7.4, 3, 2, -0.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Top-left cluster: hearts, stamina, shards, discoveries, then the quest
// tracker that always says what the task is and where it leads.
export function drawHud(ctx, S) {
  const p = S.player;
  panel(ctx, 16, 14, 252, 86);
  for (let i = 0; i < p.maxHp; i++) {
    drawHeart(ctx, 42 + i * 30, 42, i < p.hp, 1.05);
  }
  // stamina bar
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(28, 62, 150, 11, 5); ctx.fill();
  ctx.fillStyle = p.stamina > 0.25 ? '#7ed957' : '#e8a04a';
  ctx.beginPath(); ctx.roundRect(28, 62, 150 * Math.max(0, Math.min(1, p.stamina)), 11, 5); ctx.fill();
  ctx.fillStyle = '#f6ecd4';
  ctx.font = '600 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('STAMINA', 186, 72);
  drawShardIcon(ctx, 42, 92, 0.95, S.time);
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(String(S.shards), 58, 99);
  ctx.font = '600 14px Georgia, serif';
  ctx.fillStyle = '#cfe3d8';
  ctx.fillText(`✦ discoveries ${S.discoveries}/4`, 118, 98);

  // quest tracker
  const { step, target } = currentObjective(S);
  const sides = sideTaskLines(S);
  ctx.font = '600 15px Georgia, serif';
  const questLines = wrapText(ctx, step.text, 300);
  const trackerH = 52 + questLines.length * 20 + sides.length * 19 + (target && !S.interior ? 24 : 0);
  panel(ctx, 16, 110, 348, trackerH);
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(`◆ QUEST — ${step.title.toUpperCase()}`, 30, 134);
  ctx.fillStyle = '#f6ecd4';
  ctx.font = '600 15.5px Georgia, serif';
  questLines.forEach((line, i) => ctx.fillText(line, 30, 158 + i * 20));
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#a8d8c8';
  sides.forEach((line, i) => {
    ctx.fillText(`◇ ${line}`, 30, 158 + questLines.length * 20 + 6 + i * 19);
  });
  if (target && !S.interior) {
    const dist = Math.round(Math.hypot(target.x - p.x, target.y - p.y) / 10);
    ctx.fillStyle = '#ffd95e';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(`➤ ${target.label} · ${dist}m`, 30, 110 + trackerH - 10);
  }
  // controls reminder, bottom-left
  ctx.font = '600 13px Georgia, serif';
  const hint = S.vehicle.riding
    ? 'WASD drive · SHIFT gust · E hop off · M map'
    : 'WASD move · SHIFT sprint · E talk/use · Click sword · M map · H help';
  const hw = ctx.measureText(hint).width + 26;
  panel(ctx, 16, 720 - 44, hw, 30, 9);
  ctx.fillStyle = 'rgba(246,236,212,0.92)';
  ctx.fillText(hint, 29, 720 - 24);
  if (S.muted) {
    panel(ctx, 16, 720 - 84, 118, 30, 9);
    ctx.fillStyle = '#f2c14e';
    ctx.fillText('♪ muted (N)', 29, 720 - 64);
  }
}

// Corner minimap: the real ground, shrunk — terrain, roads, landmarks,
// beacons, and a dashed gold route from the hero to the quest target.
export function drawMinimap(ctx, S) {
  const mw = 236, mh = 174, mx = 1280 - mw - 16, my = 14;
  panel(ctx, mx - 6, my - 6, mw + 12, mh + 34, 14);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 9); ctx.clip();
  ctx.drawImage(groundCanvasForMap(), mx, my, mw, mh);
  const sx = (wx) => mx + (wx / WORLD.w) * mw;
  const sy = (wy) => my + (wy / WORLD.h) * mh;
  drawMapIcons(ctx, S, sx, sy, 0.62, false);
  const { target } = currentObjective(S);
  if (target && !S.interior) {
    ctx.strokeStyle = '#ffd95e';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -S.time * 26;
    ctx.beginPath();
    ctx.moveTo(sx(S.player.x), sy(S.player.y));
    ctx.lineTo(sx(target.x), sy(target.y));
    ctx.stroke();
    ctx.setLineDash([]);
    drawQuestStar(ctx, sx(target.x), sy(target.y), 9 + Math.sin(S.time * 4) * 1.6);
  }
  drawPlayerArrow(ctx, sx(S.player.x), sy(S.player.y), S.player.face, 9);
  ctx.restore();
  ctx.strokeStyle = 'rgba(246,236,212,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 9); ctx.stroke();
  ctx.fillStyle = '#f6ecd4';
  ctx.font = 'bold 13.5px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('EMBERVALE', mx + 2, my + mh + 21);
  ctx.font = '12.5px Georgia, serif';
  ctx.fillStyle = '#cfe3d8';
  ctx.textAlign = 'right';
  ctx.fillText('M — full map', mx + mw - 2, my + mh + 21);
  ctx.textAlign = 'left';
}

export function drawQuestStar(ctx, x, y, r) {
  ctx.fillStyle = '#ffd95e';
  ctx.strokeStyle = '#a56a10';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 ? r * 0.46 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function drawPlayerArrow(ctx, x, y, angle, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1e5a58';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(-r * 0.75, r * 0.62);
  ctx.lineTo(-r * 0.38, 0);
  ctx.lineTo(-r * 0.75, -r * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawMapIcons(ctx, S, sx, sy, scale, labelled) {
  const icon = (wx, wy, draw) => draw(sx(wx), sy(wy));
  // village houses cluster
  icon(920, 2800, (x, y) => {
    ctx.fillStyle = '#b3552f';
    ctx.beginPath();
    ctx.moveTo(x - 9 * scale, y + 3 * scale);
    ctx.lineTo(x, y - 9 * scale);
    ctx.lineTo(x + 9 * scale, y + 3 * scale);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f0dfc0';
    ctx.fillRect(x - 6.4 * scale, y + 3 * scale, 12.8 * scale, 7 * scale);
  });
  icon(LANDMARKS.windmill.x, LANDMARKS.windmill.y, (x, y) => {
    ctx.strokeStyle = '#5a4632';
    ctx.lineWidth = 2.4 * scale + 0.6;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * 11 * scale, y + Math.sin(a) * 11 * scale);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath(); ctx.arc(x, y, 3.6 * scale + 1, 0, Math.PI * 2); ctx.fill();
  });
  icon(LANDMARKS.temple.x, LANDMARKS.temple.y, (x, y) => {
    ctx.fillStyle = '#d9a860';
    ctx.beginPath();
    ctx.moveTo(x - 13 * scale, y + 8 * scale);
    ctx.lineTo(x, y - 13 * scale);
    ctx.lineTo(x + 13 * scale, y + 8 * scale);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffcf5e';
    ctx.beginPath(); ctx.arc(x, y - 15 * scale, 4.4 * scale + 1, 0, Math.PI * 2); ctx.fill();
  });
  icon(LANDMARKS.summitShrine.x, LANDMARKS.summitShrine.y, (x, y) => {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#7d99ad';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 13 * scale, y + 9 * scale);
    ctx.lineTo(x, y - 15 * scale);
    ctx.lineTo(x + 13 * scale, y + 9 * scale);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(x, y - 17 * scale, 3.6 * scale + 1, 0, Math.PI * 2); ctx.fill();
  });
  icon(LANDMARKS.iceCave.x, LANDMARKS.iceCave.y, (x, y) => {
    ctx.fillStyle = '#33506a';
    ctx.beginPath(); ctx.arc(x, y, 7 * scale + 1.4, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - 7 * scale - 1.4, y, 14 * scale + 2.8, 4 * scale);
  });
  icon(LANDMARKS.harbour.x, LANDMARKS.harbour.y, (x, y) => {
    ctx.strokeStyle = '#2e6d96';
    ctx.lineWidth = 2.6 * scale + 0.6;
    ctx.beginPath(); ctx.arc(x, y, 6.4 * scale + 1, 0.4, Math.PI * 1.6); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - 11 * scale);
    ctx.lineTo(x, y + 3 * scale);
    ctx.stroke();
  });
  icon(LANDMARKS.standingStones.x, LANDMARKS.standingStones.y, (x, y) => {
    ctx.fillStyle = '#8d99a1';
    ctx.fillRect(x - 8 * scale, y - 8 * scale, 4.4 * scale, 12 * scale);
    ctx.fillRect(x + 4 * scale, y - 6 * scale, 4.4 * scale, 10 * scale);
    ctx.fillRect(x - 9 * scale, y - 11 * scale, 18 * scale, 4 * scale);
  });
  icon(LANDMARKS.waterfall.x, LANDMARKS.waterfall.y, (x, y) => {
    ctx.strokeStyle = '#63a9c9';
    ctx.lineWidth = 3 * scale + 0.6;
    for (const dx of [-5, 0, 5]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * scale, y - 9 * scale);
      ctx.lineTo(x + dx * scale, y + 9 * scale);
      ctx.stroke();
    }
  });
  for (const beacon of BEACONS) {
    icon(beacon.x, beacon.y, (x, y) => {
      const lit = S.beaconsLit[beacon.id];
      ctx.fillStyle = lit ? '#f2701e' : '#5a6a75';
      ctx.beginPath();
      ctx.moveTo(x, y - 13 * scale);
      ctx.quadraticCurveTo(x + 7 * scale, y - 2 * scale, x + 4.4 * scale, y + 4 * scale);
      ctx.lineTo(x - 4.4 * scale, y + 4 * scale);
      ctx.quadraticCurveTo(x - 7 * scale, y - 2 * scale, x, y - 13 * scale);
      ctx.fill();
      if (lit) {
        ctx.fillStyle = '#ffd95e';
        ctx.beginPath(); ctx.arc(x, y - 3 * scale, 3 * scale, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#7d8d99';
      ctx.fillRect(x - 3 * scale, y + 4 * scale, 6 * scale, 7 * scale);
    });
  }
  if (labelled) {
    ctx.font = '600 16.5px Georgia, serif';
    ctx.textAlign = 'center';
    const labels = [
      [920, 2920, 'Ember Village'],
      [LANDMARKS.windmill.x, LANDMARKS.windmill.y - 90, 'Old Windmill'],
      [LANDMARKS.temple.x, LANDMARKS.temple.y + 170, 'Canyon Temple'],
      [LANDMARKS.summitShrine.x - 60, LANDMARKS.summitShrine.y - 90, 'Summit Shrine'],
      [LANDMARKS.iceCave.x, LANDMARKS.iceCave.y - 110, 'Ice Cave'],
      [LANDMARKS.harbour.x, LANDMARKS.harbour.y + 130, 'Harbour Dock'],
      [LANDMARKS.standingStones.x, LANDMARKS.standingStones.y + 130, 'Standing Stones'],
      [LANDMARKS.waterfall.x, LANDMARKS.waterfall.y - 90, 'Whisper Falls'],
      [LANDMARKS.mushroomGrove.x, LANDMARKS.mushroomGrove.y + 110, 'Glowcap Grove'],
      ...BEACONS.map(b => [b.x, b.y + 120, b.name]),
    ];
    for (const [wx, wy, label] of labels) {
      const x = sx(wx), y = sy(wy);
      const w = ctx.measureText(label).width + 16;
      ctx.fillStyle = 'rgba(22,30,40,0.68)';
      ctx.beginPath(); ctx.roundRect(x - w / 2, y - 13, w, 24, 12); ctx.fill();
      ctx.fillStyle = '#f6ecd4';
      ctx.fillText(label, x, y + 4);
    }
    ctx.textAlign = 'left';
  }
}

// The full map: parchment frame, the true ground, region names, the road
// web, every landmark, the gold quest route and a legend.
export function drawFullMap(ctx, S) {
  ctx.fillStyle = 'rgba(14,20,28,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  const mx = 86, my = 62, mw = 880, mh = 600;
  ctx.fillStyle = '#e9d9b0';
  ctx.beginPath(); ctx.roundRect(mx - 14, my - 14, mw + 28, mh + 28, 20); ctx.fill();
  ctx.strokeStyle = '#8a6a3c';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 12); ctx.clip();
  ctx.drawImage(groundCanvasForMap(), mx, my, mw, mh);
  const sx = (wx) => mx + (wx / WORLD.w) * mw;
  const sy = (wy) => my + (wy / WORLD.h) * mh;
  // region names in big friendly letters
  const regionLabels = [
    [1120, 470, 'WHISPERPINE FOREST', '#eaf5e2'],
    [1280, 2020, 'EMBER VILLAGE MEADOWS', '#fdf6da'],
    [4300, 3400, 'SUNBAKED CANYON', '#7a4416'],
    // two stacked lines east of the frost-pass road: the one-line label
    // was struck through by the road wherever it sat
    [4310, 1665, 'FROSTMERE\nSNOWFIELDS', '#3d5a72'],
  ];
  ctx.textAlign = 'center';
  for (const [wx, wy, label, col] of regionLabels) {
    ctx.font = 'bold 25px Georgia, serif';
    const lines = label.split('\n');
    lines.forEach((line, i) => {
      const ly = sy(wy) + (i - (lines.length - 1) / 2) * 28;
      ctx.fillStyle = 'rgba(30,40,34,0.35)';
      ctx.fillText(line, sx(wx) + 2, ly + 2);
      ctx.fillStyle = col;
      ctx.fillText(line, sx(wx), ly);
    });
  }
  ctx.fillStyle = 'rgba(46,90,120,0.9)';
  ctx.font = 'italic bold 19px Georgia, serif';
  // west end of the ice, clear of the Frost Beacon label to the east
  ctx.fillText('Frostmere Lake', sx(3720), sy(760));
  ctx.fillText('the Whisper River', sx(2120), sy(1040));
  drawMapIcons(ctx, S, sx, sy, 1.35, true);
  // hero, vehicle and the gold route to the objective
  if (!S.vehicle.riding) {
    ctx.fillStyle = '#e86a2a';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx(S.vehicle.x), sy(S.vehicle.y), 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  const { step, target } = currentObjective(S);
  if (target) {
    ctx.strokeStyle = '#ffb81e';
    ctx.lineWidth = 5;
    ctx.setLineDash([13, 10]);
    ctx.lineDashOffset = -S.time * 40;
    ctx.beginPath();
    ctx.moveTo(sx(S.player.x), sy(S.player.y));
    ctx.lineTo(sx(target.x), sy(target.y));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([13, 10]);
    ctx.lineDashOffset = -S.time * 40;
    ctx.beginPath();
    ctx.moveTo(sx(S.player.x), sy(S.player.y));
    ctx.lineTo(sx(target.x), sy(target.y));
    ctx.stroke();
    ctx.setLineDash([]);
    drawQuestStar(ctx, sx(target.x), sy(target.y), 17 + Math.sin(S.time * 4) * 2.4);
  }
  drawPlayerArrow(ctx, sx(S.player.x), sy(S.player.y), S.player.face, 14);
  ctx.restore();
  ctx.strokeStyle = '#8a6a3c';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 12); ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Map of Embervale', mx + 6, 42);
  // legend panel
  const lx = mx + mw + 34, ly = my;
  panel(ctx, lx, ly, 238, 600, 16);
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('LEGEND', lx + 20, ly + 36);
  const legend = [
    ['star', 'Quest objective'],
    ['route', 'Quest route'],
    ['arrow', 'You are here'],
    ['flame', 'Beacon (lit / dark)'],
    ['house', 'Village & market'],
    ['sail', 'Sail-cart'],
  ];
  legend.forEach(([kind, label], i) => {
    const y = ly + 76 + i * 40;
    if (kind === 'star') drawQuestStar(ctx, lx + 32, y - 6, 11);
    if (kind === 'route') {
      ctx.strokeStyle = '#ffb81e';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(lx + 16, y - 6); ctx.lineTo(lx + 48, y - 6); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (kind === 'arrow') drawPlayerArrow(ctx, lx + 32, y - 6, -0.6, 11);
    if (kind === 'flame') {
      ctx.fillStyle = '#f2701e';
      ctx.beginPath();
      ctx.moveTo(lx + 26, y - 18);
      ctx.quadraticCurveTo(lx + 36, y - 6, lx + 32, y + 2);
      ctx.lineTo(lx + 20, y + 2);
      ctx.quadraticCurveTo(lx + 16, y - 6, lx + 26, y - 18);
      ctx.fill();
      ctx.fillStyle = '#5a6a75';
      ctx.beginPath();
      ctx.moveTo(lx + 44, y - 18);
      ctx.quadraticCurveTo(lx + 54, y - 6, lx + 50, y + 2);
      ctx.lineTo(lx + 38, y + 2);
      ctx.quadraticCurveTo(lx + 34, y - 6, lx + 44, y - 18);
      ctx.fill();
    }
    if (kind === 'house') {
      ctx.fillStyle = '#b3552f';
      ctx.beginPath();
      ctx.moveTo(lx + 18, y - 4); ctx.lineTo(lx + 32, y - 18); ctx.lineTo(lx + 46, y - 4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f0dfc0';
      ctx.fillRect(lx + 23, y - 4, 18, 10);
    }
    if (kind === 'sail') {
      ctx.fillStyle = '#e86a2a';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(lx + 32, y - 6, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#f6ecd4';
    ctx.font = '15.5px Georgia, serif';
    ctx.fillText(label, lx + 62, y);
  });
  const { step: qStep } = currentObjective(S);
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('CURRENT QUEST', lx + 20, ly + 348);
  ctx.fillStyle = '#f6ecd4';
  ctx.font = 'bold 17px Georgia, serif';
  wrapText(ctx, qStep.title, 198).forEach((line, i) => ctx.fillText(line, lx + 20, ly + 376 + i * 22));
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#d8e6da';
  wrapText(ctx, qStep.text, 198).forEach((line, i) => ctx.fillText(line, lx + 20, ly + 432 + i * 21));
  ctx.fillStyle = '#a8d8c8';
  ctx.font = '14.5px Georgia, serif';
  sideTaskLines(S).forEach((line, i) => {
    wrapText(ctx, `◇ ${line}`, 198).forEach((sub, j) => {
      ctx.fillText(sub, lx + 20, ly + 512 + i * 42 + j * 19);
    });
  });
  ctx.fillStyle = '#f6ecd4';
  ctx.font = '600 14.5px Georgia, serif';
  ctx.fillText('M / Esc — close map', lx + 20, ly + 574);
  void step;
}

export function drawDialogueBox(ctx, S) {
  const d = S.dialogue;
  if (!d) return;
  const bx = 190, by = 720 - 176, bw = 900, bh = 140;
  ctx.fillStyle = 'rgba(246,236,212,0.97)';
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 16); ctx.fill();
  ctx.strokeStyle = '#8a5f36';
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.fillStyle = '#c94f38';
  ctx.beginPath(); ctx.roundRect(bx + 22, by - 17, ctx.measureText(d.name).width + 96, 34, 10); ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(d.name, bx + 38, by + 6);
  const shown = d.pages[d.page].slice(0, Math.floor(d.chars));
  ctx.fillStyle = '#3d2c1a';
  ctx.font = '20px Georgia, serif';
  wrapText(ctx, shown, bw - 64).slice(0, 3).forEach((line, i) => {
    ctx.fillText(line, bx + 32, by + 52 + i * 28);
  });
  const done = d.chars >= d.pages[d.page].length;
  ctx.fillStyle = '#8a5f36';
  ctx.font = '600 15px Georgia, serif';
  ctx.textAlign = 'right';
  const label = done
    ? (d.page + 1 < d.pages.length ? 'E / Click — more ▸' : 'E / Click — close ▸')
    : 'E / Click — skip ▸';
  ctx.fillText(label, bx + bw - 26, by + bh - 18);
  ctx.textAlign = 'left';
}

export function drawBanner(ctx, S) {
  if (!S.banner || S.banner.t <= 0) return;
  const a = Math.min(1, S.banner.t / 0.5, (S.banner.total - S.banner.t) / 0.4 + 0.2);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.textAlign = 'center';
  if (!S.banner.sub) {
    // compact region nameplate: labels the place without hiding it
    ctx.font = 'bold 27px Georgia, serif';
    const w = ctx.measureText(S.banner.title).width + 56;
    ctx.fillStyle = 'rgba(20,28,36,0.62)';
    ctx.beginPath(); ctx.roundRect(640 - w / 2, 66, w, 44, 22); ctx.fill();
    ctx.strokeStyle = 'rgba(242,193,78,0.8)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(S.banner.title, 640, 96);
    ctx.restore();
    ctx.textAlign = 'left';
    return;
  }
  ctx.font = 'bold 40px Georgia, serif';
  const title = S.banner.title;
  ctx.fillStyle = 'rgba(20,28,36,0.58)';
  const w = Math.max(ctx.measureText(title).width, 380) + 84;
  ctx.beginPath(); ctx.roundRect(640 - w / 2, 74, w, S.banner.sub ? 98 : 68, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.75)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(title, 640, 122);
  if (S.banner.sub) {
    ctx.font = '600 17.5px Georgia, serif';
    ctx.fillStyle = '#f6ecd4';
    wrapText(ctx, S.banner.sub, w - 64).slice(0, 2).forEach((line, i) => {
      ctx.fillText(line, 640, 150 + i * 21);
    });
  }
  ctx.restore();
  ctx.textAlign = 'left';
}

// Parchment title ribbon for the cover pose: the game's name, drawn by
// the game itself, framed by two little beacon flames.
export function drawCoverTitlePlate(ctx) {
  const label = 'EMBERVALE — The Three Beacons';
  ctx.font = 'bold 33px Georgia, serif';
  const w = ctx.measureText(label).width + 128;
  const x = 640 - w / 2, y = 14, h = 66;
  // ribbon tails tucked behind the plate
  ctx.fillStyle = '#c9a86a';
  for (const side of [-1, 1]) {
    const tx = side < 0 ? x + 6 : x + w - 6;
    ctx.beginPath();
    ctx.moveTo(tx, y + 14);
    ctx.lineTo(tx + side * 34, y + 24);
    ctx.lineTo(tx + side * 24, y + h / 2);
    ctx.lineTo(tx + side * 34, y + h - 10);
    ctx.lineTo(tx, y + h - 14);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a6a3c';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#f8efD6');
  grad.addColorStop(0.55, '#f0dfb8');
  grad.addColorStop(1, '#e2cb96');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#8a6a3c';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(138,106,60,0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x + 7, y + 7, w - 14, h - 14, 10); ctx.stroke();
  // beacon flames at both ends of the ribbon
  for (const fx of [x + 38, x + w - 38]) {
    ctx.fillStyle = '#f2701e';
    ctx.beginPath();
    ctx.moveTo(fx, y + 12);
    ctx.quadraticCurveTo(fx + 11, y + 30, fx + 6, y + 42);
    ctx.quadraticCurveTo(fx, y + 48, fx - 6, y + 42);
    ctx.quadraticCurveTo(fx - 11, y + 30, fx, y + 12);
    ctx.fill();
    ctx.fillStyle = '#ffd95e';
    ctx.beginPath(); ctx.ellipse(fx, y + 38, 3.6, 6, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,250,230,0.65)';
  ctx.fillText(label, 640, y + 45);
  ctx.fillStyle = '#5a3a16';
  ctx.fillText(label, 640, y + 43);
  ctx.textAlign = 'left';
}

export function drawToasts(ctx, S) {
  ctx.textAlign = 'center';
  S.toasts.forEach((toast, i) => {
    const y = 720 - 118 - i * 42;
    ctx.font = '600 17px Georgia, serif';
    const w = ctx.measureText(toast.text).width + 44;
    ctx.save();
    ctx.globalAlpha = Math.min(1, toast.t / 0.4);
    panel(ctx, 640 - w / 2, y - 24, w, 36, 18);
    ctx.fillStyle = '#f6ecd4';
    ctx.fillText(toast.text, 640, y);
    ctx.restore();
  });
  ctx.textAlign = 'left';
}

export function drawInteractPrompt(ctx, S) {
  if (!S.prompt || S.dialogue || S.shopOpen || S.mapOpen) return;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  const label = `E — ${S.prompt}`;
  const w = ctx.measureText(label).width + 40;
  const y = 720 - 196;
  panel(ctx, 640 - w / 2, y - 25, w, 38, 19);
  ctx.fillStyle = '#ffd95e';
  ctx.fillText(label, 640, y);
  ctx.textAlign = 'left';
}

export function drawObjectiveArrow(ctx, S) {
  const { target } = currentObjective(S);
  if (!target || S.interior || S.mode !== 'play') return;
  const dx = target.x - S.player.x, dy = target.y - S.player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 420) return;
  const angle = Math.atan2(dy, dx);
  const ax = 640 + Math.cos(angle) * 300;
  const ay = 360 + Math.sin(angle) * 210;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(255,201,62,0.92)';
  ctx.strokeStyle = 'rgba(140,90,14,0.9)';
  ctx.lineWidth = 2;
  const bob = Math.sin(S.time * 4) * 3;
  ctx.beginPath();
  ctx.moveTo(20 + bob, 0);
  ctx.lineTo(-8 + bob, 11);
  ctx.lineTo(-3 + bob, 0);
  ctx.lineTo(-8 + bob, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(`${target.label} ${Math.round(dist / 10)}m`, ax, ay + 30);
  ctx.textAlign = 'left';
}

export function drawTitleScreen(ctx, S, mouse) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, 'rgba(16,26,40,0.34)');
  grad.addColorStop(0.55, 'rgba(16,26,40,0.12)');
  grad.addColorStop(1, 'rgba(16,26,40,0.62)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.fillStyle = 'rgba(30,40,30,0.55)';
  ctx.fillText('EMBERVALE', 643, 163);
  const titleGrad = ctx.createLinearGradient(0, 80, 0, 170);
  titleGrad.addColorStop(0, '#ffe98a');
  titleGrad.addColorStop(0.55, '#f2b93c');
  titleGrad.addColorStop(1, '#e86a2a');
  ctx.fillStyle = titleGrad;
  ctx.fillText('EMBERVALE', 640, 158);
  ctx.font = 'italic 600 31px Georgia, serif';
  ctx.fillStyle = '#fff6e0';
  ctx.fillText('— The Three Beacons —', 640, 206);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#f6ecd4';
  ctx.fillText('An open-world adventure: four regions, one road web, three dark beacons to relight.', 640, 244);
  ctx.fillText('Walk it, sail-cart it, cross the frozen lake — the vale is yours in any order.', 640, 272);
  const buttons = titleButtons(S);
  for (const b of buttons) {
    const hover = mouse.x > b.x && mouse.x < b.x + b.w && mouse.y > b.y && mouse.y < b.y + b.h;
    ctx.fillStyle = hover ? '#e86a2a' : 'rgba(34,48,62,0.88)';
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 14); ctx.fill();
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = hover ? 3.4 : 2.2;
    ctx.stroke();
    ctx.fillStyle = '#fff6e0';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 8);
  }
  panel(ctx, 340, 560, 600, 118, 16);
  ctx.fillStyle = '#f6ecd4';
  ctx.font = '600 16.5px Georgia, serif';
  const lines = [
    'WASD / Arrows — move      SHIFT — sprint      E — talk & use',
    'Mouse aim + Click (or J) — sword      M — map      H — help',
    'P — pause      N — mute      Explore freely; the gold marker guides the quest.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 598 + i * 27));
  ctx.textAlign = 'left';
}

export function titleButtons(S) {
  const buttons = [{ id: 'start', label: S.hasSave ? '▶  New Journey' : '▶  Begin the Journey', x: 490, y: 316, w: 300, h: 58 }];
  if (S.hasSave) buttons.push({ id: 'continue', label: '↻  Continue Saved Journey', x: 460, y: 390, w: 360, h: 58 });
  return buttons;
}

export function drawHelpOverlay(ctx) {
  ctx.fillStyle = 'rgba(14,20,28,0.66)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 330, 78, 620, 564, 20);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('How to Play Embervale', 640, 134);
  ctx.textAlign = 'left';
  const rows = [
    ['WASD / Arrow keys', 'Walk the vale in any direction'],
    ['SHIFT', 'Sprint (stamina) / sail-cart gust'],
    ['E', 'Talk, open, board, light, ring — use things'],
    ['Mouse + Click / J / Space', 'Swing your sword toward the mouse'],
    ['M', 'Full map of Embervale (click minimap too)'],
    ['H', 'This help screen'],
    ['P / Esc', 'Pause'],
    ['N', 'Mute / unmute music & sound'],
    ['R', 'Restart from death / victory screens'],
  ];
  rows.forEach(([key, desc], i) => {
    const y = 182 + i * 38;
    ctx.fillStyle = '#ffd95e';
    ctx.font = 'bold 17.5px Georgia, serif';
    ctx.fillText(key, 386, y);
    ctx.fillStyle = '#f6ecd4';
    ctx.font = '17px Georgia, serif';
    ctx.fillText(desc, 640, y);
  });
  ctx.fillStyle = '#cfe3d8';
  ctx.font = '16.5px Georgia, serif';
  const tips = [
    'Follow the gold route on the map for the main quest — or wander:',
    'chests, glowcaps, lost sheep and secret places reward the curious.',
    'Sun Shards buy gear at Bram’s market stall in the village.',
    'Swim slowly, slide on lake ice, and mind slimes, scorpions and wisps.',
  ];
  tips.forEach((line, i) => ctx.fillText(line, 386, 540 + i * 25));
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2c14e';
  ctx.font = '600 16px Georgia, serif';
  ctx.fillText('H / Esc / Click — close', 640, 624);
  ctx.textAlign = 'left';
}

export function drawPauseOverlay(ctx, S) {
  ctx.fillStyle = 'rgba(14,20,28,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 440, 196, 400, 328, 20);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText('Paused', 640, 272);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#f6ecd4';
  const { step } = currentObjective(S);
  ctx.fillText(`Quest: ${step.title}`, 640, 316);
  ctx.fillText(`Sun Shards: ${S.shards}   ·   Discoveries: ${S.discoveries}/4`, 640, 348);
  ctx.fillText(`Beacons lit: ${Object.values(S.beaconsLit).filter(Boolean).length}/3`, 640, 380);
  ctx.fillStyle = '#f2c14e';
  ctx.font = '600 17px Georgia, serif';
  ctx.fillText('P / Esc — resume      H — help      N — mute', 640, 448);
  ctx.fillText('Progress saves automatically.', 640, 482);
  ctx.textAlign = 'left';
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function drawDeathScreen(ctx, S) {
  ctx.fillStyle = 'rgba(40,14,14,0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.font = 'bold 72px Georgia, serif';
  ctx.fillStyle = '#f2b8a8';
  ctx.fillText('The Vale Goes Dark…', 640, 262);
  ctx.font = '21px Georgia, serif';
  ctx.fillStyle = '#f6ecd4';
  ctx.fillText('You wake in Ember Village, bruised but breathing. Some shards spilled on the road.', 640, 312);
  ctx.fillText(`Quest kept: ${currentObjective(S).step.title} · Shards: ${S.shards}`, 640, 348);
  ctx.fillStyle = '#ffd95e';
  ctx.font = 'bold 23px Georgia, serif';
  ctx.fillText('Press R or Click — rise again in the village', 640, 424);
  ctx.textAlign = 'left';
}

export function drawWinScreen(ctx, S) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, 'rgba(30,26,52,0.28)');
  grad.addColorStop(1, 'rgba(30,26,52,0.66)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
  // panel hugs the left so the shrine, bell and lit frost beacon stay visible
  panel(ctx, 64, 104, 592, 512, 22);
  ctx.textAlign = 'center';
  ctx.font = 'bold 50px Georgia, serif';
  const titleGrad = ctx.createLinearGradient(0, 130, 0, 190);
  titleGrad.addColorStop(0, '#ffe98a');
  titleGrad.addColorStop(1, '#e86a2a');
  ctx.fillStyle = titleGrad;
  ctx.fillText('The Three Beacons Burn!', 360, 186);
  ctx.font = 'italic 600 19.5px Georgia, serif';
  ctx.fillStyle = '#f6ecd4';
  ctx.fillText('The bell rolls over meadow, canyon and frost —', 360, 222);
  ctx.fillText('Embervale is lit again.', 360, 248);
  const lit = Object.values(S.beaconsLit).filter(Boolean).length;
  const stats = [
    ['Journey time', formatTime(S.playTime)],
    ['Sun Shards gathered', String(S.shardsCollected)],
    ['Secret places found', `${S.discoveries} / 4`],
    ['Side tasks completed', `${S.sideDone} / 4`],
    ['Foes defeated', String(S.foesDefeated)],
    ['Beacons lit', `${lit} / 3`],
  ];
  stats.forEach(([label, value], i) => {
    const y = 298 + i * 40;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cfe3d8';
    ctx.font = '19px Georgia, serif';
    ctx.fillText(label, 152, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd95e';
    ctx.font = 'bold 21px Georgia, serif';
    ctx.fillText(value, 588, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f6ecd4';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Click — keep exploring the lit vale', 360, 556);
  ctx.font = '600 17px Georgia, serif';
  ctx.fillStyle = '#cfe3d8';
  ctx.fillText('R — begin a new journey', 360, 588);
  ctx.textAlign = 'left';
}
