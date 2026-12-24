// combat-and-foes.js — slimes, scorpions and frost wisps that guard the
// wilds, and the hero's mouse-aimed sword that answers them.

import { FOE_SPAWNS, collideSolids } from './world-map-data.js';

const FOE_STATS = {
  slime: { hp: 3, speed: 86, touch: 1, radius: 24, shards: 3, aggro: 300 },
  scorpion: { hp: 4, speed: 122, touch: 1, radius: 26, shards: 4, aggro: 330 },
  wisp: { hp: 3, speed: 104, touch: 1, radius: 20, shards: 5, aggro: 360 },
};

export function spawnFoes() {
  return FOE_SPAWNS.map(([kind, x, y], i) => ({
    kind, x, y, homeX: x, homeY: y,
    hp: FOE_STATS[kind].hp, maxHp: FOE_STATS[kind].hp,
    vx: 0, vy: 0, face: i * 1.7, seed: i * 2.39,
    state: 'wander', wanderT: 1 + (i % 5), dead: false, respawnT: 0, flash: 0,
  }));
}

// Is a point inside (or too close to) anything solid?
function pointBlocked(solids, x, y, r) {
  for (const c of solids.circles) {
    if (Math.hypot(x - c.x, y - c.y) < r + c.r) return true;
  }
  for (const b of solids.rects) {
    const nx = Math.max(b.x, Math.min(b.x + b.w, x));
    const ny = Math.max(b.y, Math.min(b.y + b.h, y));
    if (Math.hypot(x - nx, y - ny) < r) return true;
  }
  return false;
}

// Steer a desired heading around solids: probe ahead, and if the way is
// blocked swing the heading sideways (preferring the foe's own side, so
// it commits to one way round instead of jittering) until the probe is
// clear. Foes now round trees, houses and the windmill instead of
// grinding against them while the hero stands on the other side.
function steerAroundSolids(S, foe, dirX, dirY, radius) {
  const probe = radius + 42;
  const clear = (a) => !pointBlocked(
    S.solids,
    foe.x + Math.cos(a) * probe,
    foe.y + Math.sin(a) * probe,
    radius * 0.7,
  );
  const base = Math.atan2(dirY, dirX);
  if (clear(base)) return [dirX, dirY];
  const side = Math.sin(foe.seed * 7.3) >= 0 ? 1 : -1;
  for (const turn of [0.8, 1.5, 2.3]) {
    for (const s of [side, -side]) {
      const a = base + s * turn;
      if (clear(a)) return [Math.cos(a), Math.sin(a)];
    }
  }
  return [dirX, dirY];
}

// Foes wander their patch, chase when the hero comes close, and stay
// defeated for a good while — the world remembers.
export function updateFoes(S, dt) {
  const p = S.player;
  for (const foe of S.foes) {
    if (foe.flash > 0) foe.flash -= dt;
    if (foe.dead) {
      foe.respawnT -= dt;
      if (foe.respawnT <= 0) {
        foe.dead = false;
        foe.hp = foe.maxHp;
        foe.x = foe.homeX;
        foe.y = foe.homeY;
      }
      continue;
    }
    const stats = FOE_STATS[foe.kind];
    const dx = p.x - foe.x, dy = p.y - foe.y;
    const dist = Math.hypot(dx, dy);
    const hunting = !S.vehicle.riding && dist < stats.aggro && S.mode === 'play' && !S.interior;
    let tx = 0, ty = 0;
    if (hunting && dist > stats.radius + 14) {
      tx = (dx / dist) * stats.speed;
      ty = (dy / dist) * stats.speed;
      foe.face = Math.atan2(dy, dx);
    } else {
      foe.wanderT -= dt;
      if (foe.wanderT <= 0) {
        foe.wanderT = 1.6 + Math.random() * 2.4;
        foe.face = Math.random() * Math.PI * 2;
        foe.resting = Math.random() < 0.35;
      }
      if (!foe.resting) {
        tx = Math.cos(foe.face) * stats.speed * 0.32;
        ty = Math.sin(foe.face) * stats.speed * 0.32;
      }
      // drift back toward home so the wilds stay populated in place
      const hx = foe.homeX - foe.x, hy = foe.homeY - foe.y;
      if (Math.hypot(hx, hy) > 340) {
        tx += hx * 0.22;
        ty += hy * 0.22;
      }
    }
    // whatever the foe wants, route it around anything solid in the way
    const wantSpeed = Math.hypot(tx, ty);
    if (wantSpeed > 1) {
      const [sx, sy] = steerAroundSolids(S, foe, tx / wantSpeed, ty / wantSpeed, stats.radius);
      tx = sx * wantSpeed;
      ty = sy * wantSpeed;
      if (hunting) foe.face = Math.atan2(sy, sx);
    }
    foe.vx += (tx - foe.vx) * Math.min(1, dt * 5);
    foe.vy += (ty - foe.vy) * Math.min(1, dt * 5);
    foe.x += foe.vx * dt;
    foe.y += foe.vy * dt;
    const fixed = collideSolids(S.solids, foe.x, foe.y, stats.radius * 0.7);
    foe.x = fixed.x;
    foe.y = fixed.y;
    // a touch costs a heart, with brief mercy invulnerability
    if (hunting && dist < stats.radius + 20 && p.iframes <= 0 && S.mode === 'play') {
      hurtPlayer(S, stats.touch, Math.atan2(p.y - foe.y, p.x - foe.x));
    }
  }
}

export function hurtPlayer(S, amount, fromAngle) {
  const p = S.player;
  if (p.iframes > 0 || S.mode !== 'play') return;
  p.hp -= amount;
  p.iframes = 1.1;
  p.hurtFlash = 0.5;
  p.vx += Math.cos(fromAngle) * 330;
  p.vy += Math.sin(fromAngle) * 330;
  S.shake = Math.max(S.shake, 7);
  S.hitStop = 0.05;
  S.sfx.hurt();
  S.burst(p.x, p.y - 14, '#e85a4a', 12);
  if (p.hp <= 0) {
    p.hp = 0;
    S.mode = 'dead';
    S.sfx.death();
  }
  S.saveGame();
}

// One swing: an arc toward the mouse that knocks foes back and, with the
// Ember Blade, hits twice as hard. Returns how many foes were struck.
export function swingSword(S) {
  const p = S.player;
  if (p.swingCooldown > 0 || S.vehicle.riding) return 0;
  p.swingCooldown = 0.34;
  p.swingT = 0.22;
  S.sfx.swing();
  const damage = S.upgrades.blade ? 2 : 1;
  let struck = 0;
  for (const foe of S.foes) {
    if (foe.dead) continue;
    const dx = foe.x - p.x, dy = foe.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 96) continue;
    let diff = Math.atan2(dy, dx) - p.aim;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > 1.25) continue;
    struck++;
    foe.hp -= damage;
    foe.flash = 0.16;
    foe.vx += Math.cos(p.aim) * 380;
    foe.vy += Math.sin(p.aim) * 380;
    S.burst(foe.x, foe.y - 12, foe.kind === 'wisp' ? '#aee2ff' : '#ffd95e', 10);
    if (foe.hp <= 0) {
      foe.dead = true;
      foe.respawnT = 95;
      S.foesDefeated++;
      S.sfx.foeDown();
      S.burst(foe.x, foe.y - 10, foe.kind === 'slime' ? '#8fd45e' : foe.kind === 'wisp' ? '#aee2ff' : '#e8a04a', 26);
      for (let i = 0; i < FOE_STATS[foe.kind].shards; i++) {
        S.droppedShards.push({
          x: foe.x + (Math.random() - 0.5) * 44,
          y: foe.y + (Math.random() - 0.5) * 44,
          vx: (Math.random() - 0.5) * 130,
          vy: (Math.random() - 0.5) * 130,
        });
      }
    } else {
      S.sfx.hitFoe();
    }
  }
  if (struck > 0) {
    S.hitStop = Math.max(S.hitStop, 0.045);
    S.shake = Math.max(S.shake, 3);
  }
  return struck;
}
