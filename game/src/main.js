// main.js — Embervale's conductor: game state, input, camera, the frame
// loop, interactions, saving, and the screenshot poses used for the cover.

import {
  WORLD, VIEW, LANDMARKS, BEACONS, HOUSES, SIGNPOSTS, NPC_DEFS, CHEST_DEFS,
  GLOWCAP_SPOTS, SHEEP_SPOTS, CHICKEN_SPOTS, generateDecor, buildSolids,
  collideSolids, regionAt, waterKindAt, distToRoads, makeRng,
} from './world-map-data.js';
import {
  buildGroundCanvas, drawHorizon, drawHouse, drawWindmill, drawTemple,
  drawIceCaveMouth, drawSummitShrine, drawBeacon, drawMarketStall,
  drawChest, drawSignpost, drawStandingStones, drawWaterfall,
  drawHarbourDock, drawBridge, drawGlowcap, decorInView, drawGroundDetail,
  setNamePlatesSuppressed, setNamePlateView,
  drawTree, drawRock, drawInteriorRoom, drawBrazier, drawCrystal, ROOM,
  drawShardIcon,
} from './terrain-render.js';
import {
  drawHero, drawVillager, drawSlime, drawScorpion, drawWisp,
  drawFoeHealthBar, drawSheep, drawChicken, drawButterfly, drawBirdFlock,
} from './character-art.js';
import { startAudio, setMuted, updateMusic, sfx } from './audio-synth.js';
import {
  currentObjective, advanceQuest, BRAZIERS, BRAZIER_ORDER, lightBrazier,
  lightBeacon, placeSigilOnAltar, ringSummitBell,
} from './quest-chain.js';
import { talkToNpc, advanceDialogue, refreshQuestMarks, openDialogue } from './npc-and-dialogue.js';
import { spawnFoes, updateFoes, swingSword } from './combat-and-foes.js';
import { makeSailCart, boardSailCart, leaveSailCart, updateSailCart, drawSailCart } from './vehicle-sailcart.js';
import { drawShopPanel, shopItemAt, buyShopItem, SHOP_ITEMS } from './shop-and-shards.js';
import {
  drawHud, drawMinimap, drawFullMap, drawDialogueBox, drawBanner,
  drawToasts, drawInteractPrompt, drawObjectiveArrow, drawTitleScreen,
  titleButtons, drawHelpOverlay, drawPauseOverlay, drawDeathScreen,
  drawWinScreen, drawCoverTitlePlate,
} from './hud-minimap-and-map.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const SAVE_KEY = 'embervale-three-beacons-v1';

const decor = generateDecor();
const solids = buildSolids(decor);
buildGroundCanvas();

const S = {
  mode: 'title', // title | play | dead | won
  time: 0,
  playTime: 0,
  dayPhase: 0.3,
  camera: { x: 980, y: 2680 },
  cameraZoom: 1, // the cover pose leans in a touch; play stays at 1
  shake: 0,
  hitStop: 0,
  player: null,
  npcs: [],
  foes: [],
  vehicle: makeSailCart(),
  decor,
  solids,
  questStep: 0,
  shards: 0,
  shardsCollected: 0,
  glowcapsHeld: 0,
  discoveries: 0,
  sideDone: 0,
  foesDefeated: 0,
  beaconsLit: { meadow: false, canyon: false, frost: false },
  bellRung: false,
  lensTaken: false,
  sigilTaken: false,
  braziersLit: 0,
  upgrades: { boots: false, heart: false, lantern: false, blade: false },
  side: { parcel: 'none', glowcaps: 'none', sheep: 'none', sheepFound: 0, pip: 'none' },
  chestsOpened: {},
  shardsTaken: new Set(),
  glowcapsTaken: new Set(),
  stonesGranted: false,
  droppedShards: [],
  particles: [],
  toasts: [],
  banner: null,
  dialogue: null,
  shopOpen: false,
  mapOpen: false,
  helpOpen: false,
  paused: false,
  muted: false,
  interior: null,
  returnPos: null,
  prompt: null,
  regionId: 'meadow',
  regionBannerCooldown: 0,
  tutorialStep: 0,
  hasSave: false,
  shotPose: null,
  sfx,
  toast(text) {
    S.toasts.unshift({ text, t: 4.4 });
    S.toasts = S.toasts.slice(0, 3);
  },
  showBanner(title, sub, seconds = 3.8) {
    S.banner = { title, sub, t: seconds, total: seconds };
  },
  burst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 190;
      S.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        life: 0, maxLife: 0.45 + Math.random() * 0.6,
        color, size: 2.4 + Math.random() * 3.6, grav: 260,
      });
    }
  },
  saveGame() { saveGame(); },
};

function freshPlayer() {
  return {
    x: 920, y: 2860, vx: 0, vy: 0, face: -Math.PI / 2, aim: -Math.PI / 2,
    hp: 6, maxHp: 6, stamina: 1, moving: false, walkPhase: 0,
    swingT: 0, swingCooldown: 0, iframes: 0, hurtFlash: 0, bladeUpgraded: false,
  };
}

function resetWorld() {
  S.player = freshPlayer();
  S.npcs = NPC_DEFS.map(def => ({
    ...def, face: Math.PI / 2, moving: false, walkPhase: 0,
    wanderT: 1 + Math.random() * 3, tx: def.x, ty: def.y, questMark: null,
  }));
  S.foes = spawnFoes();
  S.vehicle = makeSailCart();
  S.questStep = 0;
  S.shards = 0;
  S.shardsCollected = 0;
  S.glowcapsHeld = 0;
  S.discoveries = 0;
  S.sideDone = 0;
  S.foesDefeated = 0;
  S.beaconsLit = { meadow: false, canyon: false, frost: false };
  S.bellRung = false;
  S.lensTaken = false;
  S.sigilTaken = false;
  S.braziersLit = 0;
  S.upgrades = { boots: false, heart: false, lantern: false, blade: false };
  S.side = { parcel: 'none', glowcaps: 'none', sheep: 'none', sheepFound: 0, pip: 'none' };
  S.chestsOpened = {};
  S.shardsTaken = new Set();
  S.glowcapsTaken = new Set();
  S.stonesGranted = false;
  S.droppedShards = [];
  S.particles = [];
  S.toasts = [];
  S.banner = null;
  S.dialogue = null;
  S.shopOpen = false;
  S.mapOpen = false;
  S.helpOpen = false;
  S.paused = false;
  S.interior = null;
  S.playTime = 0;
  S.dayPhase = 0.3;
  S.tutorialStep = 0;
  S.sheep = SHEEP_SPOTS.map(([x, y], i) => ({
    x, y, face: i * 2.1, moving: false, walkPhase: 0, lost: true, returning: false, wanderT: 2,
  }));
  S.chickens = CHICKEN_SPOTS.map(([x, y], i) => ({ x, y, seed: i * 1.93, wanderT: i, face: i }));
  S.butterflies = Array.from({ length: 14 }, (_, i) => ({
    x: 500 + (i * 317) % 1900, y: 900 + (i * 431) % 2200, seed: i * 2.7,
    color: ['#e86a8a', '#f2a63c', '#9a7fd4', '#63b8e8'][i % 4],
  }));
  S.birds = Array.from({ length: 7 }, (_, i) => ({
    x: (i * 733) % 5200, y: 300 + (i * 389) % 2400, seed: i * 1.37, vx: 46 + i * 5,
  }));
  S.camera.x = S.player.x;
  S.camera.y = S.player.y - 60;
  S.cameraZoom = 1;
  refreshQuestMarks(S);
}

function saveGame() {
  if (S.shotPose || S.mode === 'title') return;
  try {
    const data = {
      questStep: S.questStep, shards: S.shards, shardsCollected: S.shardsCollected,
      glowcapsHeld: S.glowcapsHeld, discoveries: S.discoveries, sideDone: S.sideDone,
      foesDefeated: S.foesDefeated, beaconsLit: S.beaconsLit, bellRung: S.bellRung,
      lensTaken: S.lensTaken, sigilTaken: S.sigilTaken, braziersLit: S.braziersLit,
      upgrades: S.upgrades, side: S.side, chestsOpened: S.chestsOpened,
      shardsTaken: [...S.shardsTaken], glowcapsTaken: [...S.glowcapsTaken],
      stonesGranted: S.stonesGranted, playTime: S.playTime,
      px: S.interior ? S.returnPos.x : S.player.x,
      py: S.interior ? S.returnPos.y : S.player.y,
      hp: S.player.hp, maxHp: S.player.maxHp,
      cartX: S.vehicle.x, cartY: S.vehicle.y,
      pipHome: S.side.pip === 'done',
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    S.hasSave = true;
  } catch { /* saving is a courtesy, never a crash */ }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    resetWorld();
    Object.assign(S, {
      questStep: d.questStep, shards: d.shards, shardsCollected: d.shardsCollected || 0,
      glowcapsHeld: d.glowcapsHeld || 0, discoveries: d.discoveries || 0,
      sideDone: d.sideDone || 0, foesDefeated: d.foesDefeated || 0,
      beaconsLit: d.beaconsLit, bellRung: !!d.bellRung, lensTaken: !!d.lensTaken,
      sigilTaken: !!d.sigilTaken, braziersLit: d.braziersLit || 0,
      upgrades: d.upgrades, side: d.side, chestsOpened: d.chestsOpened || {},
      stonesGranted: !!d.stonesGranted, playTime: d.playTime || 0,
    });
    S.shardsTaken = new Set(d.shardsTaken || []);
    S.glowcapsTaken = new Set(d.glowcapsTaken || []);
    S.player.x = d.px ?? 920;
    S.player.y = d.py ?? 2860;
    S.player.maxHp = d.maxHp || 6;
    S.player.hp = Math.max(1, d.hp || S.player.maxHp);
    S.player.bladeUpgraded = !!S.upgrades.blade;
    S.vehicle.x = d.cartX ?? S.vehicle.x;
    S.vehicle.y = d.cartY ?? S.vehicle.y;
    if (d.pipHome) {
      const pip = S.npcs.find(n => n.id === 'pip');
      if (pip) { pip.x = 1060; pip.y = 2720; pip.homeX = 1060; pip.homeY = 2720; }
    }
    if (S.side.sheep === 'done' || S.side.sheepFound >= 3) {
      S.sheep.forEach(sh => { sh.lost = false; sh.x = 760; sh.y = 3020; });
    }
    S.camera.x = S.player.x;
    S.camera.y = S.player.y;
    refreshQuestMarks(S);
    return true;
  } catch {
    return false;
  }
}

// ---------- input ----------
const keys = new Set();
const mouse = { x: 640, y: 360, down: false };

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.w / rect.width),
    y: (event.clientY - rect.top) * (VIEW.h / rect.height),
  };
}

canvas.addEventListener('mousemove', (event) => {
  const p = canvasPoint(event);
  mouse.x = p.x;
  mouse.y = p.y;
});

canvas.addEventListener('mousedown', (event) => {
  startAudio();
  const p = canvasPoint(event);
  mouse.x = p.x;
  mouse.y = p.y;
  mouse.down = true;
  handleClick();
});
window.addEventListener('mouseup', () => { mouse.down = false; });

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  if (event.repeat) return;
  keys.add(key);
  startAudio();
  handleKeyPress(key);
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());

function handleClick() {
  if (S.mode === 'title') {
    for (const b of titleButtons(S)) {
      if (mouse.x > b.x && mouse.x < b.x + b.w && mouse.y > b.y && mouse.y < b.y + b.h) {
        if (b.id === 'continue' && loadGame()) beginPlay(false);
        else { resetWorld(); beginPlay(true); }
        return;
      }
    }
    return;
  }
  if (S.mode === 'dead') { respawnAtVillage(); return; }
  if (S.mode === 'won') { S.mode = 'play'; S.toast('The lit vale is yours. Wander on!'); return; }
  if (S.helpOpen) { S.helpOpen = false; return; }
  if (S.dialogue) { advanceDialogue(S); refreshQuestMarks(S); return; }
  if (S.shopOpen) {
    const item = shopItemAt(S, mouse);
    if (item) buyShopItem(S, item);
    return;
  }
  if (S.mapOpen) { S.mapOpen = false; return; }
  if (S.paused) return;
  // click the minimap to open the full map
  if (mouse.x > 1280 - 252 && mouse.x < 1280 - 10 && mouse.y > 8 && mouse.y < 196 && !S.interior) {
    S.mapOpen = true;
    return;
  }
  swingSword(S);
}

function handleKeyPress(key) {
  if (S.mode === 'title') {
    if (key === 'enter' || key === ' ') {
      if (S.hasSave && loadGame()) beginPlay(false);
      else { resetWorld(); beginPlay(true); }
    }
    return;
  }
  if (S.mode === 'dead') {
    if (key === 'r' || key === 'enter') respawnAtVillage();
    return;
  }
  if (S.mode === 'won') {
    if (key === 'r') { resetWorld(); beginPlay(true); }
    else if (key === 'enter' || key === 'e') { S.mode = 'play'; }
    return;
  }
  if (key === 'n') {
    S.muted = setMuted(!S.muted);
    S.toast(S.muted ? 'Sound off (N to unmute)' : 'Sound on');
    return;
  }
  if (key === 'h') { S.helpOpen = !S.helpOpen; return; }
  if (key === 'escape') {
    if (S.helpOpen) S.helpOpen = false;
    else if (S.shopOpen) S.shopOpen = false;
    else if (S.mapOpen) S.mapOpen = false;
    else S.paused = !S.paused;
    return;
  }
  if (key === 'p') { S.paused = !S.paused; return; }
  if (S.paused || S.helpOpen) return;
  if (key === 'm' && !S.shopOpen && !S.dialogue) { S.mapOpen = !S.mapOpen; return; }
  if (S.shopOpen) {
    if (key === 'e') S.shopOpen = false;
    const idx = ['1', '2', '3', '4'].indexOf(key);
    if (idx >= 0) buyShopItem(S, SHOP_ITEMS[idx]);
    return;
  }
  if (S.dialogue) {
    if (key === 'e' || key === 'enter' || key === ' ') { advanceDialogue(S); refreshQuestMarks(S); }
    return;
  }
  if (S.mapOpen) return;
  if (key === 'e') doInteract();
  if (key === 'j' || key === ' ') swingSword(S);
}

function beginPlay(fresh) {
  S.mode = 'play';
  S.paused = false;
  if (fresh) {
    S.showBanner('Ember Village', 'The beacons are dark. Elder Mira waits by the plaza — follow the gold marker.', 4.6);
    S.toast('WASD to walk · SHIFT to sprint · E to talk');
    saveGame();
  } else {
    S.toast('Welcome back to Embervale.');
  }
  refreshQuestMarks(S);
}

function respawnAtVillage() {
  const lost = Math.floor(S.shards * 0.15);
  S.shards -= lost;
  S.player.hp = S.player.maxHp;
  S.player.x = 920;
  S.player.y = 2860;
  S.player.vx = 0;
  S.player.vy = 0;
  S.vehicle.riding = false;
  S.interior = null;
  S.mode = 'play';
  S.camera.x = S.player.x;
  S.camera.y = S.player.y;
  S.showBanner('Ember Village', lost > 0 ? `You wake at home. ${lost} shards spilled on the road.` : 'You wake at home, ready to try again.', 3.6);
  saveGame();
}

// ---------- interactions ----------
function interactables() {
  const list = [];
  if (S.interior) {
    list.push({
      x: ROOM.w / 2, y: ROOM.h - 40, r: 105, label: 'Leave',
      action: exitInterior,
    });
    for (const chest of CHEST_DEFS.filter(c => c.where === S.interior)) {
      if (!S.chestsOpened[chest.id]) {
        list.push({
          x: chest.x, y: chest.y, r: 78, label: 'Open the chest',
          action: () => openChest(chest),
        });
      }
    }
    if (S.interior === 'windmill' && !S.lensTaken) {
      list.push({
        x: 500, y: 392, r: 92, label: 'Take the Ember Lens',
        action: takeEmberLens,
      });
    }
    if (S.interior === 'temple') {
      for (const brazier of BRAZIERS) {
        list.push({
          x: brazier.x, y: brazier.y, r: 86,
          label: `Light the ${brazier.symbol} brazier`,
          action: () => { lightBrazier(S, brazier); refreshQuestMarks(S); },
        });
      }
    }
    if (S.interior === 'iceCave') {
      list.push({
        x: 340, y: 330, r: 82, label: 'Read the lore stone',
        action: () => openDialogue(S, 'Lore Stone', [
          '“When the three fires sleep, winter walks. Lens to temple, sigil to summit, flame to beacon, bell to sky.”',
        ]),
      });
      list.push({
        x: 660, y: 330, r: 82, label: 'Read the lore stone',
        action: () => openDialogue(S, 'Lore Stone', [
          '“The standing stones remember dusk. Touch them as the light fails, and they give back what the day took.”',
        ]),
      });
    }
    return list;
  }
  if (S.vehicle.riding) return list;
  for (const npc of S.npcs) {
    list.push({
      x: npc.x, y: npc.y, r: 84, label: `Talk to ${npc.name}`,
      action: () => { talkToNpc(S, npc); refreshQuestMarks(S); },
    });
  }
  list.push({
    x: LANDMARKS.marketStall.x, y: LANDMARKS.marketStall.y + 30, r: 120,
    label: 'Browse Bram’s market stall',
    action: () => { S.shopOpen = true; S.sfx.talk(); },
  });
  list.push({
    x: LANDMARKS.windmill.door.x, y: LANDMARKS.windmill.door.y, r: 96,
    label: 'Enter the Old Windmill',
    action: () => enterInterior('windmill', LANDMARKS.windmill.door),
  });
  list.push({
    x: LANDMARKS.temple.door.x, y: LANDMARKS.temple.door.y, r: 104,
    label: 'Enter the Canyon Temple',
    action: () => enterInterior('temple', LANDMARKS.temple.door),
  });
  list.push({
    x: LANDMARKS.iceCave.door.x, y: LANDMARKS.iceCave.door.y, r: 96,
    label: 'Enter the Ice Cave',
    action: () => enterInterior('iceCave', LANDMARKS.iceCave.door),
  });
  for (const beacon of BEACONS) {
    list.push({
      x: beacon.x, y: beacon.y, r: 104,
      label: S.beaconsLit[beacon.id] ? `Admire the ${beacon.name}` : `Light the ${beacon.name}`,
      action: () => lightBeacon(S, beacon),
    });
  }
  list.push({
    x: LANDMARKS.summitShrine.x, y: LANDMARKS.summitShrine.y + 44, r: 96,
    label: S.questStep === 3 ? 'Place the Sun Sigil on the altar' : 'Examine the summit altar',
    action: () => placeSigilOnAltar(S),
  });
  list.push({
    x: LANDMARKS.summitShrine.x, y: LANDMARKS.summitShrine.y - 30, r: 120,
    label: 'Ring the great bell',
    action: () => ringSummitBell(S),
  });
  for (const chest of CHEST_DEFS.filter(c => c.where === 'world')) {
    if (!S.chestsOpened[chest.id]) {
      list.push({
        x: chest.x, y: chest.y, r: 78, label: 'Open the chest',
        action: () => openChest(chest),
      });
    }
  }
  for (const sign of SIGNPOSTS) {
    list.push({
      x: sign.x, y: sign.y, r: 76, label: 'Read the signpost',
      action: () => openDialogue(S, 'Signpost', [sign.text]),
    });
  }
  list.push({
    x: LANDMARKS.standingStones.x, y: LANDMARKS.standingStones.y, r: 150,
    label: 'Touch the standing stones',
    action: touchStandingStones,
  });
  list.push({
    x: S.vehicle.x, y: S.vehicle.y, r: 104, label: 'Board the sail-cart',
    action: () => boardSailCart(S),
  });
  S.sheep.forEach((sheep) => {
    if (sheep.lost && S.side.sheep === 'seeking') {
      list.push({
        x: sheep.x, y: sheep.y, r: 82, label: 'Nudge the lost sheep home',
        action: () => findSheep(sheep),
      });
    }
  });
  return list;
}

function nearestInteractable() {
  let best = null, bestDist = 1e9;
  for (const item of interactables()) {
    const d = Math.hypot(item.x - S.player.x, item.y - S.player.y);
    if (d < item.r && d < bestDist) { best = item; bestDist = d; }
  }
  return best;
}

function doInteract() {
  if (S.vehicle.riding) {
    leaveSailCart(S);
    return;
  }
  const target = nearestInteractable();
  if (target) target.action();
}

function enterInterior(kind, door) {
  S.interior = kind;
  S.returnPos = { x: door.x, y: door.y + 56 };
  S.player.x = ROOM.w / 2;
  S.player.y = ROOM.h - 110;
  S.player.vx = 0;
  S.player.vy = 0;
  S.sfx.door();
  if (kind === 'iceCave' && !S.upgrades.lantern) {
    S.toast('It is dark in here — Bram sells a lantern at the village market.');
  }
  if (kind === 'temple' && S.questStep >= 2 && !S.sigilTaken) {
    S.toast('Read the mural: Sun, River, Star, Flame.');
  }
}

function exitInterior() {
  S.interior = null;
  S.player.x = S.returnPos.x;
  S.player.y = S.returnPos.y;
  S.player.vx = 0;
  S.player.vy = 0;
  S.camera.x = S.player.x;
  S.camera.y = S.player.y;
  S.sfx.door();
}

function openChest(chest) {
  S.chestsOpened[chest.id] = true;
  S.shards += chest.shards;
  S.shardsCollected += chest.shards;
  S.sfx.chest();
  S.burst(chest.x, chest.y - 18, '#ffd95e', 30);
  if (chest.discovery) {
    S.discoveries++;
    S.sfx.discovery();
    S.showBanner('Secret Found!', `${chest.discovery}  (+${chest.shards} Sun Shards)`, 3.8);
  } else {
    S.toast(`Chest opened: +${chest.shards} Sun Shards`);
  }
  saveGame();
}

function takeEmberLens() {
  S.lensTaken = true;
  S.sfx.quest();
  S.burst(500, 360, '#ffb84d', 36);
  if (S.questStep === 1) {
    advanceQuest(S, 2, 'The Ember Lens is warm in your hands. East to the Canyon Temple!');
  } else if (S.questStep === 0) {
    S.toast('The Ember Lens! Elder Mira will want to hear of this.');
  } else {
    S.toast('The Ember Lens hums with old fire.');
  }
  refreshQuestMarks(S);
  saveGame();
}

function touchStandingStones() {
  const duskOrNight = S.dayPhase > 0.58;
  if (duskOrNight && !S.stonesGranted) {
    S.stonesGranted = true;
    S.discoveries++;
    S.shards += 20;
    S.shardsCollected += 20;
    S.sfx.discovery();
    S.burst(LANDMARKS.standingStones.x, LANDMARKS.standingStones.y - 40, '#8ce6ff', 40);
    S.showBanner('Secret Found!', 'The standing stones glow at dusk and give up 20 Sun Shards.', 3.8);
    saveGame();
  } else if (duskOrNight) {
    S.toast('The stones hum softly. Their gift is given.');
  } else {
    S.toast('Cold old stones, carved with suns. They feel expectant — perhaps at dusk…');
  }
}

function findSheep(sheep) {
  sheep.lost = false;
  sheep.returning = true;
  S.side.sheepFound++;
  S.sfx.sheep();
  S.burst(sheep.x, sheep.y - 24, '#ffffff', 14);
  S.toast(`Sheep found (${S.side.sheepFound}/3) — it trots home to Sana.`);
  refreshQuestMarks(S);
  saveGame();
}

// ---------- simulation ----------
function readInput() {
  let dx = 0, dy = 0;
  if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if (keys.has('d') || keys.has('arrowright')) dx += 1;
  if (keys.has('w') || keys.has('arrowup')) dy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) dy += 1;
  const len = Math.hypot(dx, dy);
  if (len > 0) { dx /= len; dy /= len; }
  return { dx, dy, moving: len > 0, sprint: keys.has('shift') };
}

function updatePlayer(dt) {
  const p = S.player;
  const input = readInput();
  const worldMouse = S.interior
    ? { x: mouse.x + (ROOM.w - VIEW.w) / 2, y: mouse.y + (ROOM.h - VIEW.h) / 2 }
    : { x: S.camera.x + mouse.x - VIEW.w / 2, y: S.camera.y + mouse.y - VIEW.h / 2 };
  p.aim = Math.atan2(worldMouse.y - p.y, worldMouse.x - p.x);
  if (p.swingT > 0) p.swingT -= dt;
  if (p.swingCooldown > 0) p.swingCooldown -= dt;
  if (p.iframes > 0) p.iframes -= dt;
  if (p.hurtFlash > 0) p.hurtFlash -= dt;

  if (S.vehicle.riding && !S.interior) {
    const groundKind = waterKindAt(S.vehicle.x, S.vehicle.y) === 'ice'
      ? 'ice'
      : distToRoads(S.vehicle.x, S.vehicle.y) < 46 ? 'road' : 'rough';
    const next = updateSailCart(S, dt, input, groundKind);
    if (next) {
      const water = waterKindAt(next.nx, next.ny);
      if (water !== 'sea' && water !== 'river') {
        const fixed = collideSolids(solids, next.nx, next.ny, 34);
        S.vehicle.x = Math.max(50, Math.min(WORLD.w - 50, fixed.x));
        S.vehicle.y = Math.max(50, Math.min(WORLD.h - 50, fixed.y));
      } else {
        S.vehicle.speed *= 0.4;
        if (Math.random() < dt * 2) S.toast('The sail-cart refuses deep water.');
      }
    }
    p.x = S.vehicle.x;
    p.y = S.vehicle.y - 4;
    p.face = S.vehicle.angle;
    p.moving = Math.abs(S.vehicle.speed) > 30;
    if (p.moving && Math.random() < dt * 22) {
      S.particles.push({
        x: S.vehicle.x - Math.cos(S.vehicle.angle) * 46,
        y: S.vehicle.y - Math.sin(S.vehicle.angle) * 46 + 14,
        vx: (Math.random() - 0.5) * 40, vy: -14 - Math.random() * 22,
        life: 0, maxLife: 0.55, color: groundKind === 'ice' ? '#dff2ff' : '#d8c49a',
        size: 3.4 + Math.random() * 3, grav: -30,
      });
    }
    if (!input.sprint) p.stamina = Math.min(1, p.stamina + dt * 0.22);
    return;
  }

  const water = S.interior ? null : waterKindAt(p.x, p.y);
  const sprinting = input.sprint && input.moving && p.stamina > 0.02;
  if (sprinting) p.stamina = Math.max(0, p.stamina - dt * 0.34);
  else p.stamina = Math.min(1, p.stamina + dt * 0.24);
  let speed = sprinting ? 352 : 238;
  if (S.upgrades.boots) speed *= 1.2;
  if (water === 'river' || water === 'sea') speed *= 0.46;
  const accel = water === 'ice' ? 2.1 : 11;
  const tx = input.dx * speed, ty = input.dy * speed;
  p.vx += (tx - p.vx) * Math.min(1, dt * accel);
  p.vy += (ty - p.vy) * Math.min(1, dt * accel);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.moving = Math.hypot(p.vx, p.vy) > 26;
  if (input.moving) p.face = Math.atan2(input.dy, input.dx);
  if (p.moving) {
    p.walkPhase += dt * (sprinting ? 13 : 10);
    if (Math.random() < dt * (water ? 16 : 9)) {
      S.particles.push({
        x: p.x + (Math.random() - 0.5) * 16, y: p.y + 15,
        vx: (Math.random() - 0.5) * 26, vy: water ? -34 : -8,
        life: 0, maxLife: 0.42,
        color: water === 'ice' ? '#eaf7ff' : water ? '#aee2ff' : 'rgba(216,196,154,0.9)',
        size: 2.6 + Math.random() * 2.4, grav: water ? 190 : -16,
      });
      if (water && water !== 'ice' && Math.random() < 0.3) S.sfx.splash();
    }
  }
  if (S.interior) {
    p.x = Math.max(76, Math.min(ROOM.w - 76, p.x));
    p.y = Math.max(132, Math.min(ROOM.h - 34, p.y));
    if (S.interior === 'temple') {
      for (const brazier of BRAZIERS) {
        const fixed = collideSolids({ circles: [{ x: brazier.x, y: brazier.y, r: 26 }], rects: [] }, p.x, p.y, 17);
        p.x = fixed.x; p.y = fixed.y;
      }
    }
  } else {
    const fixed = collideSolids(solids, p.x, p.y, 17);
    p.x = Math.max(36, Math.min(WORLD.w - 36, fixed.x));
    p.y = Math.max(36, Math.min(WORLD.h - 36, fixed.y));
  }
}

function updateNpcs(dt) {
  for (const npc of S.npcs) {
    const distToPlayer = Math.hypot(S.player.x - npc.x, S.player.y - npc.y);
    if (!S.interior && distToPlayer < 150) {
      npc.face = Math.atan2(S.player.y - npc.y, S.player.x - npc.x);
      npc.moving = false;
      continue;
    }
    npc.wanderT -= dt;
    if (npc.wanderT <= 0) {
      npc.wanderT = 2 + Math.random() * 3.4;
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * npc.wander;
      npc.tx = npc.homeX + Math.cos(a) * r;
      npc.ty = npc.homeY + Math.sin(a) * r;
    }
    const dx = npc.tx - npc.x, dy = npc.ty - npc.y;
    const d = Math.hypot(dx, dy);
    if (d > 8) {
      npc.moving = true;
      npc.walkPhase += dt * 8;
      npc.face = Math.atan2(dy, dx);
      npc.x += (dx / d) * 62 * dt;
      npc.y += (dy / d) * 62 * dt;
    } else npc.moving = false;
  }
}

function updateAnimals(dt) {
  for (const sheep of S.sheep) {
    if (sheep.returning) {
      const tx = 760 + (S.sheep.indexOf(sheep) - 1) * 64, ty = 3040;
      const dx = tx - sheep.x, dy = ty - sheep.y;
      const d = Math.hypot(dx, dy);
      if (d < 16) { sheep.returning = false; sheep.moving = false; }
      else {
        sheep.moving = true;
        sheep.walkPhase += dt * 11;
        sheep.face = Math.atan2(dy, dx);
        sheep.x += (dx / d) * 215 * dt;
        sheep.y += (dy / d) * 215 * dt;
      }
      continue;
    }
    sheep.wanderT -= dt;
    if (sheep.wanderT <= 0) {
      sheep.wanderT = 2.4 + Math.random() * 3;
      sheep.face = Math.random() * Math.PI * 2;
      sheep.resting = Math.random() < 0.45;
    }
    sheep.moving = !sheep.resting;
    if (sheep.moving) {
      sheep.walkPhase += dt * 7;
      sheep.x += Math.cos(sheep.face) * 34 * dt;
      sheep.y += Math.sin(sheep.face) * 34 * dt;
    }
  }
  for (const chicken of S.chickens) {
    chicken.wanderT -= dt;
    if (chicken.wanderT <= 0) {
      chicken.wanderT = 1.4 + Math.random() * 2.6;
      chicken.face = Math.random() * Math.PI * 2;
    }
    chicken.x += Math.cos(chicken.face) * 26 * dt;
    chicken.y += Math.sin(chicken.face) * 26 * dt;
    chicken.x = Math.max(560, Math.min(1300, chicken.x));
    chicken.y = Math.max(2560, Math.min(3120, chicken.y));
  }
  for (const b of S.butterflies) {
    b.x += Math.sin(S.time * 0.7 + b.seed) * 34 * dt;
    b.y += Math.cos(S.time * 0.53 + b.seed * 2) * 28 * dt;
  }
  for (const bird of S.birds) {
    bird.x += bird.vx * dt;
    bird.y += Math.sin(S.time * 0.8 + bird.seed) * 12 * dt;
    if (bird.x > WORLD.w + 120) { bird.x = -120; bird.y = 240 + Math.random() * 2600; }
  }
}

function updatePickups(dt) {
  if (S.interior) return;
  const p = S.player;
  decor.shards.forEach((shard, i) => {
    if (S.shardsTaken.has(i)) return;
    if (Math.hypot(shard.x - p.x, shard.y - p.y) < 40) {
      S.shardsTaken.add(i);
      S.shards++;
      S.shardsCollected++;
      S.sfx.shard();
      S.burst(shard.x, shard.y - 8, '#ffd95e', 7);
    }
  });
  S.droppedShards = S.droppedShards.filter((shard) => {
    shard.x += shard.vx * dt;
    shard.y += shard.vy * dt;
    shard.vx *= 0.88;
    shard.vy *= 0.88;
    const d = Math.hypot(shard.x - p.x, shard.y - p.y);
    if (d < 130) {
      shard.x += ((p.x - shard.x) / d) * 330 * dt;
      shard.y += ((p.y - shard.y) / d) * 330 * dt;
    }
    if (d < 36) {
      S.shards++;
      S.shardsCollected++;
      S.sfx.shard();
      return false;
    }
    return true;
  });
  GLOWCAP_SPOTS.forEach(([x, y], i) => {
    if (S.glowcapsTaken.has(i)) return;
    if (Math.hypot(x - p.x, y - p.y) < 42) {
      S.glowcapsTaken.add(i);
      S.glowcapsHeld++;
      S.sfx.shard();
      S.burst(x, y - 10, '#7df0c8', 12);
      S.toast(`Glowcap mushroom gathered (${Math.min(S.glowcapsHeld, 5)}/5 for Elder Mira)`);
      refreshQuestMarks(S);
      saveGame();
    }
  });
}

function updateRegionBanner(dt) {
  if (S.regionBannerCooldown > 0) S.regionBannerCooldown -= dt;
  if (S.interior || S.mode !== 'play') return;
  const p = S.player;
  let id = regionAt(p.x, p.y).id;
  let name = regionAt(p.x, p.y).name;
  if (Math.hypot(p.x - 940, p.y - 2800) < 430) { id = 'village'; name = 'Ember Village'; }
  else if (Math.hypot(p.x - LANDMARKS.harbour.x, p.y - LANDMARKS.harbour.y) < 360) { id = 'harbour'; name = 'Harbour Dock'; }
  else if (Math.hypot(p.x - LANDMARKS.temple.x, p.y - LANDMARKS.temple.y) < 430) { id = 'temple'; name = 'Temple of the Sun Sigil'; }
  else if (Math.hypot(p.x - LANDMARKS.summitShrine.x, p.y - LANDMARKS.summitShrine.y) < 400) { id = 'summit'; name = 'Summit Shrine'; }
  if (id !== S.regionId && S.regionBannerCooldown <= 0) {
    S.regionId = id;
    S.regionBannerCooldown = 6;
    if (!S.banner) S.showBanner(name, '', 2.6);
  } else if (id !== S.regionId) {
    S.regionId = id;
  }
}

function update(dt) {
  // staged cover moments hold a fixed clock, so sails, flames and rays
  // land in the same composed position on every shoot
  if (!S.shotPose) S.time += dt;
  for (const toast of S.toasts) toast.t -= dt;
  S.toasts = S.toasts.filter(t => t.t > 0);
  if (S.banner) {
    S.banner.t -= dt;
    if (S.banner.t <= 0) S.banner = null;
  }
  S.particles = S.particles.filter((pt) => {
    pt.life += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += pt.grav * dt;
    return pt.life < pt.maxLife;
  });
  if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 26);
  if (S.dialogue) {
    const d = S.dialogue;
    d.chars = Math.min(d.pages[d.page].length, d.chars + dt * 52);
  }
  if (S.shotPose) return; // staged cover moments hold their composition
  const frozen = S.paused || S.helpOpen || S.mapOpen || S.shopOpen || S.dialogue;
  if (S.mode === 'title') {
    // slow pan over the village behind the title
    S.camera.x = 980 + Math.sin(S.time * 0.07) * 260;
    S.camera.y = 2620 + Math.cos(S.time * 0.05) * 130;
    updateNpcs(dt);
    updateAnimals(dt);
    updateFoes(S, dt);
    return;
  }
  if (S.mode !== 'play' || frozen) return;
  S.playTime += dt;
  if (!S.shotPose) S.dayPhase = (S.dayPhase + dt / 300) % 1;
  updatePlayer(dt);
  updateNpcs(dt);
  updateAnimals(dt);
  updateFoes(S, dt);
  updatePickups(dt);
  updateRegionBanner(dt);
  const target = nearestInteractable();
  S.prompt = S.vehicle.riding ? null : target ? target.label : null;
  // camera glides after the hero with a hint of mouse lookahead
  if (!S.interior) {
    const lookX = (mouse.x - VIEW.w / 2) * 0.09;
    const lookY = (mouse.y - VIEW.h / 2) * 0.07;
    const tx = Math.max(VIEW.w / 2 - 60, Math.min(WORLD.w - VIEW.w / 2 + 60, S.player.x + lookX));
    const ty = Math.max(VIEW.h / 2 - 40, Math.min(WORLD.h - VIEW.h / 2 + 40, S.player.y + lookY));
    const k = Math.min(1, dt * 4.6);
    S.camera.x += (tx - S.camera.x) * k;
    S.camera.y += (ty - S.camera.y) * k;
  }
  const night = S.dayPhase > 0.78 || S.dayPhase < 0.05;
  updateMusic(dt, S.interior ? 'forest' : regionAt(S.player.x, S.player.y).id, night);
}

// ---------- rendering ----------
function drawWorld() {
  const cam = S.camera;
  const shakeX = S.shake ? (Math.random() - 0.5) * S.shake : 0;
  const shakeY = S.shake ? (Math.random() - 0.5) * S.shake : 0;
  ctx.save();
  const zoom = S.cameraZoom || 1;
  ctx.translate(VIEW.w / 2 + shakeX, VIEW.h / 2 + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-cam.x, -cam.y);
  const ground = buildGroundCanvas();
  ctx.drawImage(
    ground,
    (cam.x - VIEW.w / 2) * 0.5, (cam.y - VIEW.h / 2) * 0.5, VIEW.w * 0.5, VIEW.h * 0.5,
    cam.x - VIEW.w / 2, cam.y - VIEW.h / 2, VIEW.w, VIEW.h,
  );
  const view = decorInView(decor, cam);
  drawGroundDetail(ctx, view, S.time);
  drawWaterShimmer(cam);
  drawBridge(ctx);
  // scattered shards glinting on the ground
  decor.shards.forEach((shard, i) => {
    if (S.shardsTaken.has(i)) return;
    if (Math.abs(shard.x - cam.x) > 700 || Math.abs(shard.y - cam.y) > 440) return;
    const bob = Math.sin(S.time * 3 + i) * 2.6;
    ctx.fillStyle = 'rgba(255,214,110,0.35)';
    ctx.beginPath(); ctx.arc(shard.x, shard.y - 8 + bob, 15, 0, Math.PI * 2); ctx.fill();
    drawShardIcon(ctx, shard.x, shard.y - 8 + bob, 0.82, S.time + i);
  });
  for (const shard of S.droppedShards) {
    drawShardIcon(ctx, shard.x, shard.y - 8 + Math.sin(S.time * 5 + shard.x) * 2, 0.8, S.time);
  }
  GLOWCAP_SPOTS.forEach(([x, y], i) => drawGlowcap(ctx, x, y, S.time, S.glowcapsTaken.has(i)));
  // odd blue flowers mark the buried chest
  if (!S.chestsOpened['buried-chest']) {
    for (let i = 0; i < 9; i++) {
      const a = i * Math.PI * 2 / 9;
      const fx = 612 + Math.cos(a) * 52, fy = 3168 + Math.sin(a) * 34;
      ctx.fillStyle = '#5e8fe8';
      for (let petal = 0; petal < 5; petal++) {
        const pa = petal * Math.PI * 2 / 5;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(pa) * 4.4, fy + Math.sin(pa) * 4.4, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffe98a';
      ctx.beginPath(); ctx.arc(fx, fy, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  // y-sorted tall things: trees, buildings, people, foes, the hero
  const drawables = [];
  for (const t of view.trees) drawables.push({ y: t.y + 8, draw: () => drawTree(ctx, t, S.time) });
  for (const r of view.rocks) drawables.push({ y: r.y + 8, draw: () => drawRock(ctx, r) });
  for (const h of HOUSES) {
    if (Math.abs(h.x - cam.x) < 820 && Math.abs(h.y - cam.y) < 560) {
      drawables.push({ y: h.y + h.h / 2, draw: () => drawHouse(ctx, h, S.time) });
    }
  }
  const landmarkDraws = [
    [LANDMARKS.windmill, 104, () => drawWindmill(ctx, S.time)],
    [LANDMARKS.temple, 128, () => drawTemple(ctx, S.time)],
    [LANDMARKS.iceCave, 84, () => drawIceCaveMouth(ctx, S.time)],
    [LANDMARKS.summitShrine, 72, () => drawSummitShrine(ctx, S.time, S.bellRung)],
    [LANDMARKS.marketStall, 54, () => drawMarketStall(ctx, S.time)],
    [LANDMARKS.standingStones, 44, () => drawStandingStones(ctx, S.time, S.dayPhase > 0.58)],
    [LANDMARKS.waterfall, 132, () => drawWaterfall(ctx, S.time)],
    [LANDMARKS.harbour, 44, () => drawHarbourDock(ctx, S.time)],
  ];
  for (const [mark, yOff, draw] of landmarkDraws) {
    if (Math.abs(mark.x - cam.x) < 940 && Math.abs(mark.y - cam.y) < 640) {
      drawables.push({ y: mark.y + yOff, draw });
    }
  }
  for (const beacon of BEACONS) {
    if (Math.abs(beacon.x - cam.x) < 820 && Math.abs(beacon.y - cam.y) < 700) {
      drawables.push({
        y: beacon.y + 26,
        draw: () => drawBeacon(ctx, beacon, S.beaconsLit[beacon.id], S.time, S.dayPhase > 0.72 || S.dayPhase < 0.06),
      });
    }
  }
  for (const sign of SIGNPOSTS) {
    if (Math.abs(sign.x - cam.x) < 720 && Math.abs(sign.y - cam.y) < 480) {
      drawables.push({ y: sign.y + 16, draw: () => drawSignpost(ctx, sign) });
    }
  }
  for (const chest of CHEST_DEFS.filter(c => c.where === 'world')) {
    if (Math.abs(chest.x - cam.x) < 720 && Math.abs(chest.y - cam.y) < 480) {
      drawables.push({ y: chest.y + 16, draw: () => drawChest(ctx, chest, !!S.chestsOpened[chest.id], S.time) });
    }
  }
  for (const npc of S.npcs) {
    if (Math.abs(npc.x - cam.x) < 720 && Math.abs(npc.y - cam.y) < 480) {
      drawables.push({ y: npc.y + 16, draw: () => drawVillager(ctx, npc, S.time) });
    }
  }
  for (const foe of S.foes) {
    if (foe.dead) continue;
    if (Math.abs(foe.x - cam.x) < 720 && Math.abs(foe.y - cam.y) < 480) {
      drawables.push({
        y: foe.y + 14,
        draw: () => {
          if (foe.flash > 0) ctx.globalAlpha = 0.55;
          if (foe.kind === 'slime') drawSlime(ctx, foe, S.time);
          else if (foe.kind === 'scorpion') drawScorpion(ctx, foe, S.time);
          else drawWisp(ctx, foe, S.time);
          ctx.globalAlpha = 1;
          drawFoeHealthBar(ctx, foe);
        },
      });
    }
  }
  for (const sheep of S.sheep) {
    if (Math.abs(sheep.x - cam.x) < 720 && Math.abs(sheep.y - cam.y) < 480) {
      drawables.push({ y: sheep.y + 14, draw: () => drawSheep(ctx, sheep, S.time) });
    }
  }
  for (const chicken of S.chickens) {
    if (Math.abs(chicken.x - cam.x) < 720 && Math.abs(chicken.y - cam.y) < 480) {
      drawables.push({ y: chicken.y + 8, draw: () => drawChicken(ctx, chicken, S.time) });
    }
  }
  drawables.push({
    y: S.vehicle.y + 24,
    draw: () => drawSailCart(ctx, S.vehicle, S.time, S.vehicle.riding),
  });
  if (S.mode !== 'title') {
    drawables.push({
      y: S.player.y + 18,
      draw: () => {
        if (S.vehicle.riding) {
          const seated = { ...S.player, y: S.player.y - 16, moving: false };
          drawHero(ctx, seated, S.time);
        } else {
          drawHero(ctx, S.player, S.time);
        }
        drawCarriedQuestItem();
      },
    });
  }
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  // butterflies and birds above it all
  for (const b of S.butterflies) {
    if (Math.abs(b.x - cam.x) < 700 && Math.abs(b.y - cam.y) < 440) drawButterfly(ctx, b, S.time);
  }
  drawParticles();
  ctx.restore();
  // sky life in screen space
  for (const bird of S.birds) {
    const bx = bird.x - cam.x + VIEW.w / 2;
    const by = bird.y - cam.y + VIEW.h / 2;
    if (bx > -40 && bx < VIEW.w + 40 && by > 40 && by < VIEW.h) {
      drawBirdFlock(ctx, { x: bx, y: by, seed: bird.seed }, S.time);
    }
  }
}

function drawCarriedQuestItem() {
  const p = S.player;
  if (S.questStep === 2 && S.lensTaken) {
    const x = p.x - 24, y = p.y - 34 + Math.sin(S.time * 3) * 3;
    ctx.fillStyle = 'rgba(255,180,80,0.4)';
    ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath(); ctx.ellipse(x, y, 8, 12, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c97e1e';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  if (S.questStep === 3 && S.sigilTaken) {
    const x = p.x - 24, y = p.y - 36 + Math.sin(S.time * 3) * 3;
    ctx.fillStyle = 'rgba(255,217,94,0.45)';
    ctx.beginPath(); ctx.arc(x, y, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffcf5e';
    ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c97e1e';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.strokeStyle = '#f2a63c';
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + S.time * 0.8;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13);
      ctx.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18);
      ctx.stroke();
    }
  }
}

function drawWaterShimmer(cam) {
  const rng = makeRng(1357);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const gx = Math.floor((cam.x - 680) / 130) + Math.floor(rng() * 11);
    const gy = Math.floor((cam.y - 420) / 130) + Math.floor(rng() * 8);
    const x = gx * 130 + ((gx * 37 + gy * 91) % 70);
    const y = gy * 130 + ((gx * 53 + gy * 29) % 70);
    const kind = waterKindAt(x, y);
    if (!kind || kind === 'ice') continue;
    const ph = Math.sin(S.time * 2.2 + gx * 1.7 + gy * 2.3);
    if (ph < 0.25) continue;
    ctx.globalAlpha = (ph - 0.25) * 0.8;
    ctx.beginPath();
    ctx.moveTo(x - 14, y);
    ctx.quadraticCurveTo(x, y - 4, x + 14, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // fish leaping in Frostmere Lake
  if (Math.abs(4040 - cam.x) < 1100 && Math.abs(820 - cam.y) < 700) {
    for (let i = 0; i < 3; i++) {
      const cycle = (S.time * 0.24 + i * 0.37) % 1;
      if (cycle > 0.32) continue;
      const t = cycle / 0.32;
      const fx = 3720 + i * 300 + t * 90;
      const fy = 760 + i * 90 - Math.sin(t * Math.PI) * 54;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate((t - 0.5) * 1.5);
      ctx.fillStyle = '#7ab8d8';
      ctx.beginPath(); ctx.ellipse(0, 0, 17, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-15, 0); ctx.lineTo(-26, -8); ctx.lineTo(-26, 8);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(9, -2, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(3720 + i * 300 + (t < 0.5 ? 0 : 90), 760 + i * 90, 12 + t * 22, 4 + t * 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawParticles() {
  for (const pt of S.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawInterior() {
  ctx.fillStyle = '#10161e';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.save();
  ctx.translate((VIEW.w - ROOM.w) / 2, (VIEW.h - ROOM.h) / 2);
  drawInteriorRoom(ctx, S.interior, S, S.time);
  const drawables = [];
  for (const chest of CHEST_DEFS.filter(c => c.where === S.interior)) {
    drawables.push({ y: chest.y + 16, draw: () => drawChest(ctx, chest, !!S.chestsOpened[chest.id], S.time) });
  }
  if (S.interior === 'windmill' && !S.lensTaken) {
    drawables.push({
      y: 404,
      draw: () => {
        ctx.fillStyle = '#8d99a1';
        ctx.beginPath();
        ctx.moveTo(468, 404);
        ctx.lineTo(480, 352);
        ctx.lineTo(520, 352);
        ctx.lineTo(532, 404);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#c3d0d9';
        ctx.beginPath(); ctx.ellipse(500, 352, 21, 7, 0, 0, Math.PI * 2); ctx.fill();
        const bob = Math.sin(S.time * 2.6) * 4;
        const glow = ctx.createRadialGradient(500, 322 + bob, 2, 500, 322 + bob, 52);
        glow.addColorStop(0, 'rgba(255,190,90,0.9)');
        glow.addColorStop(1, 'rgba(255,150,50,0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(500, 322 + bob, 52, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffb84d';
        ctx.beginPath(); ctx.ellipse(500, 322 + bob, 13, 20, 0.35, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#c97e1e';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath(); ctx.ellipse(495, 314 + bob, 4, 8, 0.35, 0, Math.PI * 2); ctx.fill();
      },
    });
  }
  if (S.interior === 'temple') {
    for (const brazier of BRAZIERS) {
      const lit = S.sigilTaken || BRAZIER_ORDER.indexOf(brazier.symbol) < S.braziersLit;
      drawables.push({ y: brazier.y + 24, draw: () => drawBrazier(ctx, brazier, lit, S.time) });
    }
    if (S.sigilTaken) {
      drawables.push({
        y: 260,
        draw: () => {
          ctx.fillStyle = '#ffcf5e';
          ctx.beginPath(); ctx.arc(500, 196, 15, 0, Math.PI * 2); ctx.fill();
        },
      });
    }
  }
  if (S.interior === 'iceCave') {
    for (const [x, y] of [[340, 330], [660, 330]]) {
      drawables.push({
        y: y + 26,
        draw: () => {
          ctx.fillStyle = '#5a7488';
          ctx.beginPath();
          ctx.moveTo(x - 26, y + 26);
          ctx.lineTo(x - 18, y - 44);
          ctx.quadraticCurveTo(x, y - 58, x + 18, y - 44);
          ctx.lineTo(x + 26, y + 26);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(160,225,255,0.85)';
          ctx.lineWidth = 2.6;
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(x - 12, y - 24 + i * 16);
            ctx.lineTo(x + 12, y - 24 + i * 16);
            ctx.stroke();
          }
        },
      });
    }
  }
  drawables.push({ y: S.player.y + 18, draw: () => drawHero(ctx, S.player, S.time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  drawParticles();
  ctx.restore();
  // cave darkness unless the lantern is lit
  if (S.interior === 'iceCave') {
    const px = S.player.x + (VIEW.w - ROOM.w) / 2;
    const py = S.player.y + (VIEW.h - ROOM.h) / 2;
    const radius = S.upgrades.lantern ? 430 : 235;
    const dark = ctx.createRadialGradient(px, py, radius * 0.34, px, py, radius);
    dark.addColorStop(0, 'rgba(6,12,20,0)');
    dark.addColorStop(1, 'rgba(6,12,20,0.88)');
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
}

function drawDayTintAndWeather() {
  const phase = S.dayPhase;
  let darkness = 0;
  if (phase > 0.66 && phase < 0.82) darkness = (phase - 0.66) / 0.16;
  else if (phase >= 0.82 || phase < 0.03) darkness = 1;
  else if (phase >= 0.03 && phase < 0.14) darkness = 1 - (phase - 0.03) / 0.11;
  if (darkness > 0.02 && !S.interior) {
    ctx.fillStyle = `rgba(18,24,58,${darkness * 0.42})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    // warm pools of light: hero lantern, lit beacons in view
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const px = S.player.x - S.camera.x + VIEW.w / 2;
    const py = S.player.y - S.camera.y + VIEW.h / 2;
    const radius = S.upgrades.lantern ? 300 : 170;
    const glow = ctx.createRadialGradient(px, py, 8, px, py, radius);
    glow.addColorStop(0, `rgba(255,190,100,${0.34 * darkness})`);
    glow.addColorStop(1, 'rgba(255,190,100,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(px, py, radius, 0, Math.PI * 2); ctx.fill();
    for (const beacon of BEACONS) {
      if (!S.beaconsLit[beacon.id]) continue;
      const bx = beacon.x - S.camera.x + VIEW.w / 2;
      const by = beacon.y - 120 - S.camera.y + VIEW.h / 2;
      if (bx < -260 || bx > VIEW.w + 260 || by < -260 || by > VIEW.h + 260) continue;
      const bg = ctx.createRadialGradient(bx, by, 8, bx, by, 280);
      bg.addColorStop(0, `rgba(255,170,80,${0.4 * darkness})`);
      bg.addColorStop(1, 'rgba(255,170,80,0)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(bx, by, 280, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // fireflies drifting at dusk
    if (darkness > 0.4) {
      const rng = makeRng(777);
      for (let i = 0; i < 26; i++) {
        const fx = (rng() * VIEW.w + Math.sin(S.time * 0.6 + i * 2.4) * 30 + VIEW.w) % VIEW.w;
        const fy = (rng() * VIEW.h + Math.cos(S.time * 0.45 + i * 1.9) * 24 + VIEW.h) % VIEW.h;
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(S.time * 1.8 + i * 3.1));
        ctx.fillStyle = `rgba(220,255,150,${tw * darkness * 0.85})`;
        ctx.beginPath(); ctx.arc(fx, fy, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  if (S.interior) return;
  const region = regionAt(S.player.x, S.player.y).id;
  // Whisperpine rain comes and goes; Frostmere snows softly
  const rainCycle = (S.time % 95) / 95;
  if (region === 'forest' && rainCycle < 0.42 && S.mode === 'play') {
    ctx.strokeStyle = 'rgba(180,215,245,0.55)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    const rng = makeRng(31337);
    for (let i = 0; i < 110; i++) {
      const rx = (rng() * (VIEW.w + 160) + S.time * 190) % (VIEW.w + 160) - 80;
      const ry = (rng() * VIEW.h + S.time * 640) % VIEW.h;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 17);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(70,95,120,0.14)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  if (region === 'frost' && S.mode === 'play') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const rng = makeRng(2468);
    for (let i = 0; i < 90; i++) {
      const fx = (rng() * VIEW.w + Math.sin(S.time * 0.9 + i) * 26 + VIEW.w) % VIEW.w;
      const fy = (rng() * VIEW.h + S.time * (36 + (i % 5) * 9)) % VIEW.h;
      ctx.globalAlpha = 0.4 + (i % 4) * 0.16;
      ctx.beginPath(); ctx.arc(fx, fy, 1.8 + (i % 3), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // gentle vignette to frame the vale
  const vignette = ctx.createRadialGradient(640, 360, 420, 640, 360, 820);
  vignette.addColorStop(0, 'rgba(20,26,20,0)');
  vignette.addColorStop(1, 'rgba(20,26,20,0.24)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function render() {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  setNamePlatesSuppressed(S.mode === 'won');
  setNamePlateView(S.camera, S.cameraZoom, !S.interior);
  if (S.interior) {
    drawInterior();
  } else {
    drawWorld();
    drawHorizon(ctx, S.camera, S.time, S.dayPhase);
  }
  drawDayTintAndWeather();
  if (S.mode === 'title') {
    drawTitleScreen(ctx, S, mouse);
    return;
  }
  drawObjectiveArrow(ctx, S);
  if (S.mode === 'play' && !S.mapOpen) drawHud(ctx, S);
  if (!S.interior && !S.mapOpen) drawMinimap(ctx, S);
  if (!S.mapOpen) drawBanner(ctx, S);
  if (S.shotPose === 'shot1') drawCoverTitlePlate(ctx);
  drawInteractPrompt(ctx, S);
  drawToasts(ctx, S);
  if (S.mapOpen) drawFullMap(ctx, S);
  if (S.shopOpen) drawShopPanel(ctx, S, mouse);
  drawDialogueBox(ctx, S);
  if (S.helpOpen) drawHelpOverlay(ctx);
  if (S.paused) drawPauseOverlay(ctx, S);
  if (S.mode === 'dead') drawDeathScreen(ctx, S);
  if (S.mode === 'won') drawWinScreen(ctx, S);
}

// ---------- screenshot poses ----------
// #shot1..#shot4 stage real moments of the game for the cover sheet.
function applyShotPose(name) {
  S.shotPose = name;
  resetWorld();
  S.mode = 'play';
  if (name === 'shot1') {
    // cover: title ribbon up top, windmill sails whole beneath it and
    // clear of the minimap, hero large in the foreground with Mira + Wren
    S.time = 0.55; // sails rest in a clean diagonal cross
    S.cameraZoom = 1.12;
    S.questStep = 2;
    S.lensTaken = true;
    S.shards = 34;
    S.player.x = 845;
    S.player.y = 2345;
    S.player.face = -0.5;
    S.player.aim = -0.5;
    S.camera.x = 1036;
    S.camera.y = 2202;
    const mira = S.npcs.find(n => n.id === 'mira');
    mira.x = 760; mira.y = 2390; mira.face = 0.5;
    const wren = S.npcs.find(n => n.id === 'wren');
    wren.x = 1010; wren.y = 2410;
    S.dayPhase = 0.3;
    S.side.parcel = 'carrying';
    // no region banner here: the title ribbon carries the top of frame
  } else if (name === 'shot2') {
    S.time = 1.2;
    S.questStep = 2;
    S.lensTaken = true;
    S.shards = 58;
    S.discoveries = 1;
    S.player.x = 4060;
    S.player.y = 2820;
    S.player.face = -0.35;
    S.player.aim = -0.35;
    S.vehicle.x = 3880;
    S.vehicle.y = 2860;
    S.vehicle.angle = -0.32;
    S.camera.x = 4130;
    S.camera.y = 2560;
    S.dayPhase = 0.42;
    S.showBanner('Sunbaked Canyon', '', 60);
    const scorpions = S.foes.filter(f => f.kind === 'scorpion');
    scorpions[0].x = 4240; scorpions[0].y = 2830; scorpions[0].face = 2.6;
    scorpions[1].x = 3960; scorpions[1].y = 2680; scorpions[1].face = 0.8;
  } else if (name === 'shot3') {
    S.time = 0.8;
    S.questStep = 3;
    S.lensTaken = true;
    S.sigilTaken = true;
    S.shards = 73;
    S.discoveries = 2;
    S.player.x = 3560;
    S.player.y = 1408;
    S.player.face = -0.7;
    S.side.parcel = 'done';
    S.side.glowcaps = 'gathering';
    S.glowcapsHeld = 3;
    S.side.sheep = 'seeking';
    S.side.sheepFound = 2;
    S.mapOpen = true;
    S.dayPhase = 0.36;
  } else if (name === 'shot4') {
    S.time = 2.0;
    S.questStep = 6;
    S.lensTaken = true;
    S.sigilTaken = true;
    S.bellRung = true;
    S.beaconsLit = { meadow: true, canyon: true, frost: true };
    S.shards = 96;
    S.shardsCollected = 214;
    S.discoveries = 3;
    S.sideDone = 3;
    S.foesDefeated = 17;
    S.playTime = 1122;
    S.player.x = LANDMARKS.summitShrine.x - 30;
    S.player.y = LANDMARKS.summitShrine.y + 96;
    S.player.face = -Math.PI / 2;
    // shrine clear of the minimap, frost beacon clear of the win panel
    S.camera.x = 4520;
    S.camera.y = 500;
    S.dayPhase = 0.72;
    S.mode = 'won';
  }
  refreshQuestMarks(S);
  S.banner && (S.banner.t = Math.min(S.banner.t, 60));
}

// ---------- boot ----------
resetWorld();
try {
  S.hasSave = !!localStorage.getItem(SAVE_KEY);
} catch { S.hasSave = false; }
const hash = window.location.hash.replace('#', '');
if (['shot1', 'shot2', 'shot3', 'shot4'].includes(hash)) applyShotPose(hash);
document.getElementById('loading-note').remove();

let lastTimestamp = performance.now();
function frame(now) {
  let dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (S.hitStop > 0) {
    S.hitStop -= dt;
    dt *= 0.16;
  }
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small probe for automated playtests: read state, teleport for reach,
// but every interaction still goes through real keys and mouse.
window.__embervale = {
  state: S,
  summary() {
    const { step, target } = currentObjective(S);
    return {
      mode: S.mode,
      questStep: S.questStep,
      questTitle: step.title,
      target: target ? { x: Math.round(target.x), y: Math.round(target.y), label: target.label } : null,
      x: Math.round(S.player.x),
      y: Math.round(S.player.y),
      hp: S.player.hp,
      maxHp: S.player.maxHp,
      shards: S.shards,
      beaconsLit: { ...S.beaconsLit },
      discoveries: S.discoveries,
      sideDone: S.sideDone,
      riding: S.vehicle.riding,
      cartX: Math.round(S.vehicle.x),
      cartY: Math.round(S.vehicle.y),
      cartSpeed: Math.round(S.vehicle.speed),
      mapOpen: S.mapOpen,
      shopOpen: S.shopOpen,
      dialogue: S.dialogue ? S.dialogue.name : null,
      paused: S.paused,
      helpOpen: S.helpOpen,
      muted: S.muted,
      interior: S.interior,
      prompt: S.prompt,
      foesAlive: S.foes.filter(f => !f.dead).length,
      upgrades: { ...S.upgrades },
      side: { ...S.side },
      glowcapsHeld: S.glowcapsHeld,
      lensTaken: S.lensTaken,
      sigilTaken: S.sigilTaken,
      braziersLit: S.braziersLit,
    };
  },
  teleport(x, y) {
    S.player.x = x;
    S.player.y = y;
    S.player.vx = 0;
    S.player.vy = 0;
    if (!S.interior) { S.camera.x = x; S.camera.y = y; }
  },
  giveShards(n) { S.shards += n; },
  setQuest(step) { S.questStep = step; refreshQuestMarks(S); },
  start() { resetWorld(); beginPlay(true); },
};
