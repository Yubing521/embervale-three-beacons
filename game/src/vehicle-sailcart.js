// vehicle-sailcart.js — Old Tam's sail-cart: a little boat on wheels with
// a striped sail, the fast way across Embervale's road network.

import { drawShadow } from './character-art.js';

export function makeSailCart() {
  return {
    x: 2336, y: 3246, angle: -2.75, speed: 0, riding: false, sailFlutter: 0,
  };
}

export function boardSailCart(S) {
  const cart = S.vehicle;
  cart.riding = true;
  S.player.x = cart.x;
  S.player.y = cart.y;
  S.sfx.door();
  S.toast('Aboard the sail-cart! WASD to drive, SHIFT for a gust, E to hop off.');
}

export function leaveSailCart(S) {
  const cart = S.vehicle;
  cart.riding = false;
  cart.speed = 0;
  S.player.x = cart.x + Math.cos(cart.angle + Math.PI / 2) * 52;
  S.player.y = cart.y + Math.sin(cart.angle + Math.PI / 2) * 52;
  S.player.vx = 0;
  S.player.vy = 0;
  S.sfx.door();
}

// Driving: the cart turns toward the held direction and gathers speed;
// roads and ice are quick, rough ground drags, deep water refuses.
export function updateSailCart(S, dt, input, groundKind) {
  const cart = S.vehicle;
  if (!cart.riding) return;
  const wantAngle = input.moving ? Math.atan2(input.dy, input.dx) : cart.angle;
  let diff = wantAngle - cart.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turnRate = 3.6 * dt * (0.45 + Math.min(1, Math.abs(cart.speed) / 260));
  cart.angle += Math.max(-turnRate, Math.min(turnRate, diff));
  const topSpeed = groundKind === 'road' ? 470 : groundKind === 'ice' ? 520 : 330;
  const gust = input.sprint && S.player.stamina > 0 ? 1.32 : 1;
  if (input.sprint && input.moving) S.player.stamina = Math.max(0, S.player.stamina - dt * 0.4);
  const target = input.moving ? topSpeed * gust * Math.max(0.45, Math.cos(diff)) : 0;
  const accel = groundKind === 'ice' ? 150 : 430;
  if (cart.speed < target) cart.speed = Math.min(target, cart.speed + accel * dt);
  else cart.speed = Math.max(target, cart.speed - (groundKind === 'ice' ? 60 : 420) * dt);
  cart.sailFlutter += dt * (2 + Math.abs(cart.speed) * 0.02);
  const nx = cart.x + Math.cos(cart.angle) * cart.speed * dt;
  const ny = cart.y + Math.sin(cart.angle) * cart.speed * dt;
  return { nx, ny };
}

export function drawSailCart(ctx, cart, time, heroAboard) {
  const { x, y, angle } = cart;
  drawShadow(ctx, x + 10, y + 22, 58, 18);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // wheels with spokes
  for (const [wx, wy] of [[-30, -30], [-30, 30], [34, -27], [34, 27]]) {
    ctx.fillStyle = '#5a3d24';
    ctx.beginPath(); ctx.arc(wx, wy, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 2.6;
    const spin = time * cart.speed * 0.04;
    for (let i = 0; i < 3; i++) {
      const a = spin + i * Math.PI / 3;
      ctx.beginPath();
      ctx.moveTo(wx - Math.cos(a) * 10, wy - Math.sin(a) * 10);
      ctx.lineTo(wx + Math.cos(a) * 10, wy + Math.sin(a) * 10);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a5f36';
    ctx.beginPath(); ctx.arc(wx, wy, 4, 0, Math.PI * 2); ctx.fill();
  }
  // boat hull body
  const hull = ctx.createLinearGradient(0, -34, 0, 34);
  hull.addColorStop(0, '#a5713f');
  hull.addColorStop(0.5, '#8a5a2e');
  hull.addColorStop(1, '#6f4522');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-52, -26);
  ctx.quadraticCurveTo(10, -40, 62, -8);
  ctx.quadraticCurveTo(72, 0, 62, 8);
  ctx.quadraticCurveTo(10, 40, -52, 26);
  ctx.quadraticCurveTo(-62, 0, -52, -26);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,42,16,0.75)';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,230,190,0.35)';
  ctx.lineWidth = 2;
  for (const fy of [-18, -6, 6, 18]) {
    ctx.beginPath();
    ctx.moveTo(-48, fy);
    ctx.quadraticCurveTo(8, fy * 1.25, 56, fy * 0.4);
    ctx.stroke();
  }
  // bench, cargo sacks and a lantern at the prow
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath(); ctx.ellipse(-34, -12, 15, 11, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-38, 12, 13, 10, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4f26';
  ctx.fillRect(-16, -22, 12, 44);
  ctx.strokeStyle = '#5a3d24';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(58, 0); ctx.lineTo(70, -16); ctx.stroke();
  const lampGlow = ctx.createRadialGradient(70, -20, 1, 70, -20, 26);
  lampGlow.addColorStop(0, 'rgba(255,214,120,0.9)');
  lampGlow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath(); ctx.arc(70, -20, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd95e';
  ctx.beginPath(); ctx.arc(70, -20, 5.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // mast and striped sail, drawn upright over the hull
  const flutter = Math.sin(cart.sailFlutter * 3 + time * 2) * (3 + Math.abs(cart.speed) * 0.012);
  const mastTopX = x + Math.cos(angle) * 6;
  const mastTopY = y + Math.sin(angle) * 6 - 128;
  const mastBaseX = x + Math.cos(angle) * 6;
  const mastBaseY = y + Math.sin(angle) * 6 + 4;
  const boomEndX = x - Math.cos(angle) * 58;
  const boomEndY = y - Math.sin(angle) * 58 - 26;
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(mastBaseX, mastBaseY); ctx.lineTo(mastTopX, mastTopY); ctx.stroke();
  ctx.lineWidth = 4.4;
  ctx.beginPath(); ctx.moveTo(mastBaseX, mastBaseY - 22); ctx.lineTo(boomEndX, boomEndY); ctx.stroke();
  // sail cloth in ember and cream stripes, bellied by the wind
  const bellyX = (mastTopX + boomEndX) / 2 + Math.cos(angle + Math.PI / 2) * (16 + flutter);
  const bellyY = (mastTopY + boomEndY) / 2 + Math.sin(angle + Math.PI / 2) * 6;
  for (let i = 0; i < 4; i++) {
    const t0 = i / 4, t1 = (i + 1) / 4;
    const p = (t) => {
      const ax = mastTopX + (boomEndX - mastTopX) * t;
      const ay = mastTopY + (boomEndY - mastTopY) * t;
      const bx = mastBaseX + (boomEndX - mastBaseX) * t;
      const by = (mastBaseY - 22) + (boomEndY - (mastBaseY - 22)) * t;
      const bulge = Math.sin(t * Math.PI) * (14 + flutter);
      return {
        ax: ax + Math.cos(angle + Math.PI / 2) * bulge * 0.4,
        ay: ay + Math.sin(angle + Math.PI / 2) * bulge * 0.2,
        bx: bx + Math.cos(angle + Math.PI / 2) * bulge,
        by: by + Math.sin(angle + Math.PI / 2) * bulge * 0.45,
      };
    };
    const a = p(t0), b = p(t1);
    ctx.fillStyle = i % 2 ? '#f4ead2' : '#e86a2a';
    ctx.beginPath();
    ctx.moveTo(a.ax, a.ay);
    ctx.lineTo(b.ax, b.ay);
    ctx.lineTo(b.bx, b.by);
    ctx.lineTo(a.bx, a.by);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(150,90,50,0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  void bellyX; void bellyY;
  // pennant flag
  ctx.fillStyle = '#2f7f7a';
  ctx.beginPath();
  ctx.moveTo(mastTopX, mastTopY);
  ctx.quadraticCurveTo(mastTopX - 20, mastTopY + 4 + flutter * 0.5, mastTopX - 34, mastTopY + 9);
  ctx.quadraticCurveTo(mastTopX - 18, mastTopY + 12, mastTopX, mastTopY + 15);
  ctx.closePath(); ctx.fill();
  if (!heroAboard) {
    ctx.font = '600 14px Georgia, serif';
    ctx.textAlign = 'center';
    const label = 'Sail-Cart';
    const w = ctx.measureText(label).width + 18;
    ctx.fillStyle = 'rgba(24,30,38,0.62)';
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 172, w, 22, 11); ctx.fill();
    ctx.fillStyle = '#f6ecd4';
    ctx.fillText(label, x, y - 157);
  }
}
