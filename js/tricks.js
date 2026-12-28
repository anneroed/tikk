// Trikskortene: fremgangsmåter hun kan ta frem midt i en oppgave.
// Et triks viser hvordan hun kan tenke, aldri hva svaret er. Testene sjekker at teksten ikke røper det.

const showsTime = (q) => Boolean(q.clock) && q.type !== 'set' && q.type !== 'tap';
const answersMinutes = (q) => q.type === 'dial' || q.type === 'set' || showsTime(q);

/** Lyser opp tallene ett for ett fra 12, så hun kan telle fem for hvert hopp. Går alltid hele runden. */
function hopAround({ clock, play }) {
  let n = 0;
  const timer = setInterval(() => {
    if (n) clock.markNumber(n, null);
    n += 1;
    if (n > 12) {
      clearInterval(timer);
      return;
    }
    clock.markNumber(n, 'pick');
    play('hop');
  }, 650);
  return () => {
    clearInterval(timer);
    for (let i = 1; i <= 12; i += 1) clock.markNumber(i, null);
  };
}

export const TRICKS = [
  {
    id: 'hjorner', level: 1, name: 'Fire hjørner', icon: 'grid', demo: { time: 610, highlight: ['quarters'] },
    text: 'Finn de fire faste først: øverst, nederst og de to midt på sidene. Tell deg videre fra den nærmeste.',
    fits: (q) => q.type === 'tap' && q.accept.kind === 'num',
    run: ({ clock }) => clock.highlight(['quarters']),
  },
  {
    id: 'navn', level: 1, name: 'Kort, lang, tynn', icon: 'flame', demo: { time: 610 + 40 / 60, seconds: true },
    text: 'Kort og tykk går saktest. Lang er i midten. Tynn løper. Timer er lengst tid, så hvem må gå saktest?',
    fits: (q) => q.type === 'tap' && q.accept.kind === 'hand',
  },
  {
    id: 'korte', level: 2, name: 'Korte først', icon: 'play', demo: { time: 200, highlight: ['hour'] },
    text: 'Se bare på den korte viseren først. Hvilket tall har den <b>passert</b>? Da har du timen, og det er halve jobben.',
    fits: (q, level) => showsTime(q) && level !== 6 && level !== 8,
    run: ({ clock }) => clock.highlight(['hour']),
  },
  {
    id: 'hel', level: 2, name: 'Den lange hviler', icon: 'lock', demo: { time: 240, highlight: ['minute'] },
    text: 'På en hel time står den lange viseren rett opp og hviler. Da er det bare den korte som bestemmer. Hvilket tall skal den peke på?',
    fits: (q, level) => level === 2 && q.type === 'set',
  },
  {
    id: 'femhopp', level: 3, name: 'Femhopp', icon: 'forward', demo: { time: 200, highlight: ['minute'] },
    text: 'Hopp fra tall til tall, og start på toppen. Legg til fem for hvert hopp. Stopp ved den lange viseren, eller når du har nok minutter.',
    fits: (q, level) => answersMinutes(q) && level !== 4 && level !== 8 && Boolean(q.clock),
    run: hopAround,
  },
  {
    id: 'envei', level: 3, name: 'Én viser om gangen', icon: 'wrench', demo: { time: 200, highlight: ['minute'] },
    text: 'Still den lange viseren først. Så tar du den korte. Minuttene blir stående mens du flytter timen.',
    fits: (q) => q.type === 'set' && q.clock.hourStep,
  },
  {
    id: 'pizza', level: 4, name: 'Pizzaen', icon: 'grid', demo: { time: 165, wedge: true, quarterLines: true },
    text: 'Del klokka i fire pizzastykker. Hvor mange stykker har den lange viseren gått fra toppen, og hvor mange er igjen?',
    fits: (q, level) => (level === 4 || level === 5) && Boolean(q.clock),
    run: ({ clock }) => {
      clock.configure({ wedge: true, quarterLines: true });
      return () => clock.configure({ wedge: false, quarterLines: false });
    },
  },
  {
    id: 'fremover', level: 4, name: 'Se fremover', icon: 'play', demo: { time: 150, highlight: ['hour'] },
    text: '«Halv» og «på» peker alltid <b>fremover</b>. Spør deg selv: Hvilken time er på vei, og er vi fremme ennå?',
    fits: (q, level) => level === 4 || level === 5,
  },
  {
    id: 'anker', level: 5, name: 'Ankeret', icon: 'lock', demo: { time: 145, quarterLines: true },
    text: 'Bruk det nederste tallet som anker. Har den lange viseren <b>ikke kommet</b> til ankeret, er det «på halv». Er den <b>forbi</b>, er det «over halv».',
    fits: (q, level) => level === 5,
  },
  {
    id: 'tolv', level: 7, name: 'Tolvertrikset', icon: 'sun', demo: { time: 300 },
    text: 'Etter midt på dagen er forskjellen alltid tolv. Skal du til digital tid, legger du til. Skal du til vanlig klokke, trekker du fra. Er det morgen, lar du timen være.',
    fits: (q, level) => level === 7,
  },
  {
    id: 'timehopp', level: 8, name: 'Timehopp', icon: 'forward', demo: { time: 1005 },
    text: 'Ikke ta alt på én gang. Hopp til nærmeste hele time først, og ta resten etterpå. Skal du bakover, hopper du bakover.',
    fits: (q, level) => level === 8,
    line: ['Her', 'Hel time', 'Mål'],
  },
  {
    id: 'stryk', level: 1, name: 'Stryk ett', icon: 'close', demo: { time: 610 },
    text: 'Finn ett svar du er helt sikker på er feil, og stryk det. Ta ett til. Da er det mye lettere å velge.',
    fits: (q) => q.type === 'choice',
  },
];

/** Triksene som passer til oppgaven: bare de hun har lært, de nyeste først, og høyst tre. */
export function tricksFor(question, level) {
  return TRICKS.filter((trick) => trick.level <= level && trick.fits(question, level))
    .sort((a, b) => b.level - a.level)
    .slice(0, 3);
}

