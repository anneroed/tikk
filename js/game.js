// Spillreglene: dueller, kombo, poeng, rang og oppgavene i spillhallen. Ingen DOM, alt kan testes med node.
import { hourOf, minuteOf, mod, sameClockTime, timePhrase, capitalize, digital } from './time.js';
import { pick, shuffle } from './levels/random.js';

// --- Duell ---

export const BOSS_HP = 8;
export const DECK_SIZE = 10;
export const CRIT_COMBO = 3;

/** Fra tredje riktige på rad treffer hun dobbelt. Fem riktige på rad slår en tyv (1+1+2+2+2). */
export const damageFor = (combo) => (combo >= CRIT_COMBO ? 2 : 1);
export const pointsFor = (combo) => 10 + 5 * Math.min(Math.max(combo - 1, 0), 4);

/** Stjerner telles av bom. Triks koster ingenting, for det er dem hun skal lære seg å bruke. */
export const starsFor = (misses) => (misses === 0 ? 3 : misses <= 2 ? 2 : 1);

/** Stjerner for et nivå. Fremdrift fra før duellene kom, regnes om fra beste runde av 5. */
export function starsOf(progress) {
  if (!progress?.passed) return 0;
  return progress.stars ?? (progress.best >= 5 ? 3 : 2);
}

export const questionKey = (q) => `${q.prompt}|${q.clock?.time ?? ''}|${q.target ?? ''}|${q.digital ?? ''}`;

/**
 * Oppgavene til en duell, aldri to like. De to letteste kommer først. En feilfri duell er over på fem,
 * så «still klokka» og «tast tiden» legges blant de fem første i stedet for å overlates til tilfeldighetene.
 */
export function buildDeck(makeRound, rng = Math.random, size = DECK_SIZE) {
  const first = makeRound(rng);
  const rest = shuffle(rng, first.slice(2));
  const active = ['set', 'dial'].map((type) => rest.find((q) => q.type === type)).filter(Boolean);
  const others = rest.filter((q) => !active.includes(q));
  const early = shuffle(rng, [...active, ...others.slice(0, 3 - active.length)]);
  const deck = [...first.slice(0, 2), ...early, ...others.slice(3 - active.length)];
  const seen = new Set(deck.map(questionKey));
  for (let guard = 0; deck.length < size && guard < 40; guard += 1) {
    for (const question of shuffle(rng, makeRound(rng))) {
      if (deck.length >= size) break;
      if (seen.has(questionKey(question))) continue;
      seen.add(questionKey(question));
      deck.push(question);
    }
  }
  return deck.slice(0, size);
}

// --- Rang ---

export const RANKS = [
  { name: 'Lærling', from: 0 },
  { name: 'Speider', from: 150 },
  { name: 'Tidsvokter', from: 500 },
  { name: 'Kodeknekker', from: 1100 },
  { name: 'Tyvejeger', from: 2000 },
  { name: 'Tidsagent', from: 3500 },
  { name: 'Mesteragent', from: 6000 },
  { name: 'Tidens herre', from: 10000 },
];

export function rankFor(points) {
  const index = RANKS.findLastIndex((rank) => points >= rank.from);
  const rank = RANKS[index];
  const next = RANKS[index + 1] ?? null;
  return { index, name: rank.name, next, progress: next ? (points - rank.from) / (next.from - rank.from) : 1 };
}

// --- Spillhallen ---

/** Spillene åpner etter at hun har lært det analoge de bygger på. */
export const ARCADE = [
  { id: 'jag', name: 'Tidsjag', text: 'Still klokka så mange ganger du rekker på 60 sekunder', level: 2, unit: 'klokker' },
  { id: 'hvelv', name: 'Hvelvet', text: 'Les klokka, tast koden og knekk fem låser', level: 3, unit: 'låser på rad' },
  { id: 'par', name: 'Klokkepar', text: 'Finn den analoge og den digitale som hører sammen', level: 3, unit: 'trekk', lowIsBest: true },
];

const at = (hour, minute) => mod(hour, 12) * 60 + minute;
const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const FIVES = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
export const shortDigital = (time) => `${hourOf(time)}:${String(minuteOf(time)).padStart(2, '0')}`;
const d24 = (time) => digital(time, { hours24: true });

/**
 * Et mål i Tidsjag. passed: høyeste nivå hun har klart, solved: hvor mange hun har tatt i denne runden.
 * De første er alltid lette, så tempoet kommer i gang.
 */
export function rushTarget(passed, solved, previous, rng = Math.random) {
  const warmup = solved < 2;
  for (let guard = 0; ; guard += 1) {
    const hour = pick(rng, HOURS);
    let target;
    if (passed < 3 || (warmup && passed < 7)) {
      target = { time: at(hour, 0), text: `Klokka ${timePhrase(at(hour, 0))}`, digital: false };
    } else {
      const minute = pick(rng, passed >= 5 || passed === 3 ? FIVES : [15, 30, 45]);
      const time = at(hour, minute);
      if (passed >= 7 && rng() < 0.6) target = { time: time + 720, text: d24(time + 720), digital: true };
      else if (passed >= 4 && rng() < 0.5) target = { time, text: capitalize(timePhrase(time)), digital: false };
      else target = { time, text: shortDigital(time), digital: true };
    }
    if (!sameClockTime(target.time, previous ?? -1) || guard > 20) return target;
  }
}

export const VAULT_LOCKS = 5;

/** Fem låser: les analogt og tast digitalt, og annenhver gang motsatt vei. */
export function makeLocks(passed, rng = Math.random) {
  const hours24 = passed >= 7;
  const seen = new Set();
  const locks = [];
  while (locks.length < VAULT_LOCKS) {
    const base = at(pick(rng, HOURS), pick(rng, FIVES));
    if (seen.has(base)) continue;
    seen.add(base);
    const afternoon = hours24 && rng() < 0.75;
    locks.push({ time: base + (afternoon ? 720 : 0), hours24, reversed: locks.length % 2 === 1 });
  }
  return locks;
}

/** Hvilken del av svaret som stemmer. Hjelper henne videre uten å røpe svaret. */
export function compareTimes(answer, target, { hours24 = false } = {}) {
  const base = hours24 ? 1440 : 720;
  const a = mod(Math.round(answer), base);
  const b = mod(Math.round(target), base);
  return { hour: Math.floor(a / 60) === Math.floor(b / 60), minute: a % 60 === b % 60 };
}

export const PAIRS = 6;

/** 12 kort: seks klokkeslett, hvert som analog klokke og som tekst. */
export function makePairs(passed, rng = Math.random) {
  const minutes = passed >= 5 || passed < 4 ? FIVES : [15, 30, 45];
  const times = new Set();
  while (times.size < PAIRS) times.add(at(pick(rng, HOURS), pick(rng, minutes)));
  const cards = [...times].flatMap((time, pair) => {
    const words = passed >= 4 && pair % 3 === 0;
    const text = words ? capitalize(timePhrase(time)) : passed >= 7 ? d24(time + 720) : shortDigital(time);
    return [{ pair, time }, { pair, text, digital: !words }];
  });
  return shuffle(rng, cards);
}
