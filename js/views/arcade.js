// Spillhallen: Tidsjag, Hvelvet og Klokkepar. Reglene ligger i game.js, her er skjermene.
import { createClock } from '../clock.js';
import { ARCADE, PAIRS, VAULT_LOCKS, compareTimes, makeLocks, makePairs, rushTarget } from '../game.js';
import { earnedParts } from '../parts.js';
import { navigate } from '../router.js';
import { play } from '../sound.js';
import { addPoints, getState, grantParts, highestPassed, recordAnswer, recordArcade } from '../store.js';
import { digital, sameClockTime } from '../time.js';
import { backButton, h, icon, subpage } from '../ui.js';
import { createDial } from './dial.js';
import { dayBadge, digitalDisplay } from './digital.js';
import { packCard } from './package.js';

const ICONS = { jag: 'bolt', hvelv: 'lock', par: 'cards' };
const LEVEL_NAMES = { 2: 'Hele timer', 3: 'Minutter' };
export const arcadeOpen = (game) => highestPassed() >= game.level;

export function bestText(game) {
  const best = getState().arcade[game.id];
  return best === undefined ? 'Ikke spilt ennå' : `Rekord: ${best} ${game.unit}`;
}

export function arcadeTile(game) {
  const open = arcadeOpen(game);
  return h(
    'button',
    { class: `game-tile is-${game.id}`, type: 'button', disabled: !open, onclick: () => navigate(`/spill/${game.id}`) },
    h('span', { class: 'game-icon' }, icon(open ? ICONS[game.id] : 'lock')),
    h('strong', {}, game.name),
    h('small', {}, open ? bestText(game) : `Klar nivå ${game.level}`),
  );
}

export function arcadeView() {
  return subpage(
    'Spillhall',
    h('p', { class: 'muted' }, 'Spillene tilpasser seg det du har lært, og blir vanskeligere når du klarer flere nivåer.'),
    ARCADE.map((game) => {
      const open = arcadeOpen(game);
      return h(
        'button',
        { class: `game-row is-${game.id}`, type: 'button', disabled: !open, onclick: () => navigate(`/spill/${game.id}`) },
        h('span', { class: 'game-icon' }, icon(open ? ICONS[game.id] : 'lock')),
        h('span', { class: 'level-text' }, h('strong', {}, game.name), h('small', {}, open ? game.text : `Åpner når du har klart nivå ${game.level}: ${LEVEL_NAMES[game.level]}`), open ? h('small', { class: 'game-best' }, bestText(game)) : null),
      );
    }),
  );
}

/** Felles sluttskjerm: resultat, rekord, poeng og eventuelle pakker. */
function resultScreen(game, { value, points, title, text }) {
  const record = value > 0 && recordArcade(game.id, value, { lowIsBest: game.lowIsBest });
  addPoints(points);
  grantParts(earnedParts(getState()));
  play(record ? 'win' : 'complete');
  return h(
    'section',
    { class: 'summary' },
    h('div', { class: `summary-score ${record ? 'is-passed' : ''}` }, h('span', {}, String(value ?? 0)), h('small', {}, game.unit)),
    record ? h('span', { class: 'record-chip' }, icon('star'), 'Ny rekord!') : null,
    h('h1', {}, title),
    h('p', { class: 'muted' }, text),
    h('p', { class: 'summary-points' }, `+${points} poeng`),
    packCard(),
    h(
      'div',
      { class: 'summary-actions' },
      h('button', { class: 'button button-wide', type: 'button', onclick: () => navigate(`/spill/${game.id}`, { replace: true }) }, 'Spill igjen'),
      h('button', { class: 'button button-wide button-ghost', type: 'button', onclick: () => navigate('/', { replace: true }) }, 'Hjem'),
    ),
  );
}

function gameScreen(status, ...children) {
  const body = h('main', { class: 'content game-content' }, children);
  const page = h('div', { class: 'screen screen-game' }, h('header', { class: 'topbar' }, backButton('Avslutt'), status), body);
  return { page, body };
}

function flash(node, name) {
  node.classList.remove(name);
  void node.offsetWidth;
  node.classList.add(name);
}

// --- Tidsjag ---

const RUSH_SECONDS = 60;
const RUSH_BONUS = 2;

function rushGame(game, onCleanup) {
  const passed = highestPassed();
  const onlyHours = passed < 3;
  let solved = 0;
  let combo = 0;
  let points = 0;
  let left = RUSH_SECONDS;
  let last = 0;
  let timer = null;
  let target = null;

  const counter = h('strong', { class: 'game-counter' }, '0');
  const bar = h('span', { style: 'width: 100%' });
  const goal = h('div', { class: 'rush-goal', 'aria-live': 'polite' }, h('p', { class: 'muted' }, 'Dra viserne til riktig tid og slipp. Klokka sjekker selv, og hver riktig gir 2 sekunder ekstra.'));
  const parts = h('div', { class: 'part-chips' });
  const clock = createClock({
    time: 0,
    drag: [],
    onRelease: (time) => {
      if (!target || left <= 0) return;
      if (sameClockTime(time, target.time)) hit();
      else showParts(time);
    },
  });
  const stage = h('div', { class: 'clock-stage' }, clock.el);
  const start = h('button', { class: 'button button-wide', type: 'button', onclick: begin }, 'Start');
  const skip = h('button', { class: 'button button-wide button-ghost', type: 'button', hidden: true, onclick: () => { combo = 0; play('tap'); next(); } }, 'Hopp over');
  const { page, body } = gameScreen(counter, h('div', { class: 'time-bar' }, bar), goal, stage, parts, start, skip);

  /** Etter et slipp ser hun hvilken viser som står riktig, men ikke hvor den andre skal. */
  function showParts(time) {
    const result = compareTimes(time, target.time);
    parts.replaceChildren(
      ...[['hour', 'Time'], ...(onlyHours ? [] : [['minute', 'Minutter']])].map(([part, name]) =>
        h('span', { class: `part-chip ${result[part] ? 'is-right' : ''}` }, icon(result[part] ? 'check' : 'close'), name),
      ),
    );
  }

  function next() {
    target = rushTarget(passed, solved, clock.getTime());
    goal.replaceChildren(target.digital ? digitalText(target.text) : h('h1', {}, target.text));
    parts.replaceChildren();
  }

  function hit() {
    solved += 1;
    combo += 1;
    points += 5 + Math.min(combo, 5);
    left = Math.min(RUSH_SECONDS, left + RUSH_BONUS);
    counter.textContent = String(solved);
    recordAnswer(true);
    play(combo >= 3 ? 'crit' : 'correct');
    flash(stage, 'is-flash');
    flash(counter, 'is-pop');
    next();
  }

  function begin() {
    start.remove();
    skip.hidden = false;
    clock.configure({ drag: onlyHours ? ['hour'] : ['hour', 'minute'], snapHour: onlyHours, hourStep: !onlyHours, snapMinutes: 5 });
    play('boss');
    next();
    last = performance.now();
    timer = setInterval(() => {
      const now = performance.now();
      // Tiden står stille når appen ikke er fremme.
      if (!document.hidden) left -= Math.min(0.5, (now - last) / 1000);
      last = now;
      bar.style.width = `${Math.max(0, (left / RUSH_SECONDS) * 100)}%`;
      bar.classList.toggle('is-low', left <= 10);
      if (left <= 0) finish();
    }, 100);
  }

  function finish() {
    clearInterval(timer);
    clock.destroy();
    body.replaceChildren(resultScreen(game, { value: solved, points, title: solved >= 10 ? 'For et tempo!' : 'Tiden er ute!', text: solved ? `Du stilte ${solved} ${solved === 1 ? 'klokke' : 'klokker'} riktig.` : 'Ta deg tid til å se på målet først. Farten kommer av seg selv.' }));
  }

  onCleanup(() => {
    clearInterval(timer);
    clock.destroy();
  });
  return page;
}

const digitalText = (text) => h('div', { class: 'digital' }, h('span', { class: 'digital-time' }, text));

// --- Hvelvet ---

function vaultGame(game, onCleanup) {
  const locks = makeLocks(highestPassed());
  let index = 0;
  let firstTry = true;
  let points = 0;
  let perfect = 0;
  let run = getState().arcade.hvelvRun ?? 0;
  let bestRun = run;
  let timer = null;
  let clock = null;
  let dial = null;

  const bolts = h('div', { class: 'bolts', role: 'img', 'aria-label': 'Låser' }, locks.map(() => h('span', {}, icon('lock'))));
  const title = h('h1', { class: 'round-prompt', 'aria-live': 'polite' });
  const area = h('div', { class: 'vault-area' });
  const message = h('p', { class: 'vault-message', 'aria-live': 'polite' });
  const open = h('button', { class: 'button button-wide', type: 'button', onclick: tryLock }, 'Åpne låsen');
  const { page, body } = gameScreen(bolts, title, area, message, open);

  const cleanLock = () => {
    clock?.destroy();
    dial?.destroy();
    dial = null;
  };

  function showLock() {
    const lock = locks[index];
    cleanLock();
    firstTry = true;
    open.disabled = false;
    message.textContent = '';
    [...bolts.children].forEach((bolt, i) => bolt.classList.toggle('is-current', i === index));
    if (lock.reversed) {
      // Omvendt lås: koden er digital, og hun stiller den analoge klokka.
      title.textContent = 'Still klokka etter koden.';
      clock = createClock({ time: sameClockTime(lock.time, 0) ? 180 : 0, drag: ['hour', 'minute'], hourStep: true, snapMinutes: 5 });
      area.replaceChildren(lock.hours24 ? digitalDisplay(lock.time) : digitalText(digital(lock.time).replace(/^0/, '')), h('div', { class: 'clock-stage' }, clock.el));
    } else {
      title.textContent = 'Les klokka og tast koden.';
      clock = createClock({ time: lock.time });
      dial = createDial({ hours24: lock.hours24, step: 5 });
      area.replaceChildren(...[lock.hours24 && dayBadge(lock.time), h('div', { class: 'clock-stage' }, clock.el), dial.el].filter(Boolean));
    }
  }

  function tryLock() {
    const lock = locks[index];
    const answer = dial ? dial.getTime() : clock.getTime();
    const result = compareTimes(answer, lock.time, { hours24: Boolean(dial) && lock.hours24 });
    const right = result.hour && result.minute;
    if (firstTry) recordAnswer(right);

    if (!right) {
      firstTry = false;
      run = 0;
      play('wrong');
      flash(area, 'is-shaking');
      dial?.mark(result);
      if (result.minute) message.textContent = 'Minuttene stemmer. Se en gang til på timen.';
      else if (result.hour) message.textContent = 'Timen stemmer. Se en gang til på minuttene.';
      else message.textContent = 'Klikk … den satt fast. Ta én viser om gangen.';
      return;
    }

    if (firstTry) {
      run += 1;
      perfect += 1;
      bestRun = Math.max(bestRun, run);
    }
    points += firstTry ? 20 : 10;
    open.disabled = true;
    dial?.lock();
    dial?.mark(result);
    clock.configure({ drag: [] });
    bolts.children[index].classList.add('is-open');
    message.textContent = 'Klikk! Låsen er åpen.';
    play('bolt');
    timer = setTimeout(() => {
      index += 1;
      if (index < locks.length) showLock();
      else finish();
    }, 1000);
  }

  function finish() {
    cleanLock();
    getState().arcade.hvelvRun = run;
    const all = perfect === VAULT_LOCKS;
    if (all) points += 30;
    body.replaceChildren(resultScreen(game, {
      value: bestRun,
      points,
      title: all ? 'Hvelvet er åpent!' : 'Du kom deg inn!',
      text: all ? 'Alle låsene på første forsøk. Rekken fortsetter i neste hvelv.' : `${perfect} av ${VAULT_LOCKS} låser gikk opp på første forsøk. Rekken fortsetter fra hvelv til hvelv.`,
    }));
  }

  showLock();
  onCleanup(() => {
    clearTimeout(timer);
    cleanLock();
  });
  return page;
}

// --- Klokkepar ---

function pairsGame(game, onCleanup) {
  const cards = makePairs(highestPassed());
  let moves = 0;
  let found = 0;
  let open = [];
  let busy = false;
  let timer = null;

  const counter = h('strong', { class: 'game-counter' }, '0 trekk');
  const grid = h('div', { class: 'card-grid' });
  const { page, body } = gameScreen(counter, h('h1', { class: 'round-prompt' }, 'Finn parene'), h('p', { class: 'muted center' }, 'Hver klokke har en makker som viser samme tid.'), grid);

  const nodes = cards.map((card, i) => {
    const front = h(
      'span',
      { class: 'flip-front' },
      card.text ? h('span', { class: card.digital ? 'card-digital' : 'card-words' }, card.text) : createClock({ time: card.time }).el,
    );
    const node = h('button', { class: 'flip-card', type: 'button', 'aria-label': `Kort ${i + 1}`, onclick: () => flip(i) }, h('span', { class: 'flip-inner' }, h('span', { class: 'flip-back' }, icon('bolt')), front));
    return node;
  });
  grid.append(...nodes);

  function flip(i) {
    if (busy || open.includes(i) || nodes[i].classList.contains('is-found')) return;
    play('flip');
    nodes[i].classList.add('is-open');
    open.push(i);
    if (open.length < 2) return;
    moves += 1;
    counter.textContent = `${moves} trekk`;
    const [a, b] = open;
    busy = true;
    const match = cards[a].pair === cards[b].pair;
    timer = setTimeout(() => {
      if (match) {
        found += 1;
        play('correct');
        [a, b].forEach((n) => nodes[n].classList.add('is-found'));
      } else {
        [a, b].forEach((n) => nodes[n].classList.remove('is-open'));
      }
      open = [];
      busy = false;
      if (found === PAIRS) timer = setTimeout(finish, 700);
    }, match ? 450 : 1300);
  }

  function finish() {
    const points = Math.max(20, 80 - Math.max(0, moves - PAIRS) * 4);
    body.replaceChildren(resultScreen(game, { value: moves, points, title: 'Alle parene er funnet!', text: `Du brukte ${moves} trekk. Færre trekk gir flere poeng.` }));
  }

  onCleanup(() => clearTimeout(timer));
  return page;
}

const GAMES = { jag: rushGame, hvelv: vaultGame, par: pairsGame };

export function gameView({ params, onCleanup }) {
  const game = ARCADE.find((g) => g.id === params.id);
  if (!game || !arcadeOpen(game)) {
    queueMicrotask(() => navigate('/spill', { replace: true }));
    return h('div');
  }
  return GAMES[game.id](game, onCleanup);
}
