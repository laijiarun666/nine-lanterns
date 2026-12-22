// Game state: one object, autosaved to localStorage, resettable.
import { PUZZLES } from './data.js';

const SAVE_KEY = 'nine-lanterns-save-v1';

export function freshState() {
  return {
    screen: 'title',          // title | play | ending
    room: 'hall',
    visited: ['hall'],
    inv: [],                  // item ids
    selected: null,
    flags: {},                // one-off world facts
    solved: {},               // puzzle id -> true
    clues: [],                // clue ids, in order read
    keepsakes: [],
    blueprints: 0,
    hintsTaken: 0,
    hintTier: {},             // puzzle id -> tiers revealed
    litLanterns: [],          // room ids in lighting order
    startedAt: Date.now(),
    elapsedBefore: 0,         // ms banked before this session
    ending: null,
    message: '',
    messageUntil: 0,
    modal: null,              // {kind, ...} puzzle / notebook / map / hint
    hover: null,
    bellows: 0,
    muted: false,
  };
}

export let S = freshState();

export function replaceState(next) { S = next; }

export function say(text, seconds = 4.5) {
  S.message = text;
  S.messageUntil = Date.now() + seconds * 1000;
}

export function has(item) { return S.inv.includes(item); }

export function give(item) {
  if (!has(item)) S.inv.push(item);
}

export function take(item) {
  S.inv = S.inv.filter((i) => i !== item);
  if (S.selected === item) S.selected = null;
}

export function solvePuzzle(id) {
  const first = !S.solved[id];
  S.solved[id] = true;
  return first;
}

export function solvedCount() {
  return PUZZLES.filter((p) => S.solved[p.id]).length;
}

export function learnClue(id) {
  if (!S.clues.includes(id)) S.clues.push(id);
}

export function elapsedMs() {
  return S.elapsedBefore + (S.screen === 'play' ? Date.now() - S.startedAt : 0);
}

export function lanternGlow() {
  // The house brightens as key puzzles fall: 0..1 for the lighting layer.
  return Math.min(1, 0.25 + solvedCount() * 0.045 + S.litLanterns.length * 0.03);
}

export function saveGame() {
  try {
    const copy = { ...S, modal: null, hover: null, elapsedBefore: elapsedMs(), startedAt: Date.now() };
    localStorage.setItem(SAVE_KEY, JSON.stringify(copy));
  } catch { /* private mode: play on without saving */ }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.room) return null;
    return { ...freshState(), ...parsed, modal: null, startedAt: Date.now() };
  } catch { return null; }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
}

export function earnedMedals() {
  const mins = elapsedMs() / 60000;
  return {
    firstlock: solvedCount() >= 1,
    scholar: S.clues.length >= 6,
    collector: S.keepsakes.length >= 8,
    allkeeps: S.keepsakes.length >= 12,
    nohint: S.ending !== null && S.hintsTaken === 0,
    swift: S.ending !== null && mins <= 20,
    workshop: !!S.flags.workshopOpen,
    ninelight: S.litLanterns.length >= 9,
    cellarmaster: !!S.solved.vintages,
    gearkeeper: !!S.solved.gears,
    panringer: !!S.solved.pans,
    silkkeeper: !!S.solved.spools,
  };
}

export function finalScore() {
  const mins = elapsedMs() / 60000;
  let score = solvedCount() * 100 + S.keepsakes.length * 40 + S.clues.length * 15;
  score += S.litLanterns.length * 60;
  score -= S.hintsTaken * 35;
  score += Math.max(0, 300 - Math.floor(mins) * 8);
  if (S.flags.workshopOpen) score += 250;
  if (S.ending === 'crane') score += 200;
  if (S.ending === 'nine') score += 500;
  return Math.max(0, score);
}

export function rankTitle() {
  const score = finalScore();
  if (score >= 2600) return 'Keeper of Nine Lights';
  if (score >= 2000) return 'Master of Mechanisms';
  if (score >= 1400) return 'Journeyman Restorer';
  if (score >= 800) return 'Apprentice of the House';
  return 'Rain-soaked Guest';
}
