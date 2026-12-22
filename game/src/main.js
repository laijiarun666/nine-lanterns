// Nine Lanterns — input, hotspot actions, doors, endings, shot presets.
import { ITEMS, KEEPSAKES, ROOMS } from './data.js';
import {
  S, replaceState, freshState, say, has, give, take, solvePuzzle, learnClue,
  saveGame, loadGame, clearSave, finalScore, rankTitle, earnedMedals,
} from './state.js';
import { draw, hits } from './render.js';
import { openModal, closeModal, handleModal, currentRoomPuzzle } from './puzzles.js';
import {
  ensureAudio, setMuted, clickSound, pickupSound, lockSound, unlockSound,
  bellSound, failSound, flameSound,
} from './audio.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.has('shot');

function goToRoom(room) {
  S.room = room;
  if (!S.visited.includes(room)) S.visited.push(room);
  clickSound(); saveGame();
}

function finishGame(ending) {
  S.ending = ending;
  S.screen = 'ending';
  S.flags.gateOpen = true;
  unlockSound(); saveGame();
}

function startNewNight() {
  clearSave();
  replaceState(freshState());
  S.screen = 'play';
  say('Rain. A locked gate. Nine lanterns going out one by one. Search the hall. 🏮', 6);
  saveGame();
}

function continueNight() {
  const saved = loadGame();
  if (saved) { replaceState(saved); S.screen = saved.ending ? 'ending' : 'play'; }
  else startNewNight();
}

const COMBOS = [
  [['wire', 'magnet'], 'hook', 'Wire wound round lodestone: a magnet hook, deep-reaching. ⚓'],
  [['oil', 'wick'], 'oiledwick', 'Oil soaks the wick through. It will catch at a touch. ✦'],
];

function clickInventory(item) {
  ensureAudio(S.muted);
  if (S.selected && S.selected !== item) {
    const combo = COMBOS.find(([pair]) => pair.includes(S.selected) && pair.includes(item));
    if (combo) {
      take(combo[0][0]); take(combo[0][1]); give(combo[1]);
      S.selected = combo[1]; pickupSound(); say(combo[2]); saveGame(); return;
    }
    say(`${ITEMS[S.selected].name} + ${ITEMS[item].name}: nothing happens.`);
    S.selected = item; clickSound(); return;
  }
  if (S.selected === item) { S.selected = null; say(ITEMS[item].blurb); }
  else { S.selected = item; say(`${ITEMS[item].name} — ${ITEMS[item].blurb}`); clickSound(); }
}

function lockedDoor(message) { lockSound(); say(message); }

function clickDoor(target) {
  const from = S.room;
  if (target === 'study' && from === 'hall' && !S.solved.studydoor) {
    if (has('smallkey')) {
      solvePuzzle('studydoor'); take('smallkey'); unlockSound();
      say('The little wet key turns. The study smells of ink and rain. 書');
      goToRoom('study');
    } else lockedDoor('Locked. The keyhole is small, iron, and recently wet…');
    return;
  }
  if (target === 'apothecary' && !S.flags.herbUnlocked) {
    if (has('herbkey')) {
      S.flags.herbUnlocked = true; take('herbkey'); unlockSound();
      say('Camphor and orange peel: the herb key opens the apothecary. 藥');
      goToRoom('apothecary');
    } else lockedDoor('Locked with a herb-cabinet key. The safe in the study might know.');
    return;
  }
  if (target === 'loft' && !S.solved.scale) {
    lockedDoor('The loft stairs are roped off with a prescription tag: "balance first".'); return;
  }
  if (target === 'kitchen' && !S.solved.stitch) {
    if (has('bronzekey')) { take('bronzekey'); unlockSound(); goToRoom('kitchen'); return; }
    lockedDoor('A bronze lock with a kitchen god on it. No key yet.'); return;
  }
  if (target === 'shrine' && !S.solved.steam) {
    lockedDoor('The shrine latch is a square socket. It wants a crank.'); return;
  }
  if (target === 'cellar' && from === 'shrine' && !S.solved.bells) {
    if (has('cellarkey')) { take('cellarkey'); unlockSound(); goToRoom('cellar'); return; }
    lockedDoor('The cellar stair is chained. A long-toothed key would do.'); return;
  }
  goToRoom(target);
}

function collectBlueprint(id) {
  if (S.flags[`bp_${id}`]) return;
  S.flags[`bp_${id}`] = true;
  S.blueprints += 1;
  pickupSound();
  say(`Blueprint scrap ${Math.min(S.blueprints, 4)}/4 — a mechanism drawing, quartered. ▦`);
  if (S.blueprints === 4) { learnClue('blueprintnote'); say('Four scraps make a whole: a door behind the study shelf, sealed with a jade stamp!', 6); }
  saveGame();
}

const BOOK_ORDER = ['green', 'blue', 'red', 'gold'];
const TABLET_ORDER = ['Shen Bo', 'Shen An', 'Shen Lu', 'Shen Mei', 'Shen Tao'];
const BELL_ORDER = [3, 1, 4, 2, 5];

function clickHotspot(id) {
  const [kind, arg] = id.split(/:(.*)/s).filter(Boolean);
  if (kind === 'door') return clickDoor(arg);
  if (kind === 'keepsake') {
    const keepsake = KEEPSAKES.find((k) => k.id === arg);
    if (keepsake && !S.keepsakes.includes(arg)) {
      S.keepsakes.push(arg); pickupSound();
      say(`Keepsake found: ${keepsake.name} (${S.keepsakes.length}/12) ✦`); saveGame();
    }
    return;
  }
  if (kind === 'blueprint') return collectBlueprint(arg);
  if (kind === 'book') {
    if (S.solved.books) { say('The four books rest in spring order: pine, river, plum, moon.'); return; }
    S.flags.bookSeq = [...(S.flags.bookSeq || []), arg];
    clickSound();
    const seq = S.flags.bookSeq;
    if (BOOK_ORDER[seq.length - 1] !== arg) {
      S.flags.bookSeq = []; failSound();
      say('A wrong spine clicks and all four slide back. The poem knows the order.');
    } else if (seq.length === 4) {
      solvePuzzle('books'); unlockSound();
      say('Pine, river, plum, moon — a drawer sighs open behind the shelf. 暗格');
    } else say(`The ${arg} book sinks in with a soft click (${seq.length}/4).`);
    saveGame(); return;
  }
  if (kind === 'drawer') {
    const n = Number(arg);
    if (S.solved.drawers) { say('Drawer 37 stands open and empty.'); return; }
    if (n === 37) {
      solvePuzzle('drawers'); give('weights'); unlockSound();
      say('Drawer 37: a nested set of brass weights — 1, 2, 4, 8 qian. ⚖');
    } else {
      clickSound();
      say(`Drawer ${n}: ${['dried bark', 'goji berries', 'liquorice root', 'dried peel', 'lotus seeds'][n % 5]}. Not the prescription drawer.`);
    }
    saveGame(); return;
  }
  if (kind === 'tablet') {
    if (S.solved.tablets) { say('Five generations, eldest to youngest, at peace.'); return; }
    const i = Number(arg);
    const order = S.flags.tabletOrder || ['Shen Lu', 'Shen Bo', 'Shen Tao', 'Shen An', 'Shen Mei'];
    if (S.flags.tabletPick === undefined || S.flags.tabletPick === null) {
      S.flags.tabletPick = i; clickSound();
      say(`${order[i]} lifted. Click another tablet to swap them.`);
    } else {
      const j = S.flags.tabletPick;
      [order[i], order[j]] = [order[j], order[i]];
      S.flags.tabletOrder = order; S.flags.tabletPick = null;
      if (order.join() === TABLET_ORDER.join()) {
        solvePuzzle('tablets'); unlockSound();
        if (!has('wick') && !has('oiledwick')) give('wick');
        say('Bo, An, Lu, Mei, Tao. Incense smoke straightens; a drawer under the altar clicks open.');
      } else { clickSound(); say('Swapped. The genealogy scroll remembers the true order.'); }
    }
    saveGame(); return;
  }
  if (kind === 'bell') {
    const n = Number(arg);
    bellSound(n);
    if (S.solved.bells) { say(`Bell ${n} rings clear over the rain.`); return; }
    if (!S.solved.tablets) { say('The bells sound muffled. The tablets stand wrong; the house will not listen.'); return; }
    S.flags.bellSeq = [...(S.flags.bellSeq || []), n];
    const seq = S.flags.bellSeq;
    if (BELL_ORDER[seq.length - 1] !== n) {
      S.flags.bellSeq = []; failSound();
      say('A wrong note. The tune resets — the wall chart keeps it: 3·1·4·2·5.');
    } else if (seq.length === 5) {
      solvePuzzle('bells'); give('cellarkey'); unlockSound();
      say('3-1-4-2-5. A long-toothed cellar key drops from the bell frame. ⚷');
    } else say(`Note ${seq.length} of 5 rings true.`);
    saveGame(); return;
  }
  if (kind === 'vintage') {
    const i = Number(arg);
    const YEARS = [1966, 1958, 1979, 1962, 1971];
    if (S.solved.vintages) { say(`The ${YEARS[i]} rests in its place in the row.`); return; }
    const order = [1, 3, 0, 4, 2]; // 1958, 1962, 1966, 1971, 1979
    S.flags.vintageSeq = [...(S.flags.vintageSeq || []), i];
    const seq = S.flags.vintageSeq;
    if (order[seq.length - 1] !== i) {
      S.flags.vintageSeq = []; failSound();
      say('A dull thunk. The wine sulks — oldest first, as grandfather cellared them.');
    } else if (seq.length === 5) {
      solvePuzzle('vintages'); unlockSound(); learnClue('vintages');
      say('1958 to 1979, oldest first. Behind the last jar: grandfather\'s tasting cup, still warm. 🍶');
    } else { clickSound(); say(`${YEARS[i]} rings true (${seq.length}/5).`); }
    saveGame(); return;
  }
  if (kind === 'gear') {
    const i = Number(arg);
    if (S.solved.gears) { say('Nine gears, one heartbeat. The house approves.'); return; }
    S.flags.gearSeq = [...(S.flags.gearSeq || []), i];
    const seq = S.flags.gearSeq;
    if (seq.length - 1 !== i) {
      S.flags.gearSeq = []; failSound();
      say('The wall shudders and stills. Wind them as the house was built, gate first.');
    } else if (seq.length === 9) {
      solvePuzzle('gears'); unlockSound(); learnClue('gearwall');
      say('Gate to workshop, nine gears catch one after another — the whole house hums. ⚙');
    } else { clickSound(); say(`${ROOMS[i].name} gear catches (${seq.length}/9).`); }
    saveGame(); return;
  }
  if (kind === 'pan') {
    const i = Number(arg);
    if (S.solved.pans) { say('The pans hum in tune over the stove.'); return; }
    const order = [2, 4, 0, 3, 1]; // pan radii smallest to largest
    S.flags.panSeq = [...(S.flags.panSeq || []), i];
    const seq = S.flags.panSeq;
    if (order[seq.length - 1] !== i) {
      S.flags.panSeq = []; failSound();
      say('A flat clang. Smallest first, and the kitchen sings in tune.');
    } else if (seq.length === 5) {
      solvePuzzle('pans'); unlockSound(); learnClue('pans');
      say('Small to large, five notes climb — grandmother\'s kitchen scale. 🍳');
    } else { bellSound(seq.length + 2); say(`Pan ${seq.length} of 5 rings true.`); }
    saveGame(); return;
  }
  if (kind === 'spool') {
    const i = Number(arg);
    const NAMES = ['red', 'gold', 'blue', 'orange', 'green'];
    if (S.solved.spools) { say(`The ${NAMES[i]} silk rests in its place in the row.`); return; }
    const order = [0, 3, 1, 4, 2]; // red, orange, gold, green, blue
    S.flags.spoolSeq = [...(S.flags.spoolSeq || []), i];
    const seq = S.flags.spoolSeq;
    if (order[seq.length - 1] !== i) {
      S.flags.spoolSeq = []; failSound();
      say('The threads tangle. Dawn to deep water, as the rail is carved.');
    } else if (seq.length === 5) {
      solvePuzzle('spools'); unlockSound(); learnClue('spools');
      say('Red to blue, dawn to deep water. The loom sighs, satisfied. 🧵');
    } else { clickSound(); say(`${NAMES[i]} thread laid true (${seq.length}/5).`); }
    saveGame(); return;
  }
  if (kind === 'lantern') {
    const roomId = arg;
    if (S.litLanterns.includes(roomId)) { say('That lantern burns steady against the rain.'); return; }
    if (!has('oiledwick')) {
      lockedDoor('A cold lantern. You need a wick soaked in oil — wick from the study, oil where moonlight points.');
      return;
    }
    const expected = ROOMS[S.litLanterns.length].id;
    if (roomId !== expected) {
      S.litLanterns = []; failSound();
      say('Wrong order — every flame gutters out together. Light the house as it was built, hall first.');
    } else {
      S.litLanterns.push(roomId); flameSound();
      say(`Lantern ${S.litLanterns.length}/9 catches: ${ROOMS.find((r) => r.id === roomId).name}. 🏮`);
      if (S.litLanterns.length === 9) {
        solvePuzzle('lanterns'); unlockSound();
        say('NINE LIGHTS BURNING. Below, the great gate\'s middle lock turns by itself.', 6);
      }
    }
    saveGame(); return;
  }

  switch (id) {
    case 'plaque':
      learnClue('gate'); clickSound();
      say('Plaque: "Three locks. One key. Nine lights." Noted in the clue book. 📓'); break;
    case 'gate':
      if (has('gatekey')) { S.flags.gateOpen = true; openModal('choice'); unlockSound(); }
      else {
        lockSound();
        say(`Three locks: drain-key ${S.solved.drain ? '✓' : '✗'} · nine lights ${S.litLanterns.length}/9 · gate key ${has('gatekey') ? '✓' : '✗ — somewhere below'}.`);
      }
      break;
    case 'umbrellas':
      if (!has('wire') && !has('hook')) { give('wire'); pickupSound(); say('A broken umbrella rib comes away: springy copper wire. ∿'); }
      else say('Umbrellas for guests who left decades ago.'); break;
    case 'coat':
      if (!has('magnet') && !has('hook')) { give('magnet'); pickupSound(); say('In the coat pocket: a lodestone that tugs at your sleeve buttons. ◐'); }
      else say('The coat still smells of camphor and somebody kind.'); break;
    case 'drain':
      if (S.solved.drain) say('Clear water, nothing left to fish.');
      else if (S.selected === 'hook') {
        solvePuzzle('drain'); give('smallkey'); unlockSound();
        say('The magnet hook finds it: a small iron key, dripping. ⚷');
      } else if (has('hook')) say('Select the Magnet Hook first, then fish the drain.');
      else say('Something iron glints below the grate, beyond finger reach.'); break;
    case 'poem':
      learnClue('poem'); clickSound();
      say('Poem slip: "Pine first, then river, plum third, moon last." 📓'); break;
    case 'ledger':
      learnClue('ledger'); clickSound();
      say('Ledger sums, unfinished: 2+1, 9−5, 3×2. The abacus waits. 📓'); break;
    case 'abacus':
      if (S.solved.abacus) say('Beads at 3-4-6. Grandfather\'s arithmetic, finished.');
      else openModal('abacus', { values: [0, 0, 0] }); break;
    case 'safe':
      if (S.solved.safe) say('The safe stands open: seal and herb key already yours.');
      else openModal('dial', { values: [0, 0, 0] }); break;
    case 'bookshelf':
      if (!S.solved.books) say('A drawer hides somewhere in this shelf. Four books look newer than the rest.');
      else if (S.blueprints >= 4 && has('seal') && !S.flags.workshopOpen) {
        S.flags.workshopOpen = true; unlockSound();
        say('Jade seal to the blueprint\'s mark — the whole shelf swings inward. A ninth room! 工坊', 6);
        goToRoom('workshop');
      } else if (!S.flags.shelfLoot) {
        S.flags.shelfLoot = true; collectBlueprint('shelf');
        if (S.blueprints < 4) say('In the shelf drawer: a blueprint scrap. The drawing wants four quarters.');
      } else if (S.flags.workshopOpen) goToRoom('workshop');
      else say(`Behind this shelf, something waits for ${4 - S.blueprints} more blueprint scrap(s) and a jade stamp.`);
      break;
    case 'prescription':
      learnClue('prescription'); clickSound();
      say('Prescription: "Drawer 37. Bark 5, root 3, peel 7. Ring when balanced." 📓'); break;
    case 'scale':
      if (S.solved.scale) say('The steelyard rests level. Dose delivered.');
      else if (!has('weights')) say('A steelyard with empty pans. You need brass weights — a drawer holds them.');
      else openModal('scale', { picks: [[], [], []] }); break;
    case 'mirror': {
      const angle = ((S.flags.mirrorAngle ?? 1) + 1) % 4;
      S.flags.mirrorAngle = angle; clickSound();
      if (angle === 2 && !S.solved.mirror) {
        solvePuzzle('mirror'); unlockSound();
        say('Third notch, 45° — the moonbeam lands in the screen\'s dark corner. Something glints. ✦');
      } else say(`The mirror turns to notch ${angle + 1}. The moonbeam walks across the wall.`);
      break;
    }
    case 'mirrorcorner':
      if (S.solved.mirror && !S.flags.oilTaken) {
        S.flags.oilTaken = true; give('oil'); pickupSound();
        say('In the lit corner: a flask of lamp oil, hidden in plain sight. ⚱');
      } else if (S.solved.mirror) say('Only dust and moonlight now.');
      else say('Too dark to see. If only the moon could be aimed…'); break;
    case 'hoop':
      if (S.solved.stitch) say('Nine rooms stitched in red, and a tenth door behind the study shelf.');
      else if (has('needle')) {
        solvePuzzle('stitch'); give('bronzekey'); learnClue('stitchmap'); unlockSound();
        say('Last stitch in. The pattern is a map — and the hoop lining hides a bronze key. ⚷');
      } else say('One thread missing from the pattern. A silver needle would finish it.'); break;
    case 'bellows':
      S.bellows += 1; clickSound();
      say(S.bellows >= 3 ? 'The bellows wheeze, lungs full. Now light the kindling.'
        : `Pump… (${S.bellows}/3) Dust sighs out of the stove.`); break;
    case 'stove':
      if (S.flags.stoveLit) say('The stove roars. Steam is a patient key.');
      else if (S.bellows >= 3) {
        S.flags.stoveLit = true; solvePuzzle('stove'); flameSound();
        say('Kindling catches with a whoomph. The kitchen glows. 🔥');
      } else say('Cold ash and dry kindling. It wants air first — the bellows.'); break;
    case 'waterjar':
      if (S.flags.stoveLit && !S.solved.steam) {
        S.flags.steaming = true; clickSound();
        say('Water over fire: steam begins to curl from the steamer. Click it.');
      } else say('Rainwater, cold and clear. The jar has caught drips for years.'); break;
    case 'steamer':
      if (S.solved.steam) say('Empty basket, smell of cedar and melted wax.');
      else if (S.flags.steaming && S.flags.stoveLit) {
        solvePuzzle('steam'); give('crank'); unlockSound();
        say('Wax melts away: an iron crank with a square socket end. ⌁');
      } else say('Sealed shut with wax. Fire below and water above would persuade it.'); break;
    case 'genealogy':
      learnClue('genealogy'); clickSound();
      say('Genealogy: Bo begat An, An begat Lu, Lu begat Mei, Mei begat Tao. 📓'); break;
    case 'bellchart':
      learnClue('bellchart'); clickSound();
      say('Wall chart: 3 · 1 · 4 · 2 · 5 — "ring the house awake". 📓'); break;
    case 'incense':
      say(S.solved.tablets ? 'In the ash, a character: 燈 — lantern. The house is listening.'
        : 'Smoke curls sideways, unsettled, like the tablets.'); break;
    case 'winejars':
      learnClue('vintages'); say('Chalk: "Oldest first, or the wine sulks." 📓'); break;
    case 'gateweight':
      learnClue('gateweight'); clickSound();
      say('Chalk: "Gate: 90 jin. Barrels marked true. Trust arithmetic." 📓'); break;
    case 'irongate':
      if (S.solved.pulley && !S.flags.gateKeyTaken) {
        S.flags.gateKeyTaken = true; give('gatekey'); pickupSound();
        say('Behind the raised gate, on a hook: THE GATE KEY. Three teeth, one promise. ⚷');
      } else if (S.solved.pulley) say('The gate hangs raised, chains humming.');
      else openModal('barrels', { picks: [...(S.flags.barrelLoad || [])] }); break;
    case 'barrels':
      if (S.solved.pulley) say('Barrels at rest, pans level, arithmetic vindicated.');
      else openModal('barrels', { picks: [...(S.flags.barrelLoad || [])] }); break;
    case 'socket':
      if (S.solved.river) say('The crank socket rests. The plank is across.');
      else if (has('crank')) {
        solvePuzzle('river'); unlockSound();
        say('Crank in, wind hard — the plank bridge swings across the black water. 🌉');
      } else say('A square socket in the wall. Something iron and crank-shaped fits it.'); break;
    case 'river':
      if (S.solved.river) { say('Over black water, up to the courtyard roof.'); goToRoom('courtyard'); }
      else say('Black water, too wide to jump. A plank hangs chained on the far side.'); break;
    case 'beam':
      learnClue('lanternorder'); clickSound();
      say('Beam carving: "Light the house as it was built, hall to workshop, or not at all." 📓'); break;
    case 'gears':
      learnClue('gearwall'); say('Scratched below: "Wind them as the house was built." 📓'); break;
    case 'pans':
      learnClue('pans'); say('Scratched on the rail: "Smallest first, and the kitchen sings." 📓'); break;
    case 'spools':
      learnClue('spools'); say('Carved on the rail: "Dawn to deep water — red, orange, gold, green, blue." 📓'); break;
    case 'workbench':
      say('Half-built wonders: a tea-pouring arm, a self-rocking cradle, a smaller house.'); break;
    case 'workshopnote':
      learnClue('blueprintnote'); clickSound();
      say('Workshop note: "If you found this room, you already know how the house thinks." 📓'); break;
    case 'crane':
      if (!S.flags.craneTaken) {
        S.flags.craneTaken = true; give('heirloom'); pickupSound();
        say('The clockwork crane bows as you lift it. Grandfather\'s last machine. 鶴');
      } break;
    default:
      clickSound();
  }
  saveGame();
}

function clickUi(id) {
  ensureAudio(S.muted);
  if (id === 'ui:map') openModal('map');
  else if (id === 'ui:clues') openModal('clues');
  else if (id === 'ui:ledger') openModal('ledger');
  else if (id === 'ui:medals') openModal('medals');
  else if (id === 'ui:hint') {
    const puzzle = currentRoomPuzzle();
    openModal('hint', { puzzleId: puzzle ? puzzle.id : null });
  } else if (id === 'ui:sound') {
    S.muted = !S.muted; setMuted(S.muted);
    say(S.muted ? 'Rain, muted. The house holds its breath.' : 'Rain and bells, back again. 🔊');
  } else if (id === 'ui:save') { saveGame(); say('Saved. The night will wait for you here. 💾'); }
  clickSound();
}

function dispatch(hitEntry) {
  ensureAudio(S.muted);
  const { id, kind } = hitEntry;
  if (id === 'title:new') { startNewNight(); return; }
  if (id === 'title:continue') { continueNight(); return; }
  if (S.screen !== 'play') return;
  if (S.modal) { handleModal(id, goToRoom, finishGame); return; }
  if (kind === 'ui') return clickUi(id);
  if (kind === 'inv') return clickInventory(id.slice(4));
  clickHotspot(id);
}

function pointerPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (1280 / rect.width),
    y: (event.clientY - rect.top) * (720 / rect.height),
  };
}
function hitAt(x, y) {
  for (let i = hits.length - 1; i >= 0; i--) {
    const h = hits[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

canvas.addEventListener('pointermove', (event) => {
  const p = pointerPos(event);
  S.hover = hitAt(p.x, p.y);
  canvas.style.cursor = S.hover ? 'pointer' : 'default';
});
canvas.addEventListener('pointerdown', (event) => {
  const p = pointerPos(event);
  const h = hitAt(p.x, p.y);
  if (h) dispatch(h);
});

window.addEventListener('keydown', (event) => {
  if (S.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
    if (loadGame()) continueNight(); else startNewNight();
    return;
  }
  if (S.screen !== 'play') return;
  const key = event.key.toLowerCase();
  if (key === 'escape') closeModal();
  else if (key === 'm') openModal('map');
  else if (key === 'c') openModal('clues');
  else if (key === 'l') openModal('ledger');
  else if (key === 'h') {
    const puzzle = currentRoomPuzzle();
    openModal('hint', { puzzleId: puzzle ? puzzle.id : null });
  } else if (/^[1-9]$/.test(key)) {
    const item = S.inv[Number(key) - 1];
    if (item) clickInventory(item);
  } else if (key === 'arrowleft' || key === 'a' || key === 'arrowright' || key === 'd') {
    const idx = ROOMS.findIndex((r) => r.id === S.room);
    const next = ROOMS[(idx + (key === 'arrowright' || key === 'd' ? 1 : ROOMS.length - 1)) % ROOMS.length];
    if (S.visited.includes(next.id)) goToRoom(next.id);
    else say('That way is still locked or unfound. Explore on foot first.');
  }
});

// Screenshot presets: real states of the real game, posed for the camera.
function applyShotPreset(n) {
  replaceState(freshState());
  S.screen = 'play';
  S.messageUntil = 0;
  if (n === '1') {
    S.room = 'hall'; S.inv = ['hook', 'smallkey']; S.selected = 'smallkey';
    S.solved = { drain: true }; S.clues = ['gate'];
    S.keepsakes = ['k1']; S.elapsedBefore = 252000; S.hintsTaken = 0;
  } else if (n === '2') {
    S.room = 'study'; S.visited = ['hall', 'study'];
    S.inv = ['hook', 'smallkey', 'wick']; S.solved = { drain: true, studydoor: true, books: true, abacus: true };
    S.clues = ['gate', 'poem', 'ledger']; S.blueprints = 2;
    S.elapsedBefore = 697000; S.hintsTaken = 1;
    openModal('dial', { values: [9, 3, 4] });
  } else if (n === '3') {
    S.room = 'shrine';
    S.visited = ['hall', 'study', 'apothecary', 'loft', 'kitchen', 'shrine'];
    S.inv = ['seal', 'needle', 'bronzekey', 'crank', 'oiledwick'];
    S.solved = { drain: true, studydoor: true, books: true, abacus: true, safe: true,
      drawers: true, scale: true, mirror: true, stitch: true, stove: true, steam: true, tablets: true };
    S.flags.tabletOrder = TABLET_ORDER;
    S.clues = ['gate', 'poem', 'ledger', 'prescription', 'genealogy', 'bellchart'];
    S.keepsakes = ['k1', 'k3', 'k5', 'k6', 'k7'];
    S.blueprints = 3; S.elapsedBefore = 1385000; S.hintsTaken = 2;
  } else if (n === '4') {
    S.room = 'courtyard';
    S.visited = ROOMS.map((r) => r.id);
    S.inv = ['gatekey', 'heirloom', 'oiledwick', 'seal'];
    S.litLanterns = ROOMS.map((r) => r.id);
    S.solved = { drain: true, studydoor: true, books: true, abacus: true, safe: true,
      drawers: true, scale: true, mirror: true, stitch: true, stove: true, steam: true,
      tablets: true, bells: true, pulley: true, river: true, vintages: true, gears: true,
      lanterns: true, pans: true, spools: true };
    S.flags.workshopOpen = true; S.flags.craneTaken = true;
    S.keepsakes = KEEPSAKES.slice(0, 10).map((k) => k.id);
    S.blueprints = 4; S.elapsedBefore = 1908000; S.hintsTaken = 3;
    S.clues = ['gate', 'poem', 'ledger', 'prescription', 'stitchmap', 'genealogy', 'bellchart', 'gateweight', 'lanternorder'];
  }
}

if (shotMode) applyShotPreset(params.get('shot'));

let saveExists = !!loadGame();
setInterval(() => { saveExists = !!loadGame(); }, 4000);

function frame(now) {
  draw(ctx, now, {
    hasSave: saveExists, shotMode,
    score: finalScore(), rank: rankTitle(), medals: earnedMedals(),
  });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
