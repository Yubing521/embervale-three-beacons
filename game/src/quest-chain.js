// quest-chain.js — the story of the Three Beacons: six steps that carry
// the player through every region, plus the side tasks the vale offers.

import { LANDMARKS, BEACONS } from './world-map-data.js';

// The main quest. Each step knows its tracker text and where its marker
// sits in the world, so HUD, minimap and full map all agree.
export const QUEST_STEPS = [
  {
    title: 'The Elder’s Request',
    text: 'Speak with Elder Mira in Ember Village',
    target: () => ({ x: 952, y: 2772, label: 'Elder Mira' }),
  },
  {
    title: 'The Ember Lens',
    text: 'Recover the Ember Lens from the Old Windmill (north of the village)',
    target: () => ({ x: LANDMARKS.windmill.door.x, y: LANDMARKS.windmill.door.y, label: 'Old Windmill' }),
  },
  {
    title: 'The Sun Sigil',
    text: 'Carry the Lens to the Canyon Temple and light its braziers in mural order',
    target: () => ({ x: LANDMARKS.temple.door.x, y: LANDMARKS.temple.door.y, label: 'Canyon Temple' }),
  },
  {
    title: 'Across Frostmere',
    text: 'Carry the Sun Sigil across Frostmere Lake to the Summit Shrine altar',
    target: () => ({ x: LANDMARKS.summitShrine.x, y: LANDMARKS.summitShrine.y + 44, label: 'Summit Shrine' }),
  },
  {
    title: 'Light the Three Beacons',
    text: 'Light the Meadow, Canyon and Frost beacons (any order)',
    target: (S) => {
      const next = BEACONS.find(b => !S.beaconsLit[b.id]) || BEACONS[0];
      return { x: next.x, y: next.y - 60, label: next.name };
    },
  },
  {
    title: 'Ring the Summit Bell',
    text: 'Return to the Summit Shrine and ring the great bell',
    target: () => ({ x: LANDMARKS.summitShrine.x, y: LANDMARKS.summitShrine.y - 40, label: 'Summit Bell' }),
  },
  {
    title: 'The Vale Ablaze',
    text: 'The Three Beacons burn again. Embervale is yours to wander.',
    target: () => null,
  },
];

export function currentObjective(S) {
  const step = QUEST_STEPS[Math.min(S.questStep, QUEST_STEPS.length - 1)];
  return { step, target: step.target(S) };
}

export function advanceQuest(S, toStep, bannerText) {
  if (S.questStep >= toStep) return;
  S.questStep = toStep;
  S.sfx.quest();
  const step = QUEST_STEPS[toStep];
  S.showBanner(step.title, bannerText || step.text, 4.2);
  S.toast(`Quest updated: ${step.text}`);
  S.saveGame();
}

// Side tasks: small kindnesses that reward noticing the world.
export function sideTaskLines(S) {
  const lines = [];
  const side = S.side;
  if (side.parcel === 'carrying') lines.push('Parcel for Hermit Asha at the Canyon Temple');
  if (side.glowcaps === 'gathering') lines.push(`Glowcap mushrooms for Elder Mira: ${Math.min(S.glowcapsHeld, 5)}/5`);
  if (side.sheep === 'seeking') lines.push(`Sana’s lost sheep found: ${side.sheepFound}/3`);
  if (side.pip === 'seeking') lines.push('Find Pip, lost somewhere in Whisperpine Forest');
  return lines;
}

export function completeSideTask(S, reward, message) {
  S.shards += reward;
  S.sideDone++;
  S.sfx.quest();
  S.toast(`${message}  (+${reward} Sun Shards)`);
  S.saveGame();
}

// The temple puzzle: four braziers, one mural order — Sun, River, Star, Flame.
export const BRAZIER_ORDER = ['sun', 'river', 'star', 'flame'];
export const BRAZIERS = [
  { symbol: 'river', x: 300, y: 330 },
  { symbol: 'flame', x: 700, y: 330 },
  { symbol: 'sun', x: 300, y: 500 },
  { symbol: 'star', x: 700, y: 500 },
];

export function lightBrazier(S, brazier) {
  if (S.sigilTaken) {
    S.toast('The braziers burn steady. The Sun Sigil is yours.');
    return;
  }
  if (S.questStep < 2) {
    S.toast('Cold braziers. The mural above shows an order: Sun, River, Star, Flame.');
    return;
  }
  const expected = BRAZIER_ORDER[S.braziersLit];
  if (brazier.symbol === expected) {
    S.braziersLit++;
    S.sfx.brazier();
    S.burst(brazier.x, brazier.y - 40, '#ffb84d', 22);
    if (S.braziersLit >= BRAZIER_ORDER.length) {
      S.sigilTaken = true;
      S.sfx.beacon();
      S.showBanner('The Sun Sigil', 'The altar opens. Carry the Sigil across Frostmere to the Summit Shrine.', 4.6);
      advanceQuest(S, 3);
    } else {
      S.toast(`The ${brazier.symbol} brazier catches! (${S.braziersLit}/4)`);
    }
  } else {
    S.braziersLit = 0;
    S.sfx.denied();
    S.shake = Math.max(S.shake, 5);
    S.toast('Wrong order — the flames gutter out. The mural reads: Sun, River, Star, Flame.');
  }
  S.saveGame();
}

export function lightBeacon(S, beacon) {
  if (S.beaconsLit[beacon.id]) {
    S.toast(`The ${beacon.name} already burns bright.`);
    return;
  }
  if (S.questStep < 4) {
    S.toast(`The ${beacon.name} is cold. It will only catch once the Sun Sigil rests on the summit altar.`);
    return;
  }
  S.beaconsLit[beacon.id] = true;
  S.sfx.beacon();
  S.burst(beacon.x, beacon.y - 120, '#ffb84d', 46);
  S.shake = Math.max(S.shake, 4);
  const litCount = BEACONS.filter(b => S.beaconsLit[b.id]).length;
  if (litCount >= 3) {
    S.showBanner('All Three Beacons Lit', 'Now ring the great bell at the Summit Shrine.', 4.6);
    advanceQuest(S, 5);
  } else {
    S.showBanner(`${beacon.name} Lit`, `${litCount} of 3 beacons burn. Follow the gold marker to the next.`, 3.6);
  }
  S.saveGame();
}

export function placeSigilOnAltar(S) {
  if (S.questStep === 3) {
    S.sfx.beacon();
    S.burst(LANDMARKS.summitShrine.x, LANDMARKS.summitShrine.y, '#ffd95e', 40);
    S.showBanner('The Sigil Rests', 'Light runs down the mountain. The Three Beacons can catch fire now — in any order.', 4.8);
    advanceQuest(S, 4);
    return true;
  }
  if (S.questStep < 3) {
    S.toast('An empty altar, carved with a sun. Something belongs here.');
    return true;
  }
  return false;
}

export function ringSummitBell(S) {
  const litCount = BEACONS.filter(b => S.beaconsLit[b.id]).length;
  if (S.questStep >= 6) {
    S.sfx.bell();
    S.toast('The bell rolls over the vale. The beacons answer.');
    return;
  }
  if (S.questStep === 5 && litCount >= 3) {
    S.sfx.bell();
    S.bellRung = true;
    S.questStep = 6;
    S.mode = 'won';
    S.sfx.win();
    S.saveGame();
    return;
  }
  S.sfx.bell();
  S.toast(litCount > 0
    ? `The bell tolls, but only ${litCount} of 3 beacons answer.`
    : 'The great bell tolls over a dark vale. The beacons must burn first.');
}
