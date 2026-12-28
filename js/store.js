// All fremdrift ligger i localStorage under én nøkkel. Ingenting sendes noe sted.
import { DEFAULT_DESIGN, PARTS, partById } from './parts.js';
import { starsOf } from './game.js';
import { todayKey } from './time.js';

const KEY = 'tikk-v1';

const fresh = () => ({
  version: 1,
  sound: true,
  unlockAll: false,
  levels: {},
  stats: { answered: 0, correct: 0, streak: 0, bestStreak: 0, days: [], practiceRounds: 0 },
  skills: {}, // per nivå: { answered, correct }, brukes for å øve mer på det hun bommer på
  owned: [], // deler hun har fått (standarddelene er alltid hennes)
  pending: [], // uåpnede pakker: del-id-er som venter på å bli åpnet
  design: { ...DEFAULT_DESIGN },
  points: 0, // samles i dueller og spillhall, gir rang
  arcade: {}, // beste resultat per spill
  tricksUsed: {}, // hvor mange ganger hvert triks er brukt
});

let state = load();
const listeners = new Set();

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.version === 1) {
      const base = fresh();
      return {
        ...base,
        ...saved,
        stats: { ...base.stats, ...saved.stats },
        design: { ...base.design, ...saved.design },
        // Fremdrift fra før poengene kom, skal telle: 10 poeng for hvert riktige svar hun alt har gitt.
        points: saved.points ?? (saved.stats?.correct ?? 0) * 10,
      };
    }
  } catch {
    // Ødelagt eller blokkert lagring: start på nytt i minnet.
  }
  return fresh();
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Privat modus o.l.: appen virker, men husker ikke til neste gang.
  }
  listeners.forEach((listener) => listener(state));
}

export const getState = () => state;
export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function setSound(on) {
  state.sound = on;
  save();
}

export function setUnlockAll(on) {
  state.unlockAll = on;
  save();
}

export const levelProgress = (n) => state.levels[n] ?? { rounds: 0, best: 0, passed: false };

export function isLevelOpen(n) {
  return n === 1 || state.unlockAll || levelProgress(n - 1).passed;
}

export function recordAnswer(correct, level = null) {
  const { stats } = state;
  if (level) {
    const skill = state.skills[level] ?? { answered: 0, correct: 0 };
    state.skills[level] = { answered: skill.answered + 1, correct: skill.correct + (correct ? 1 : 0) };
  }
  stats.answered += 1;
  if (correct) {
    stats.correct += 1;
    stats.streak += 1;
    stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
  } else {
    stats.streak = 0;
  }
  const today = todayKey();
  if (!stats.days.includes(today)) stats.days.push(today);
  save();
}

/** Lagrer en duell. Seier fullfører nivået. Stjerner og seire kan aldri gå ned igjen. */
export function recordDuel(n, { won, stars }) {
  const before = levelProgress(n);
  const oldStars = starsOf(before);
  const passed = before.passed || won;
  const next = { ...before, rounds: before.rounds + 1, passed };
  if (passed) next.stars = Math.max(oldStars, won ? stars : 0);
  state.levels[n] = next;
  save();
  return { newlyPassed: passed && !before.passed, betterStars: won && stars > oldStars };
}

export const levelStars = (n) => starsOf(levelProgress(n));
export const highestPassed = () => (state.unlockAll ? 8 : Math.max(0, ...Object.keys(state.levels).map(Number).filter((n) => state.levels[n].passed)));

export function addPoints(points) {
  state.points += points;
  save();
}

/** Lagrer resultatet i et spill hvis det er rekord. Svarer om det var det. */
export function recordArcade(id, value, { lowIsBest = false } = {}) {
  const best = state.arcade[id];
  const record = best === undefined || (lowIsBest ? value < best : value > best);
  if (record) {
    state.arcade = { ...state.arcade, [id]: value };
    save();
  }
  return record;
}

export function recordTrick(id) {
  state.tricksUsed = { ...state.tricksUsed, [id]: (state.tricksUsed[id] ?? 0) + 1 };
  save();
}

/** Nivåer hun kan øve på i øvingsrommet: de hun har klart (eller alle åpne i foreldremodus). */
export function practiceLevels() {
  return [1, 2, 3, 4, 5, 6, 7, 8].filter((n) => levelProgress(n).passed || (state.unlockAll && isLevelOpen(n)));
}

export function recordPractice() {
  state.stats.practiceRounds += 1;
  save();
}

// --- Klokkedeler ---

const DEFAULT_IDS = PARTS.filter((part) => part.source.type === 'default').map((part) => part.id);

export const ownedIds = () => [...DEFAULT_IDS, ...state.owned];
export const isOwned = (id) => DEFAULT_IDS.includes(id) || state.owned.includes(id);
export const currentDesign = () => state.design;

/** Gir nye deler. De legges i samlingen med en gang (hun mister aldri noe) og venter som pakker. */
export function grantParts(ids) {
  const added = ids.filter((id) => partById(id) && !isOwned(id));
  if (!added.length) return [];
  state.owned.push(...added);
  state.pending.push(...added);
  save();
  return added;
}

export function markOpened(id) {
  state.pending = state.pending.filter((pendingId) => pendingId !== id);
  save();
}

export function useDesignPart(id) {
  const part = partById(id);
  if (!part || !isOwned(id)) return;
  state.design = { ...state.design, [part.category]: id };
  save();
}

export function resetAll() {
  const sound = state.sound;
  state = { ...fresh(), sound };
  save();
}
