// shop-and-shards.js — Sun Shards, the vale's glittering currency, and
// Bram's market stall where they turn into boots, charms and hotter steel.

import { drawShardIcon } from './terrain-render.js';

export const SHOP_ITEMS = [
  {
    id: 'boots', name: 'Swift Boots', price: 25, icon: '➤',
    desc: 'Run and sprint 20% faster, everywhere.',
  },
  {
    id: 'heart', name: 'Heart Charm', price: 40, icon: '♥',
    desc: 'Two more hearts of health, and a full heal.',
  },
  {
    id: 'lantern', name: 'Ember Lantern', price: 20, icon: '✦',
    desc: 'A warm pool of light at night and in dark caves.',
  },
  {
    id: 'blade', name: 'Ember Blade', price: 35, icon: '†',
    desc: 'Your sword hits twice as hard and glows ember-orange.',
  },
];

export function buyShopItem(S, item) {
  if (S.upgrades[item.id]) {
    S.sfx.denied();
    S.toast(`You already own the ${item.name}.`);
    return false;
  }
  if (S.shards < item.price) {
    S.sfx.denied();
    S.toast(`The ${item.name} costs ${item.price} shards — you have ${S.shards}. Roads and chests glint with them!`);
    return false;
  }
  S.shards -= item.price;
  S.upgrades[item.id] = true;
  if (item.id === 'heart') {
    S.player.maxHp += 2;
    S.player.hp = S.player.maxHp;
  }
  if (item.id === 'blade') S.player.bladeUpgraded = true;
  S.sfx.buy();
  S.toast(`${item.name} is yours! ${item.desc}`);
  S.burst(S.player.x, S.player.y - 30, '#ffd95e', 24);
  S.saveGame();
  return true;
}

// The shop panel: prices up front, owned items stamped, click or 1-4 to buy.
export function drawShopPanel(ctx, S, mouse) {
  ctx.fillStyle = 'rgba(16,22,30,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  const px = 340, py = 118, pw = 600, ph = 484;
  ctx.fillStyle = '#f6ecd4';
  ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 18); ctx.fill();
  ctx.strokeStyle = '#8a5f36';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#c94f38';
  ctx.beginPath(); ctx.roundRect(px, py, pw, 64, [18, 18, 0, 0]); ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Bram’s Market Stall', px + 28, py + 42);
  drawShardIcon(ctx, px + pw - 132, py + 32, 1.15, S.time);
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(String(S.shards), px + pw - 112, py + 42);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#7a5a34';
  ctx.fillText('Sun Shards buy lasting gear. Click an item, or press 1–4. E / Esc to leave.', px + 28, py + 94);
  SHOP_ITEMS.forEach((item, i) => {
    const iy = py + 116 + i * 86;
    const owned = S.upgrades[item.id];
    const afford = S.shards >= item.price;
    const hover = mouse.x > px + 24 && mouse.x < px + pw - 24 && mouse.y > iy && mouse.y < iy + 74;
    ctx.fillStyle = owned ? '#e3d9bd' : hover ? '#fff3d0' : '#fdf6e0';
    ctx.beginPath(); ctx.roundRect(px + 24, iy, pw - 48, 74, 12); ctx.fill();
    ctx.strokeStyle = hover && !owned ? '#c94f38' : '#c9b48e';
    ctx.lineWidth = hover && !owned ? 3.4 : 2;
    ctx.stroke();
    ctx.font = '34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.icon, px + 66, iy + 50);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4a3420';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(`${i + 1}. ${item.name}`, px + 104, iy + 32);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = '#7a5a34';
    ctx.fillText(item.desc, px + 104, iy + 58);
    if (owned) {
      ctx.save();
      ctx.translate(px + pw - 96, iy + 38);
      ctx.rotate(-0.14);
      ctx.strokeStyle = '#4d8a3e';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-52, -17, 104, 34, 8); ctx.stroke();
      ctx.fillStyle = '#4d8a3e';
      ctx.font = 'bold 19px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('OWNED', 0, 7);
      ctx.restore();
    } else {
      drawShardIcon(ctx, px + pw - 118, iy + 38, 1.05, S.time);
      ctx.fillStyle = afford ? '#8a5a14' : '#b03a2a';
      ctx.font = 'bold 25px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(String(item.price), px + pw - 100, iy + 47);
    }
  });
}

export function shopItemAt(S, mouse) {
  const px = 340, py = 118, pw = 600;
  for (let i = 0; i < SHOP_ITEMS.length; i++) {
    const iy = py + 116 + i * 86;
    if (mouse.x > px + 24 && mouse.x < px + pw - 24 && mouse.y > iy && mouse.y < iy + 74) {
      return SHOP_ITEMS[i];
    }
  }
  return null;
}
