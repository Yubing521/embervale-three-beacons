// character-art.js — every living thing drawn from shapes: the hero with
// her ember scarf and sword, villagers, foes, sheep, chickens and birds.

export function drawShadow(ctx, x, y, rx, ry = rx * 0.36) {
  ctx.fillStyle = 'rgba(30,40,30,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// The hero: teal cloak, ember-orange scarf, sword arm aimed by the mouse.
export function drawHero(ctx, p, time) {
  ctx.save();
  ctx.translate(p.x, p.y + 16);
  ctx.scale(1.18, 1.18);
  ctx.translate(-p.x, -(p.y + 16));
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 3.4 : Math.sin(time * 2.2) * 0.8;
  const x = p.x, y = p.y - bob;
  drawShadow(ctx, p.x, p.y + 17, 19);
  if (p.hurtFlash > 0 && Math.floor(time * 18) % 2 === 0) ctx.globalAlpha = 0.45;
  // boots
  const step = p.moving ? Math.sin(p.walkPhase) * 8 : 0;
  ctx.fillStyle = '#5a3d24';
  ctx.beginPath(); ctx.ellipse(x - 7 + step * 0.4, p.y + 15, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 7 - step * 0.4, p.y + 15, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
  // cloak body
  const cloakGrad = ctx.createLinearGradient(x, y - 22, x, y + 18);
  cloakGrad.addColorStop(0, '#2f7f7a');
  cloakGrad.addColorStop(1, '#1e5a58');
  ctx.fillStyle = cloakGrad;
  ctx.beginPath();
  ctx.moveTo(x - 15, y + 16);
  ctx.quadraticCurveTo(x - 17, y - 12, x - 8, y - 20);
  ctx.lineTo(x + 8, y - 20);
  ctx.quadraticCurveTo(x + 17, y - 12, x + 15, y + 16);
  ctx.quadraticCurveTo(x, y + 21, x - 15, y + 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,44,42,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // belt and satchel
  ctx.fillStyle = '#7a5228';
  ctx.fillRect(x - 12, y + 4, 24, 5);
  ctx.fillStyle = '#a5713a';
  roundRectPath(ctx, x + 7, y + 7, 11, 10, 3); ctx.fill();
  // head
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(x, y - 30, 13, 0, Math.PI * 2); ctx.fill();
  // hair cap and bun
  ctx.fillStyle = '#4a2c17';
  ctx.beginPath(); ctx.arc(x, y - 34, 13, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 9, y - 43, 6, 0, Math.PI * 2); ctx.fill();
  // face toward facing
  const fx = Math.cos(p.face) * 4, fy = Math.sin(p.face) * 2;
  ctx.fillStyle = '#33231a';
  ctx.beginPath(); ctx.arc(x - 4.5 + fx, y - 29 + fy, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 4.5 + fx, y - 29 + fy, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a5643c';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x + fx, y - 25 + fy, 3.4, 0.25, Math.PI - 0.25); ctx.stroke();
  // ember scarf, flowing opposite the run
  const sway = Math.sin(time * 5 + p.walkPhase) * 3;
  ctx.fillStyle = '#e86a2a';
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 19);
  ctx.quadraticCurveTo(x - 26 - p.vx * 0.05, y - 12 + sway, x - 30 - p.vx * 0.07, y - 2 + sway);
  ctx.quadraticCurveTo(x - 16, y - 6, x - 9, y - 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f28a3c';
  roundRectPath(ctx, x - 11, y - 22, 22, 8, 4); ctx.fill();
  // sword arm: swings in an arc toward the aim when attacking
  const swing = p.swingT > 0 ? (1 - p.swingT / 0.22) : 0;
  const armAngle = p.swingT > 0
    ? p.aim - 1.9 + swing * 3.4
    : p.face + 0.7 + Math.sin(time * 2.2) * 0.06;
  const handX = x + Math.cos(armAngle) * 17, handY = y - 6 + Math.sin(armAngle) * 13;
  ctx.strokeStyle = '#2f7f7a';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 6, y - 10); ctx.lineTo(handX, handY); ctx.stroke();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(handX, handY, 4.6, 0, Math.PI * 2); ctx.fill();
  const bladeLen = p.bladeUpgraded ? 40 : 33;
  const tipX = handX + Math.cos(armAngle) * bladeLen, tipY = handY + Math.sin(armAngle) * bladeLen;
  ctx.strokeStyle = p.bladeUpgraded ? '#ffb84d' : '#dfe6ec';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(tipX, tipY); ctx.stroke();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(handX - Math.cos(armAngle + Math.PI / 2) * 6, handY - Math.sin(armAngle + Math.PI / 2) * 6);
  ctx.lineTo(handX + Math.cos(armAngle + Math.PI / 2) * 6, handY + Math.sin(armAngle + Math.PI / 2) * 6);
  ctx.stroke();
  if (p.swingT > 0) {
    ctx.strokeStyle = 'rgba(255,236,190,0.75)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(x, y - 8, 46, p.aim - 1.9, p.aim - 1.9 + swing * 3.4);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// A villager: cloak colour, hat and size come from their definition.
export function drawVillager(ctx, npc, time) {
  ctx.save();
  ctx.translate(npc.x, npc.y + 15);
  ctx.scale(1.12, 1.12);
  ctx.translate(-npc.x, -(npc.y + 15));
  const s = npc.small ? 0.74 : 1;
  const bob = npc.moving ? Math.abs(Math.sin(npc.walkPhase)) * 2.6 : Math.sin(time * 2 + npc.x) * 0.7;
  const x = npc.x, y = npc.y - bob;
  drawShadow(ctx, npc.x, npc.y + 15 * s, 16 * s);
  ctx.fillStyle = npc.cloak;
  ctx.beginPath();
  ctx.moveTo(x - 14 * s, y + 15 * s);
  ctx.quadraticCurveTo(x - 16 * s, y - 12 * s, x - 7 * s, y - 19 * s);
  ctx.lineTo(x + 7 * s, y - 19 * s);
  ctx.quadraticCurveTo(x + 16 * s, y - 12 * s, x + 14 * s, y + 15 * s);
  ctx.quadraticCurveTo(x, y + 20 * s, x - 14 * s, y + 15 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,26,20,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x - 11 * s, y + 2 * s, 22 * s, 4 * s);
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(x, y - 28 * s, 12 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = npc.hair;
  ctx.beginPath(); ctx.arc(x, y - 32 * s, 12 * s, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  if (npc.hat === 'bun') { ctx.beginPath(); ctx.arc(x, y - 43 * s, 6 * s, 0, Math.PI * 2); ctx.fill(); }
  if (npc.hat === 'cap') {
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath(); ctx.ellipse(x, y - 37 * s, 14 * s, 6 * s, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - 15 * s, y - 38 * s, 30 * s, 3.4 * s);
  }
  if (npc.hat === 'scarf' || npc.hat === 'hood') {
    ctx.fillStyle = npc.hat === 'hood' ? npc.cloak : '#e8dcc0';
    ctx.beginPath(); ctx.arc(x, y - 30 * s, 14.5 * s, Math.PI * 0.85, Math.PI * 2.15); ctx.fill();
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath(); ctx.arc(x, y - 27 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
  }
  const fx = Math.cos(npc.face) * 3.4;
  ctx.fillStyle = '#33231a';
  ctx.beginPath(); ctx.arc(x - 4 * s + fx, y - 27 * s, 1.6 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 4 * s + fx, y - 27 * s, 1.6 * s, 0, Math.PI * 2); ctx.fill();
  // name plate so screenshots read who is who
  ctx.font = '600 13px Georgia, serif';
  ctx.textAlign = 'center';
  const label = npc.name;
  const w = ctx.measureText(label).width + 14;
  ctx.fillStyle = 'rgba(24,30,38,0.62)';
  roundRectPath(ctx, x - w / 2, y - 66 * s, w, 19, 9); ctx.fill();
  ctx.fillStyle = '#f6ecd4';
  ctx.fillText(label, x, y - 52 * s);
  if (npc.questMark) {
    const bounce = Math.sin(time * 4) * 3;
    ctx.fillStyle = '#f2c14e';
    ctx.strokeStyle = '#8a5a14';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y - 82 * s + bounce, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5a3a08';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(npc.questMark, x, y - 77 * s + bounce);
  }
  ctx.restore();
}

export function drawSlime(ctx, foe, time) {
  const squash = 1 + Math.sin(time * 7 + foe.seed) * 0.14;
  drawShadow(ctx, foe.x, foe.y + 13, 22);
  const g = ctx.createRadialGradient(foe.x - 8, foe.y - 16, 4, foe.x, foe.y, 30);
  g.addColorStop(0, '#a8e063');
  g.addColorStop(1, '#4d9440');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(foe.x, foe.y, 24 * squash, 20 / squash, 0, Math.PI, Math.PI * 2);
  ctx.quadraticCurveTo(foe.x + 24 * squash, foe.y + 13, foe.x, foe.y + 13);
  ctx.quadraticCurveTo(foe.x - 24 * squash, foe.y + 13, foe.x - 24 * squash, foe.y);
  ctx.fill();
  ctx.strokeStyle = 'rgba(38,84,32,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#21331c';
  ctx.beginPath(); ctx.arc(foe.x - 8, foe.y - 6, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(foe.x + 8, foe.y - 6, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#21331c';
  ctx.beginPath(); ctx.arc(foe.x, foe.y + 1, 6, 0.3, Math.PI - 0.3); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(foe.x - 11, foe.y - 13, 6, 3.4, -0.6, 0, Math.PI * 2); ctx.fill();
}

export function drawScorpion(ctx, foe, time) {
  const a = foe.face;
  const wig = Math.sin(time * 10 + foe.seed) * 2;
  drawShadow(ctx, foe.x, foe.y + 12, 26);
  ctx.save();
  ctx.translate(foe.x, foe.y);
  ctx.rotate(a);
  ctx.strokeStyle = '#8a4a1e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(i * 9, 6); ctx.lineTo(i * 11 - 4, 20 + wig * (i % 2 ? 1 : -1)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i * 9, -6); ctx.lineTo(i * 11 - 4, -20 - wig * (i % 2 ? 1 : -1)); ctx.stroke();
  }
  // tail curling over the back with a stinger
  ctx.strokeStyle = '#a55a24';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.quadraticCurveTo(-38, -6, -34, -24);
  ctx.quadraticCurveTo(-32, -36, -18, -36);
  ctx.stroke();
  ctx.fillStyle = '#5a2e10';
  ctx.beginPath();
  ctx.moveTo(-18, -42); ctx.lineTo(-10, -32); ctx.lineTo(-24, -30); ctx.closePath(); ctx.fill();
  // body segments
  const g = ctx.createLinearGradient(0, -14, 0, 14);
  g.addColorStop(0, '#d9832e');
  g.addColorStop(1, '#9a5518');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, 0, 24, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,46,16,0.65)';
  ctx.lineWidth = 2;
  for (const sx of [-12, -2, 8]) {
    ctx.beginPath(); ctx.ellipse(sx, 0, 5, 13, 0, -1.2, 1.2); ctx.stroke();
  }
  // claws
  ctx.fillStyle = '#b56a22';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(28, side * 15, 11, 7, side * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a4a1e';
    ctx.beginPath(); ctx.ellipse(36, side * 18, 6, 3.6, side * 0.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b56a22';
  }
  ctx.fillStyle = '#2c1808';
  ctx.beginPath(); ctx.arc(17, -5, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(17, 5, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawWisp(ctx, foe, time) {
  const hover = Math.sin(time * 3.2 + foe.seed) * 6;
  drawShadow(ctx, foe.x, foe.y + 20, 15);
  const g = ctx.createRadialGradient(foe.x, foe.y + hover, 2, foe.x, foe.y + hover, 30);
  g.addColorStop(0, 'rgba(220,246,255,0.95)');
  g.addColorStop(0.45, 'rgba(120,200,240,0.75)');
  g.addColorStop(1, 'rgba(80,140,220,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(foe.x, foe.y + hover, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#eaf7ff';
  ctx.beginPath();
  ctx.moveTo(foe.x, foe.y + hover - 20);
  ctx.quadraticCurveTo(foe.x + 13, foe.y + hover - 2, foe.x + 8, foe.y + hover + 12);
  ctx.quadraticCurveTo(foe.x + 3, foe.y + hover + 5, foe.x, foe.y + hover + 16);
  ctx.quadraticCurveTo(foe.x - 4, foe.y + hover + 5, foe.x - 8, foe.y + hover + 12);
  ctx.quadraticCurveTo(foe.x - 13, foe.y + hover - 2, foe.x, foe.y + hover - 20);
  ctx.fill();
  ctx.fillStyle = '#1c3a5a';
  ctx.beginPath(); ctx.arc(foe.x - 4.5, foe.y + hover - 2, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(foe.x + 4.5, foe.y + hover - 2, 2.4, 0, Math.PI * 2); ctx.fill();
}

export function drawFoeHealthBar(ctx, foe) {
  if (foe.hp >= foe.maxHp) return;
  const w = 44;
  ctx.fillStyle = 'rgba(20,24,30,0.65)';
  roundRectPath(ctx, foe.x - w / 2, foe.y - 46, w, 7, 3); ctx.fill();
  ctx.fillStyle = '#e85a4a';
  roundRectPath(ctx, foe.x - w / 2 + 1, foe.y - 45, (w - 2) * Math.max(0, foe.hp / foe.maxHp), 5, 2); ctx.fill();
}

export function drawSheep(ctx, sheep, time) {
  const bob = sheep.moving ? Math.abs(Math.sin(sheep.walkPhase)) * 2 : 0;
  const flip = Math.cos(sheep.face) < 0 ? -1 : 1;
  drawShadow(ctx, sheep.x, sheep.y + 12, 20);
  ctx.save();
  ctx.translate(sheep.x, sheep.y - bob);
  ctx.scale(flip, 1);
  ctx.fillStyle = '#6b5138';
  ctx.fillRect(-13, 6, 5, 10); ctx.fillRect(9, 6, 5, 10);
  ctx.fillStyle = '#f4efe2';
  for (const [cx, cy, r] of [[-14, -2, 13], [0, -8, 16], [14, -2, 13], [0, 3, 15], [-8, -13, 11], [9, -13, 11]]) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#4a3826';
  ctx.beginPath(); ctx.ellipse(24, -4, 8, 6.4, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(26, -6, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#33231a';
  ctx.beginPath(); ctx.arc(26.6, -6, 1.2, 0, Math.PI * 2); ctx.fill();
  if (sheep.lost) {
    ctx.fillStyle = '#f2c14e';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, -34 + Math.sin(time * 4) * 2.4);
  }
  ctx.restore();
}

export function drawChicken(ctx, bird, time) {
  const peck = Math.max(0, Math.sin(time * 2.4 + bird.seed)) ** 6 * 6;
  drawShadow(ctx, bird.x, bird.y + 7, 10);
  ctx.fillStyle = '#faf6ea';
  ctx.beginPath(); ctx.ellipse(bird.x, bird.y, 11, 8.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(bird.x + 9, bird.y - 6 + peck, 5.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e85a4a';
  ctx.beginPath(); ctx.arc(bird.x + 9, bird.y - 11 + peck, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2a63c';
  ctx.beginPath();
  ctx.moveTo(bird.x + 14, bird.y - 6 + peck);
  ctx.lineTo(bird.x + 19, bird.y - 4 + peck);
  ctx.lineTo(bird.x + 14, bird.y - 2 + peck);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e3d9c2';
  ctx.beginPath(); ctx.ellipse(bird.x - 11, bird.y - 4, 6, 3.6, -0.7, 0, Math.PI * 2); ctx.fill();
}

export function drawButterfly(ctx, b, time) {
  const flap = Math.abs(Math.sin(time * 16 + b.seed)) * 0.9 + 0.15;
  ctx.save();
  ctx.translate(b.x, b.y + Math.sin(time * 3 + b.seed) * 4);
  ctx.fillStyle = b.color;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 6 * flap, -2, 7 * flap, 4.6, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(side * 5 * flap, 4, 5.4 * flap, 3.6, side * -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3a2c1c';
  ctx.beginPath(); ctx.ellipse(0, 1, 2, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawBirdFlock(ctx, bird, time) {
  const flap = Math.sin(time * 9 + bird.seed) * 7;
  ctx.strokeStyle = 'rgba(40,52,66,0.85)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bird.x - 13, bird.y - flap);
  ctx.quadraticCurveTo(bird.x - 5, bird.y + 3, bird.x, bird.y);
  ctx.quadraticCurveTo(bird.x + 5, bird.y + 3, bird.x + 13, bird.y - flap);
  ctx.stroke();
}
