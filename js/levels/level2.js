// Nivå 2: timeviseren og hele timer.
import { atHour, capitalize, hourOf, hourWord, mod, nextHour } from '../time.js';
import { HOUR, MINUTE } from '../ui.js';
import { pick, shuffle } from './random.js';

const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/** Tekst under klokka mens hun drar timeviseren. */
function describeHour(time) {
  const rounded = Math.round(time);
  if (mod(rounded, 60) === 0) return `Klokka er ${hourWord(hourOf(rounded))}`;
  const hour = hourOf(time);
  return `Mellom ${hour} og ${nextHour(hour)}: litt over ${hourWord(hour)}`;
}

export const intro = [
  {
    title: 'Hel time',
    text: `Når ${MINUTE} står på 12, er det en hel time. ${capitalize(HOUR)} viser hvilken. Dra den til et nytt tall!`,
    clock: { time: atHour(3), drag: ['hour'], snapHour: true },
    label: describeHour,
  },
  {
    title: 'Mellom to tall',
    text: `Da gjelder tallet ${HOUR} har <b>passert</b>. Dra ${MINUTE} rundt, og se den korte krype mot neste tall.`,
    clock: { time: atHour(4, 25), drag: ['minute'] },
    label: describeHour,
  },
];

function readWholeHour(rng, hour) {
  const distractors = new Set([nextHour(hour), hour === 1 ? 12 : hour - 1, 12, mod(12 - hour, 12) || 12, nextHour(nextHour(hour))]);
  distractors.delete(hour);
  const wrong = shuffle(rng, [...distractors]).slice(0, 3);
  return {
    type: 'choice',
    prompt: 'Hva er klokka?',
    clock: { time: atHour(hour) },
    options: shuffle(rng, [
      { label: `Klokka ${hourWord(hour)}`, correct: true },
      ...wrong.map((h) => ({ label: `Klokka ${hourWord(h)}`, correct: false })),
    ]),
    explain:
      hour === 12
        ? `Begge viserne peker rett opp på 12, så klokka er tolv.`
        : `${capitalize(MINUTE)} står på 12 og ${HOUR} peker på ${hour}: klokka er ${hourWord(hour)}.`,
  };
}

function setWholeHour(rng, hour) {
  const start = pick(rng, HOURS.filter((h) => h !== hour && h !== nextHour(hour)));
  return {
    type: 'set',
    prompt: `Still klokka til ${hourWord(hour)}.`,
    hint: 'Dra timeviseren',
    start: atHour(start),
    target: atHour(hour),
    clock: { drag: ['hour'], snapHour: true },
    explain: `${capitalize(HOUR)} skal peke på ${hour}, og ${MINUTE} står da på 12.`,
  };
}

function betweenHours(rng, hour) {
  const minute = pick(rng, [10, 15, 20, 25, 35, 40]);
  const after = nextHour(hour);
  return {
    type: 'choice',
    prompt: 'Se på timeviseren. Hva stemmer?',
    clock: { time: atHour(hour, minute) },
    options: shuffle(rng, [
      { label: `Litt over ${hourWord(hour)}`, correct: true },
      { label: `Litt over ${hourWord(after)}`, correct: false },
      { label: `Klokka ${hourWord(after)}`, correct: false },
      { label: `Klokka ${hourWord(hour)}`, correct: false },
    ]),
    explain: `${capitalize(HOUR)} har passert ${hour}, men ikke kommet til ${after}. Da er klokka litt over ${hourWord(hour)}.`,
  };
}

/** Fra lett til vanskeligere: les, still, og til slutt «mellom to tall». */
export function makeRound(rng = Math.random) {
  // Fem ulike timer, så ingen spørsmål i samme runde blir like.
  const [a, b, c, d, e] = shuffle(rng, HOURS);
  return [readWholeHour(rng, a), setWholeHour(rng, b), readWholeHour(rng, c), setWholeHour(rng, d), betweenHours(rng, e)];
}
