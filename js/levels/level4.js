// Nivå 4: kvart og halv. Bygger forsiktig opp, siden særlig kvart og «halv tre = 2:30» er vanskelig.
// Kakestykket på klokka viser hvor mye av timen som har gått.
import { atHour, capitalize, hourOf, hourWord, minuteOf, nextHour, timePhrase } from '../time.js';
import { HOUR, MINUTE } from '../ui.js';
import { dialQuestion, randomHour, readout, short, timeChoice, whichIsWrong, wrongTimes } from './common.js';
import { pick, shuffle } from './random.js';

const phrase = (time) => capitalize(timePhrase(time));
const goTo = (time) => (clock) => clock.animateTo(time, { duration: 1100, sound: true });

export const intro = [
  {
    title: 'Kvart over og kvart på',
    text: 'Del klokka i fire. Ett stykke er <b>et kvarter</b>, 15 minutter. Ett stykke gått: kvart <b>over</b>. Ett stykke igjen: kvart <b>på</b>.',
    clock: { time: atHour(2, 15), wedge: true, quarterLines: true },
    label: readout,
    actions: [
      { label: 'Kvart over', run: goTo(atHour(2, 15)) },
      { label: 'Kvart på', run: goTo(atHour(2, 45)) },
    ],
  },
  {
    title: 'Halv tre er 2:30',
    text: `Halv tre betyr <b>halvveis til tre</b>. Se hvilket tall ${HOUR} er på vei mot.`,
    clock: { time: atHour(2, 30), wedge: true, highlight: ['hour'] },
    label: readout,
    actions: [
      { label: '1:30', run: goTo(atHour(1, 30)) },
      { label: '2:30', run: goTo(atHour(2, 30)) },
      { label: '6:30', run: goTo(atHour(6, 30)) },
    ],
  },
  {
    title: 'Prøv selv',
    text: `Dra ${MINUTE} rundt. Halv og kvart på bruker alltid <b>neste</b> time.`,
    clock: { time: atHour(2), drag: ['minute'], snapMinutes: 15, wedge: true },
    label: readout,
  },
];

const explainFor = (time) => {
  const minute = minuteOf(time);
  const hour = hourOf(time);
  const next = nextHour(hour);
  if (minute === 15) return `${capitalize(MINUTE)} står på 3, ett kvarter over hel time. ${capitalize(HOUR)} har passert ${hour}: <b>kvart over ${hourWord(hour)}</b> (${short(time)}).`;
  if (minute === 30) return `${capitalize(MINUTE)} står på 6, og ${HOUR} er halvveis fra ${hour} til ${next}. Klokka er halvveis til ${hourWord(next)}: <b>halv ${hourWord(next)}</b> (${short(time)}).`;
  if (minute === 45) return `${capitalize(MINUTE)} står på 9, så det er ett kvarter igjen til ${next}: <b>kvart på ${hourWord(next)}</b> (${short(time)}).`;
  return `${capitalize(MINUTE)} står på 12: klokka ${hourWord(hour)}.`;
};

/** Gale svar som ligner, med de vanligste feilene først. */
function mistakesFor(time) {
  const minute = minuteOf(time);
  if (minute === 15) return [time + 30, time + 60, time + 15, time - 45];
  if (minute === 30) return [time - 60, time - 15, time + 15, time + 60];
  return [time - 60, time - 30, time + 30, time - 15];
}

function readQuarter(rng, minute) {
  const time = atHour(randomHour(rng), minute);
  return timeChoice(rng, {
    prompt: 'Hva er klokka?',
    time,
    wrong: wrongTimes(time, mistakesFor(time)),
    format: phrase,
    clock: { time },
    explain: explainFor(time),
  });
}

/** Koble: tekst eller digitalt klokkeslett til riktig klokke, eller digitalt til ord. */
function match(rng) {
  const minute = pick(rng, [30, 30, 15, 45]);
  const time = atHour(randomHour(rng), minute);
  if (rng() < 0.5) {
    return timeChoice(rng, {
      prompt: `Hvilken klokke viser ${timePhrase(time)}?`,
      time,
      wrong: wrongTimes(time, mistakesFor(time)),
      asClocks: true,
      explain: explainFor(time),
    });
  }
  return timeChoice(rng, {
    prompt: `Hva sier vi når klokka er ${short(time)}?`,
    time,
    wrong: wrongTimes(time, mistakesFor(time)),
    format: phrase,
    clock: { time },
    explain: explainFor(time),
  });
}

function setQuarter(rng) {
  const minute = pick(rng, [15, 30, 45]);
  const hour = randomHour(rng);
  const target = atHour(hour, minute);
  return {
    type: 'set',
    prompt: `Still klokka til ${timePhrase(target)}.`,
    hint: 'Begge viserne kan dras',
    start: atHour(pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((h) => Math.abs(h - hour) > 2))),
    target,
    clock: { drag: ['hour', 'minute'], hourStep: true, snapMinutes: 15 },
    explain: explainFor(target),
  };
}

function spotTheWrong(rng) {
  // Den som lyver, er en halv med den vanligste feilen: «halv to» for 2:30.
  const liar = atHour(randomHour(rng), 30);
  const lie = mistakesFor(liar)[0];
  const pool = shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).map((hour, i) => atHour(hour, [15, 45, 30][i % 3]));
  return whichIsWrong(rng, {
    liar,
    lie,
    pool,
    format: phrase,
    explain: `Klokka som viser ${short(liar)} er ${timePhrase(liar)}, ikke ${timePhrase(lie)}. ${explainFor(liar)}`,
  });
}

/** Ord → digital: «halv tre» tastes som 2:30. */
function dialWords(rng) {
  const time = atHour(randomHour(rng), pick(rng, [15, 30, 30, 45]));
  return dialQuestion({ prompt: `Tast ${timePhrase(time)} på den digitale klokka.`, time, step: 15, clock: null, explain: explainFor(time) });
}

/** Fra lett til vanskeligere: kvart over, halv, kvart på, still, koble, tast og til slutt finn feilen. */
export function makeRound(rng = Math.random) {
  return [readQuarter(rng, 15), readQuarter(rng, 30), setQuarter(rng), readQuarter(rng, 45), match(rng), dialWords(rng), spotTheWrong(rng)];
}
