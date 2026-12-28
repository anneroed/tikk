// Nivå 7: digital klokke og 24-timersklokka.
// Analog klokke viser bare 12 timer. Merket «om ettermiddagen» forteller hvilken halvdel av døgnet det er.
import { capitalize, dayPart, digital, mod, timePhrase } from '../time.js';
import { dayPanel } from '../views/digital.js';
import { dialQuestion, likelyMistakes, wrongTimes } from './common.js';
import { pick, shuffle } from './random.js';

const at = (hour, minute = 0) => hour * 60 + minute;
const d24 = (time) => digital(time, { hours24: true });
const goTo = (time) => (clock) => clock.animateTo(time, { duration: 1400, direction: 'forward', sound: true });
const exactly = (time) => (clock) => clock.animateTo(time, { duration: 1200, direction: 'exact', sound: true });

/** Fra 24-timers til slik vi sier det: «halv tre om ettermiddagen». */
const spoken = (time) => `${timePhrase(time)} ${dayPart(time).name}`;

export const intro = [
  {
    title: 'Etter 12 kommer 13',
    text: 'Døgnet har 24 timer, men klokka har bare 12 tall. Etter midt på dagen teller den digitale videre: 13, 14, 15 …',
    clock: { time: at(9) },
    panel: dayPanel,
    actions: [
      { label: 'Spol til kvelden', run: goTo(at(21)) },
      { label: 'Tilbake', run: exactly(at(9)) },
    ],
  },
  {
    title: 'Tolv er trikset',
    text: 'Klokka 2 på dagen er 2 + 12 = <b>14</b>. Og 18 på den digitale er 18 − 12 = <b>6</b>.',
    clock: { time: at(14) },
    panel: dayPanel,
    actions: [
      { label: '2 om natta', run: exactly(at(2)) },
      { label: '2 på dagen', run: exactly(at(14)) },
      { label: '6 om kvelden', run: exactly(at(18)) },
    ],
  },
  {
    title: 'Prøv selv',
    text: 'Dra viserne gjennom hele døgnet.',
    clock: { time: at(6), drag: ['hour', 'minute'], snapMinutes: 5 },
    panel: dayPanel,
    label: (time) => capitalize(spoken(mod(Math.round(time), 1440))),
  },
];

const PM_HOURS = [13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
const MINUTES = [0, 15, 30, 45, 10, 20, 40, 50];

/** Typiske feil med 24 timer: glemme å legge til 12, eller lese 15 som 5. */
function mistakes24(time) {
  const hour = Math.floor(time / 60);
  const minute = time % 60;
  return [time - 720, at((hour % 10) + 10, minute), time + 60, time - 60, at(hour, (minute + 30) % 60)];
}

const distinct24 = (time, candidates) => {
  const seen = new Set([mod(time, 1440)]);
  return candidates.filter((t) => t >= 0 && t < 1440 && !seen.has(t) && seen.add(t)).slice(0, 3);
};

// 1. Analog klokke + «om ettermiddagen» → digital.
function analogToDigital(rng) {
  const time = at(pick(rng, PM_HOURS), pick(rng, [0, 30, 15, 45]));
  return {
    type: 'choice',
    prompt: 'Hva viser en digital klokke nå?',
    clock: { time },
    dayTime: time,
    options: shuffle(rng, [{ label: d24(time), correct: true }, ...distinct24(time, mistakes24(time)).map((t) => ({ label: d24(t), correct: false }))]),
    explain: `Klokka er ${spoken(time)}. Etter 12 på dagen legger vi til 12: ${Math.floor(time / 60) - 12} + 12 = ${Math.floor(time / 60)}. Digitalt: ${d24(time)}.`,
  };
}

// 2. Digital → analog klokke.
function digitalToAnalog(rng) {
  const time = at(pick(rng, PM_HOURS), pick(rng, MINUTES));
  const hour12 = Math.floor(time / 60) - 12;
  const lastDigit = Math.floor(time / 60) % 10;
  const wrong = wrongTimes(time, [at(lastDigit === 0 ? 10 : lastDigit, time % 60), time + 60, time - 60, time + 30], 3);
  return {
    type: 'choice',
    prompt: `Hvilken klokke viser ${d24(time)}?`,
    clock: null,
    options: shuffle(rng, [{ time, correct: true }, ...wrong.map((t) => ({ time: t, correct: false }))]),
    explain: `${d24(time)}: ${Math.floor(time / 60)} − 12 = ${hour12}. Klokka er ${timePhrase(time)} ${dayPart(time).name}.`,
  };
}

// 3. Digital → slik vi sier det.
function digitalToWords(rng) {
  const time = at(pick(rng, [...PM_HOURS, 7, 8, 9, 10, 11]), pick(rng, [15, 30, 45, 20, 40, 50]));
  const wrong = wrongTimes(time, likelyMistakes(time), 3);
  return {
    type: 'choice',
    prompt: 'Hva sier vi når den digitale klokka viser dette?',
    clock: null,
    digital: time,
    options: shuffle(rng, [{ label: capitalize(timePhrase(time)), correct: true }, ...wrong.map((t) => ({ label: capitalize(timePhrase(t)), correct: false }))]),
    explain: `${d24(time)} er ${spoken(time)}.`,
  };
}

// 4. Still den analoge klokka etter en digital tid.
function setFromDigital(rng) {
  const time = at(pick(rng, PM_HOURS), pick(rng, [15, 30, 45, 10, 50]));
  const startHour = pick(rng, [1, 3, 5, 7, 9, 11].filter((h) => Math.abs(h - (Math.floor(time / 60) - 12)) > 2));
  return {
    type: 'set',
    prompt: `Still klokka til ${d24(time)}.`,
    hint: 'Begge viserne kan dras',
    start: at(startHour),
    target: time,
    digital: time,
    clock: { drag: ['hour', 'minute'], hourStep: true, snapMinutes: 5 },
    explain: `${d24(time)} er ${spoken(time)}. Trekk fra 12: timeviseren skal stå ved ${Math.floor(time / 60) - 12}.`,
  };
}

// 5. Vanskeligst: ord med del av døgnet → digital tid.
function wordsToDigital(rng) {
  const time = at(pick(rng, [...PM_HOURS, 6, 7, 8, 9]), pick(rng, [30, 15, 45, 25, 35]));
  return {
    type: 'choice',
    prompt: `Hva er ${spoken(time)} på en digital klokke?`,
    clock: null,
    options: shuffle(rng, [{ label: d24(time), correct: true }, ...distinct24(time, [time + 720, time - 720, time - 60, time + 60, ...likelyMistakes(time)]).map((t) => ({ label: d24(t), correct: false }))]),
    explain: `${capitalize(spoken(time))} er ${d24(time)}.${time >= 720 ? ` Etter 12 på dagen legger vi til 12.` : ''}`,
  };
}

// 6 og 7. Tast 24-timerstid selv, først fra analog klokke, så fra ord.
function dialFromClock(rng) {
  const time = at(pick(rng, [...PM_HOURS, 8, 9, 10]), pick(rng, MINUTES));
  return dialQuestion({
    prompt: 'Tast digital tid.',
    time,
    hours24: true,
    dayTime: time,
    explain: `Klokka er ${spoken(time)}. Digitalt: ${d24(time)}.${time >= 780 ? ' Etter 12 på dagen legger vi til 12.' : ''}`,
  });
}

function dialFromWords(rng) {
  const time = at(pick(rng, PM_HOURS), pick(rng, [15, 30, 45, 25, 35, 50]));
  return dialQuestion({
    prompt: `Tast ${spoken(time)}.`,
    time,
    hours24: true,
    clock: null,
    explain: `${capitalize(spoken(time))} er ${d24(time)}. Etter 12 på dagen legger vi til 12.`,
  });
}

export function makeRound(rng = Math.random) {
  return [analogToDigital(rng), digitalToAnalog(rng), dialFromClock(rng), digitalToWords(rng), setFromDigital(rng), wordsToDigital(rng), dialFromWords(rng)];
}

