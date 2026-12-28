// Tidstyvene: én motstander per nivå. Tegnes av klokkedeler i views/boss.js.
export const BOSSES = [
  {
    level: 1, name: 'Virvel', crime: 'Snurrer urskiver til ingen vet hva som er opp og ned.',
    colors: ['#c8f560', '#4e8a1f'], shape: { points: 9, depth: 9, twist: 26 }, eyes: 'round', mouth: 'hands',
    hello: 'Opp? Ned? Hos meg er alt en virvel.', hurt: ['Oi! Ikke der!', 'Jeg blir svimmel!'], miss: ['Snurr, snurr …', 'Hehe, rundt og rundt.'], beaten: 'Greit … 12 er øverst.',
  },
  {
    level: 2, name: 'Timesluk', crime: 'Spiser hele timer til frokost.',
    colors: ['#ffb547', '#a34a12'], shape: { points: 6, depth: 4, twist: 0 }, eyes: 'slit', mouth: 'teeth',
    hello: 'Mmm. Lukter det fersk time her?', hurt: ['Den satt fast i halsen!', 'Urk!'], miss: ['Nam!', 'En time mindre.'], beaten: 'Jeg er mett nå. Ta timene tilbake.',
  },
  {
    level: 3, name: 'Femfingra', crime: 'Napper fem minutter om gangen.',
    colors: ['#62d6ff', '#1c5fa8'], shape: { points: 5, depth: 15, twist: 0 }, eyes: 'round', mouth: 'flat',
    hello: 'Fem her, fem der. Ingen merker det.', hurt: ['Slipp fingeren min!', 'Du teller for godt!'], miss: ['Fem til meg.', 'Takk for minuttene.'], beaten: '5, 10, 15 … du tok meg.',
  },
  {
    level: 4, name: 'Halvveis', crime: 'Får alle til å bomme med en time.',
    colors: ['#ff7ac6', '#7a1f6b'], shape: { points: 4, depth: 7, twist: 45 }, eyes: 'split', mouth: 'hands',
    hello: 'Halv tre er vel 3:30? Eller?', hurt: ['Hvem har lært deg det?', 'Av! Midt på!'], miss: ['Alle går på den.', 'Halvveis riktig, he he.'], beaten: 'Halvveis TIL tre. Ja da.',
  },
  {
    level: 5, name: 'Baklengs', crime: 'Bytter om «på» og «over» når ingen ser.',
    colors: ['#b58cff', '#3d2494'], shape: { points: 7, depth: 10, twist: -30 }, eyes: 'slit', mouth: 'zigzag',
    hello: 'På er over, og over er på!', hurt: ['!vA', 'Stopp! Jeg mener … gå!'], miss: ['Snudde jeg den for deg?', 'Bakvendt er best.'], beaten: 'naj re gej … Jeg er fanget.',
  },
  {
    level: 6, name: 'Blunk', crime: 'Så rask at sekundene forsvinner.',
    colors: ['#ff5d73', '#8d1230'], shape: { points: 12, depth: 12, twist: 0 }, eyes: 'one', mouth: 'flat',
    hello: 'Blunk, og så er jeg borte.', hurt: ['Hvordan rakk du det?', 'For raskt!'], miss: ['For sein!', 'Blunket du nå?'], beaten: '60 av 60. Du er raskere.',
  },
  {
    level: 7, name: 'Null-Null', crime: 'Hacker digitale klokker til de viser 00:00.',
    colors: ['#5ce1a0', '#0d5a45'], shape: { points: 4, depth: 0, twist: 45 }, eyes: 'digital', mouth: 'zigzag',
    hello: '14? 02? For meg er alt 00:00.', hurt: ['FEIL 404: au', 'Systemet svikter!'], miss: ['Tilgang nektet.', '00:00:00'], beaten: 'Starter på nytt … på din side.',
  },
  {
    level: 8, name: 'Tidløs', crime: 'Sjefen. Vil at alle skal komme for sent, for alltid.',
    colors: ['#ffd84a', '#b3261e'], shape: { points: 16, depth: 8, twist: 12 }, eyes: 'three', mouth: 'teeth',
    hello: 'Du kom langt. Men jeg har all tid i verden.', hurt: ['Umulig!', 'Tiden … den renner ut!'], miss: ['Du kommer for sent.', 'Tikk. Takk.'], beaten: 'Tiden er din. Bruk den godt.',
  },
];

export const bossFor = (level) => BOSSES.find((boss) => boss.level === Number(level));
