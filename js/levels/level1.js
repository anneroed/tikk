// Nivå 1: urskiven, tallene, strekene og viserne.
import { capitalize } from '../time.js';
import { HOUR, MINUTE, SECOND } from '../ui.js';
import { pick, shuffle } from './random.js';

const wrap = (n) => ((n - 1 + 120) % 12) + 1;

// 10:10 og 40 sekunder: alle tre viserne står godt fra hverandre.
const WITH_SECONDS = 10 * 60 + 10 + 40 / 60;

// Først lærer hun navnene på viserne, så «med klokka», siden kortene etterpå bruker navnene.
let lastDragTime = null;
let lastDirection = 'Dra den lange viseren';
function describeDirection(time) {
  const delta = lastDragTime === null ? 0 : time - lastDragTime;
  // Store hopp betyr at kortet ble åpnet på nytt; små hopp er at viseren rettes inn når hun slipper.
  if (lastDragTime === null || Math.abs(delta) > 20) {
    lastDragTime = time;
    lastDirection = 'Dra den lange viseren';
  } else if (Math.abs(delta) >= 0.6) {
    lastDragTime = time;
    lastDirection = delta > 0 ? 'Med klokka →' : '← Mot klokka, andre veien';
  }
  return lastDirection;
}

export const intro = [
  {
    title: 'Urskiven',
    text: '12 tall, og 12 står alltid øverst. Rundt kanten er det 60 små streker, og det er 5 steg mellom hvert tall.',
    clock: { time: 10 * 60 + 10, highlight: ['numbers', 'ticks'] },
  },
  {
    title: 'Hvem er hvem?',
    text: `Kort og tykk er ${HOUR}. Lang er ${MINUTE}. Tynn og rask er ${SECOND}. Trykk på dem!`,
    clock: { time: WITH_SECONDS, seconds: true, running: true, tappable: 'hands' },
    tapPrompt: 'Trykk på en viser',
    onTap: (target) =>
      ({
        hour: 'Timeviseren: viser timene',
        minute: 'Minuttviseren: viser minuttene',
        second: 'Sekundviseren: viser sekundene',
      })[target.hand],
  },
  {
    title: 'Med klokka',
    text: `Viserne går alltid fra 12 til 1, 2, 3 og videre. Det heter <b>med klokka</b>. Dra ${MINUTE} den veien.`,
    clock: { time: 3 * 60, drag: ['minute'] },
    label: describeDirection,
  },
];

const tapNumber = ({ prompt, answer, explain }) => ({
  type: 'tap',
  prompt,
  clock: { time: 0, hands: false },
  accept: { kind: 'num', n: answer },
  explain,
});

const asChoice = (rng, { prompt, options: [right, ...wrong], explain, time = 10 * 60 + 10, seconds = false }) => ({
  type: 'choice',
  prompt,
  clock: { time, seconds },
  options: shuffle(rng, [{ label: right, correct: true }, ...wrong.map((label) => ({ label, correct: false }))]),
  explain,
});

// 1. Lettest: finn et tall.
function findNumber(rng) {
  const n = pick(rng, [1, 2, 4, 5, 7, 8, 10, 11]);
  return tapNumber({
    prompt: `Trykk på tallet ${n}.`,
    answer: n,
    explain: `${n} står ${n < 6 ? 'på høyre side' : 'på venstre side'} av urskiven.`,
  });
}

// 2. Med klokka: ett steg videre.
function direction(rng) {
  if (rng() < 0.5) {
    return asChoice(rng, {
      prompt: 'Minuttviseren står på 12 og går med klokka. Hvilket tall kommer den til først?',
      options: ['1', '11', '6', '3'],
      explain: 'Med klokka går viserne fra 12 til 1, så 2, 3 og videre.',
      time: 4 * 60,
    });
  }
  const n = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const answer = wrap(n + 1);
  return tapNumber({
    prompt: `Hvilket tall kommer rett etter ${n} når du går med klokka? Trykk på det.`,
    answer,
    explain: n === 12 ? 'Etter 12 begynner urskiven på nytt med 1.' : `Med klokka blir tallene større: etter ${n} kommer ${answer}.`,
  });
}

// 4. Faste punkter og fakta om urskiven.
function aboutTheFace(rng) {
  if (rng() < 0.5) {
    const [place, answer] = pick(rng, [['nederst', 6], ['øverst', 12]]);
    return tapNumber({
      prompt: `Trykk på tallet som står ${place} på klokka.`,
      answer,
      explain: `${answer} er et av de fire faste punktene. 12 står alltid øverst og 6 alltid nederst.`,
    });
  }
  return asChoice(
    rng,
    pick(rng, [
      {
        prompt: 'Hvor mange små steg er det mellom to tall på urskiven?',
        options: ['5', '1', '10', '12'],
        explain: '60 streker fordelt på 12 tall blir 5 steg mellom hvert tall.',
      },
      {
        prompt: 'Hvor mange små streker er det rundt hele urskiven?',
        options: ['60', '12', '100', '24'],
        explain: 'Det er 60 streker, én for hvert minutt i en time.',
      },
      {
        prompt: 'Hvilken viser går fortest?',
        options: ['Sekundviseren', 'Minuttviseren', 'Timeviseren'],
        explain: 'Sekundviseren, den tynne, går en hel runde hvert minutt. Timeviseren er saktest.',
        time: WITH_SECONDS,
        seconds: true,
      },
      {
        prompt: 'Hvilken viser viser timene?',
        options: ['Den korte, tykke', 'Den lange', 'Den tynne som går fort'],
        explain: 'Timeviseren er den korte, tykke. Den lange er minuttviseren, og den tynne er sekundviseren.',
        time: WITH_SECONDS,
        seconds: true,
      },
      {
        prompt: 'Hva skiller timeviseren fra minuttviseren?',
        options: ['Timeviseren er kortest', 'Timeviseren er lengst', 'Timeviseren er alltid oransje', 'Det er ingen forskjell'],
        explain: 'Timeviseren er den korte. Fargen kan variere fra klokke til klokke, lengden gjør det ikke.',
      },
    ]),
  );
}

// 5. Vanskeligst: flere steg med klokka.
function countSteps(rng) {
  const n = pick(rng, [2, 4, 5, 7, 8, 10, 11]);
  const steps = pick(rng, [2, 3]);
  const answer = wrap(n + steps);
  return tapNumber({
    prompt: `Start på ${n} og gå ${steps} tall med klokka. Trykk der du lander.`,
    answer,
    explain: `Med klokka teller vi oppover: ${Array.from({ length: steps + 1 }, (_, i) => wrap(n + i)).join(' → ')}.`,
  });
}

function tapHand(rng) {
  const handName = pick(rng, ['hour', 'minute', 'minute', 'hour', 'second']);
  // Tidspunkter der alle tre viserne står godt fra hverandre, så det er lett å treffe.
  const time = pick(rng, [WITH_SECONDS, 2 * 60 + 40 + 20 / 60, 4 * 60 + 50 + 30 / 60, 8 * 60 + 15, 1 * 60 + 35 + 50 / 60]);
  const text = {
    hour: ['Trykk på timeviseren.', `${capitalize(HOUR)} er den korte, tykke. Den viser timene.`],
    minute: ['Trykk på minuttviseren.', `${capitalize(MINUTE)} er den lange. Den viser minuttene.`],
    second: ['Trykk på sekundviseren.', `${capitalize(SECOND)} er den tynne som går fort. Den viser sekundene.`],
  }[handName];
  return {
    type: 'tap',
    prompt: text[0],
    clock: { time, seconds: true },
    accept: { kind: 'hand', hand: handName },
    explain: text[1],
  };
}

/** Spørsmålene kommer i rekkefølge fra lett til vanskeligere. */
export function makeRound(rng = Math.random) {
  return [findNumber(rng), direction(rng), tapHand(rng), aboutTheFace(rng), countSteps(rng)];
}
