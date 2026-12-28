import { createClock } from '../clock.js';
import { BOSSES, bossFor } from '../bosses.js';
import { ARCADE, rankFor } from '../game.js';
import { LEVELS } from '../levels/index.js';
import { navigate } from '../router.js';
import { play } from '../sound.js';
import { PARTS } from '../parts.js';
import { getState, isLevelOpen, isOwned, levelProgress, levelStars, practiceLevels, setSound } from '../store.js';
import { TRICKS } from '../tricks.js';
import { arcadeTile } from './arcade.js';
import { bossArt } from './boss.js';
import { openPackages } from './package.js';
import { capitalize, digital, nowInMinutes, timePhrase } from '../time.js';
import { h, icon, starRow } from '../ui.js';

function soundButton() {
  const button = h('button', { class: 'icon-button', type: 'button' });
  const render = () => {
    const on = getState().sound;
    button.replaceChildren(icon(on ? 'soundOn' : 'soundOff'));
    button.setAttribute('aria-label', on ? 'Skru av lyd' : 'Skru på lyd');
  };
  button.addEventListener('click', () => {
    setSound(!getState().sound);
    render();
    play('tap');
  });
  render();
  return button;
}

/** Hennes klokke viser tiden nå. Trykk for å se svaret. */
function nowCard(onCleanup) {
  const clock = createClock({ time: nowInMinutes() });
  const answer = h('p', { class: 'now-answer' });
  let revealed = false;

  const update = () => {
    const now = nowInMinutes();
    clock.setTime(now);
    answer.textContent = revealed ? `${capitalize(timePhrase(now))} · ${digital(now, { hours24: true })}` : 'Hva er klokka nå?';
  };
  const timer = setInterval(update, 10_000);
  onCleanup(() => clearInterval(timer));
  update();

  return h(
    'button',
    {
      class: 'now-card',
      type: 'button',
      onclick: () => {
        revealed = !revealed;
        play('tap');
        update();
      },
    },
    h('div', { class: 'now-clock' }, clock.el),
    answer,
  );
}

/** Uåpnede pakker venter øverst, så de ikke blir glemt om hun gikk ut før hun åpnet dem. */
function pendingCard() {
  const count = getState().pending.length;
  if (!count) return null;
  return h(
    'button',
    {
      class: 'pack-card home-pack',
      type: 'button',
      onclick: async () => {
        await openPackages();
        navigate('/', { replace: true });
      },
    },
    h('span', { class: 'pack-card-gift' }),
    h('span', {}, h('strong', {}, count === 1 ? 'En uåpnet pakke' : `${count} uåpnede pakker`), h('small', {}, 'Trykk for å åpne')),
  );
}

/** Rang og poeng. Poengene kommer fra dueller, øving og spillhallen. */
function rankCard() {
  const { points, stats } = getState();
  const rank = rankFor(points);
  return h(
    'section',
    { class: 'rank-card' },
    h('span', { class: 'rank-badge' }, String(rank.index + 1)),
    h(
      'div',
      { class: 'rank-text' },
      h('strong', {}, rank.name),
      h('div', { class: 'rank-bar' }, h('span', { style: `width: ${Math.round(rank.progress * 100)}%` })),
      h('small', {}, rank.next ? `${rank.next.from - points} poeng til ${rank.next.name}` : `${points} poeng · høyeste rang`),
    ),
    h('span', { class: `streak-chip ${stats.streak >= 3 ? 'is-hot' : ''}`, 'aria-label': `${stats.streak} riktige på rad` }, icon('flame'), String(stats.streak)),
  );
}

/** Neste tidstyv. Har hun prøvd før, går hun rett til duellen uten å se forklaringen på nytt. */
function wantedCard(level) {
  const boss = bossFor(level.n);
  const tried = levelProgress(level.n).rounds > 0;
  return h(
    'button',
    { class: 'wanted-card', type: 'button', style: `--boss: ${boss.colors[0]}; --boss-dark: ${boss.colors[1]}`, onclick: () => navigate(tried ? `/niva/${level.n}/oppgaver` : `/niva/${level.n}`) },
    h('span', { class: 'wanted-art' }, bossArt(boss)),
    h('span', { class: 'wanted-text' }, h('small', {}, tried ? 'Slapp unna sist' : `Ettersøkt · nivå ${level.n}`), h('strong', {}, boss.name), h('span', {}, boss.crime), h('span', { class: 'wanted-go' }, tried ? 'Prøv igjen' : level.title, icon('forward'))),
  );
}

function practiceCard(pathDone) {
  const levels = practiceLevels();
  if (!levels.length) return null;
  return h(
    'button',
    { class: 'practice-card', type: 'button', onclick: () => navigate('/ovingsrom') },
    h('small', {}, 'Øvingsrom'),
    h('strong', {}, 'Bland og øv'),
    h('span', { class: 'muted' }, pathDone ? 'Alle tyvene er tatt. Hold deg skarp!' : `10 oppgaver fra ${levels.length === 1 ? 'ett nivå' : `${levels.length} nivåer`}`),
    h('span', { class: 'continue-arrow' }, icon('forward')),
  );
}

function levelCard(level) {
  const open = isLevelOpen(level.n);
  const { passed } = levelProgress(level.n);
  const boss = bossFor(level.n);
  const state = !open ? 'locked' : passed ? 'done' : 'open';
  return h(
    'button',
    {
      class: `level-card is-${state}`,
      type: 'button',
      disabled: !open,
      onclick: () => {
        play('tap');
        navigate(`/niva/${level.n}`);
      },
    },
    h('span', { class: 'level-boss' }, bossArt(boss, { caught: passed, unknown: !open })),
    h('span', { class: 'level-text' }, h('strong', {}, `${level.n}. ${level.title}`), h('small', {}, open ? `${passed ? 'Tatt' : 'Ettersøkt'}: ${boss.name}` : level.subtitle)),
    passed ? starRow(levelStars(level.n)) : h('span', { class: 'level-status is-open' }, open ? 'Start' : icon('lock')),
  );
}

export function homeView({ onCleanup }) {
  const current = LEVELS.find((level) => isLevelOpen(level.n) && !levelProgress(level.n).passed);
  const caught = BOSSES.filter((boss) => levelProgress(boss.level).passed).length;

  return h(
    'div',
    { class: 'screen screen-home' },
    h(
      'header',
      { class: 'home-top' },
      h('span', { class: 'brand' }, 'Tikk'),
      h(
        'div',
        { class: 'home-actions' },
        soundButton(),
        h('button', { class: 'icon-button', type: 'button', 'aria-label': 'Innstillinger', onclick: () => navigate('/innstillinger') }, icon('settings')),
      ),
    ),
    h(
      'main',
      { class: 'content' },
      pendingCard(),
      rankCard(),
      current ? wantedCard(current) : practiceCard(true),
      h('div', { class: 'section-head' }, h('h2', {}, 'Spillhall'), h('button', { class: 'link-button', type: 'button', onclick: () => navigate('/spill') }, 'Se alle')),
      h('div', { class: 'game-tiles' }, ARCADE.map(arcadeTile)),
      h('div', { class: 'section-head' }, h('h2', {}, 'Tidstyvene'), h('small', {}, `${caught} av ${BOSSES.length} tatt`)),
      h('div', { class: 'level-list' }, LEVELS.map(levelCard)),
      current ? practiceCard(false) : null,
      h('h2', { class: 'section-title' }, 'Klokka di'),
      nowCard(onCleanup),
      h(
        'div',
        { class: 'tile-row is-three' },
        h('button', { class: 'tile', type: 'button', onclick: () => navigate('/verksted') }, icon('wrench'), h('strong', {}, 'Verksted'), h('small', {}, 'Bygg klokka')),
        h('button', { class: 'tile', type: 'button', onclick: () => navigate('/samling') }, icon('grid'), h('strong', {}, 'Samling'), h('small', {}, `${PARTS.filter((part) => isOwned(part.id)).length} av ${PARTS.length}`)),
        h('button', { class: 'tile', type: 'button', onclick: () => navigate('/triks') }, icon('bulb'), h('strong', {}, 'Triksbok'), h('small', {}, `${TRICKS.filter((trick) => isLevelOpen(trick.level)).length} av ${TRICKS.length}`)),
      ),
    ),
  );
}
