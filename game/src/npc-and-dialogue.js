// npc-and-dialogue.js — the people of Embervale: who they are, what they
// say, and how talking to them moves the quest and side tasks along.

import { advanceQuest, completeSideTask } from './quest-chain.js';

export function openDialogue(S, name, pages, onDone = null) {
  S.dialogue = { name, pages, page: 0, chars: 0, onDone };
  S.sfx.talk();
}

export function advanceDialogue(S) {
  const d = S.dialogue;
  if (!d) return;
  const full = d.pages[d.page];
  if (d.chars < full.length) {
    d.chars = full.length;
    return;
  }
  d.page++;
  d.chars = 0;
  S.sfx.talk();
  if (d.page >= d.pages.length) {
    S.dialogue = null;
    if (d.onDone) d.onDone();
  }
}

// Quest markers float over heads so the route reads at a glance.
export function refreshQuestMarks(S) {
  for (const npc of S.npcs) {
    npc.questMark = null;
    if (npc.id === 'mira' && S.questStep === 0) npc.questMark = '!';
    if (npc.id === 'mira' && S.side.glowcaps === 'gathering' && S.glowcapsHeld >= 5) npc.questMark = '?';
    if (npc.id === 'tam' && S.side.parcel === 'none') npc.questMark = '!';
    if (npc.id === 'asha' && S.side.parcel === 'carrying') npc.questMark = '?';
    if (npc.id === 'sana' && S.side.sheep === 'none') npc.questMark = '!';
    if (npc.id === 'sana' && S.side.sheep === 'seeking' && S.side.sheepFound >= 3) npc.questMark = '?';
    if (npc.id === 'pip' && S.side.pip === 'seeking') npc.questMark = '?';
  }
}

export function talkToNpc(S, npc) {
  npc.face = Math.atan2(S.player.y - npc.y, S.player.x - npc.x);
  switch (npc.id) {
    case 'mira': return talkToElderMira(S);
    case 'bram': return talkToBram(S);
    case 'sana': return talkToSana(S);
    case 'tam': return talkToOldTam(S);
    case 'asha': return talkToHermitAsha(S);
    case 'pip': return talkToPip(S);
    case 'wren': return talkToWren(S);
    default: openDialogue(S, npc.name, ['A fine day in Embervale.']);
  }
}

function talkToElderMira(S) {
  if (S.questStep === 0) {
    openDialogue(S, 'Elder Mira', [
      'Ah, there you are. Look north, child — the three beacons are dark, and winter walks closer every night.',
      'Long ago the Ember Lens focused their fire. It sleeps in the Old Windmill, north of the village. Bring it back to the light.',
      'Take the Lens to the Canyon Temple, east along the road. Its braziers will wake the Sun Sigil — then the summit, then the beacons.',
      'Mind the slimes in Whisperpine and the scorpions in the canyon. Click or press J to swing your sword. And take Bram’s sail-cart if your feet tire!',
    ], () => advanceQuest(S, 1));
    return;
  }
  if (S.side.glowcaps === 'none') {
    openDialogue(S, 'Elder Mira', [
      'One more kindness, if your road bends west: glowcap mushrooms grow in the grove across the river bridge.',
      'Five of them make a poultice for my old knees. They glow teal — you cannot miss them.',
    ], () => { S.side.glowcaps = 'gathering'; S.toast('Side task: gather 5 glowcap mushrooms west across the bridge'); S.saveGame(); });
    return;
  }
  if (S.side.glowcaps === 'gathering' && S.glowcapsHeld >= 5) {
    openDialogue(S, 'Elder Mira', [
      'Five glowcaps, still shining! My knees thank you, and so does the vale.',
    ], () => {
      S.glowcapsHeld -= 5;
      S.side.glowcaps = 'done';
      completeSideTask(S, 25, 'Glowcaps delivered to Elder Mira');
    });
    return;
  }
  const hints = {
    1: 'The windmill door faces south. The Lens rests inside, past the great gear.',
    2: 'East, always east, to the temple. Read its mural before you touch a brazier.',
    3: 'Across the frozen lake the ice will carry you fast — steer gently, it is slick.',
    4: 'Meadow, canyon, frost — any order. The gold marker on your map knows the way.',
    5: 'Ring the summit bell, and let the whole vale hear that we are lit again.',
    6: 'You did it. The beacons burn, the roads are safe, and Embervale sings your name.',
  };
  openDialogue(S, 'Elder Mira', [hints[Math.min(S.questStep, 6)]]);
}

function talkToBram(S) {
  openDialogue(S, 'Bram the Trader', [
    'Sun Shards for fine goods, friend! Boots, charms, a lantern for dark caves, a hotter blade.',
    'Step up to my stall and press E to browse. Shards glint along every road — the long way round pays best.',
  ]);
}

function talkToSana(S) {
  if (S.side.sheep === 'none') {
    openDialogue(S, 'Sana the Shepherd', [
      'Oh! Three of my sheep have wandered off again — one west, one east, one south toward the harbour road.',
      'Walk up to each and give it a nudge; they will trot home. I will pay in Sun Shards, honest.',
    ], () => { S.side.sheep = 'seeking'; S.toast('Side task: find Sana’s 3 lost sheep around the meadows'); S.saveGame(); });
    return;
  }
  if (S.side.sheep === 'seeking' && S.side.sheepFound >= 3) {
    openDialogue(S, 'Sana the Shepherd', [
      'All three home, wool intact! You are a shepherd at heart.',
    ], () => { S.side.sheep = 'done'; completeSideTask(S, 20, 'Sana’s sheep are home'); });
    return;
  }
  if (S.side.sheep === 'seeking') {
    openDialogue(S, 'Sana the Shepherd', [
      `Still ${3 - S.side.sheepFound} sheep out there. They wear a puzzled look — hard to miss.`,
    ]);
    return;
  }
  openDialogue(S, 'Sana the Shepherd', ['The flock is fat and happy. Mind you do not step in anything.']);
}

function talkToOldTam(S) {
  if (S.side.parcel === 'none') {
    openDialogue(S, 'Old Tam', [
      'See my sail-cart yonder? Wind in the sail, wheels on the road — fastest legs in the vale. Press E to climb aboard.',
      'And if your road runs east: this parcel is for Hermit Asha at the Canyon Temple steps. Tea, mostly. She pays fair.',
    ], () => { S.side.parcel = 'carrying'; S.toast('Side task: deliver Tam’s parcel to Hermit Asha at the Canyon Temple'); S.saveGame(); });
    return;
  }
  openDialogue(S, 'Old Tam', [
    'The sail-cart loves a straight road and hates deep water. Shift makes her fly — well, roll faster, anyway.',
    'Fish jump in Frostmere Lake at dawn. Pretty, that. Cold, mind.',
  ]);
}

function talkToHermitAsha(S) {
  if (S.side.parcel === 'carrying') {
    openDialogue(S, 'Hermit Asha', [
      'Tea from Tam! The old sailor remembers. The temple thanks you, traveller.',
      'A word of wisdom for the road: the mural inside tells the brazier order. Sun first — always sun first.',
    ], () => { S.side.parcel = 'done'; completeSideTask(S, 30, 'Parcel delivered to Hermit Asha'); });
    return;
  }
  openDialogue(S, 'Hermit Asha', [
    'I keep the temple steps swept and the scorpions discouraged. Mostly.',
    'They say a chest sleeps behind Whisper Falls, and the standing stones give up shards at dusk. I say: look, and see.',
  ]);
}

function talkToPip(S) {
  if (S.side.pip === 'seeking') {
    openDialogue(S, 'Pip', [
      'You found me! I chased a butterfly and the pines all look the same…',
      'I know the way home now — follow the road south over the bridge. Tell Elder Mira I am safe!',
    ], () => {
      S.side.pip = 'done';
      const pip = S.npcs.find(n => n.id === 'pip');
      if (pip) { pip.x = 1060; pip.y = 2720; pip.homeX = 1060; pip.homeY = 2720; }
      completeSideTask(S, 20, 'Pip is safe back in the village');
    });
    return;
  }
  openDialogue(S, 'Pip', ['I am NOT lost. I am exploring. There is a difference.']);
}

function talkToWren(S) {
  if (S.side.pip === 'none') {
    openDialogue(S, 'Wren', [
      'Pip went into Whisperpine Forest this morning and has not come back!',
      'North over the bridge, past the mushroom grove. Please find him — the slimes are squishy but rude.',
    ], () => { S.side.pip = 'seeking'; S.toast('Side task: find Pip in Whisperpine Forest'); S.saveGame(); });
    return;
  }
  openDialogue(S, 'Wren', [
    'Press M for the big map. The gold line is your quest route — even I cannot get lost with that.',
    'At night the fireflies come out by the river. And the beacons look SO pretty lit.',
  ]);
}
