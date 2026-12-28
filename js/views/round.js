// En duell mot nivåets tidstyv, eller 10 blandede oppgaver i øvingsrommet.
// I duellen er riktige svar treff. Tre på rad gir dobbelt treff. Duellen er over når tyven er tom
// for energi, så den som kan stoffet blir fort ferdig, og den som strever får flere oppgaver.
// Feil svar gir ingen straff: appen viser riktig svar, gjerne med viserne i bevegelse.
import { createClock } from '../clock.js';
import { bossFor } from '../bosses.js';
import { BOSS_HP, buildDeck, compareTimes, damageFor, pointsFor, starsFor } from '../game.js';
import { LEVELS, levelByNumber, isBuilt } from '../levels/index.js';
import { tricksFor } from '../tricks.js';
import { goBack, navigate, setLeaveGuard } from '../router.js';
import { play } from '../sound.js';
import { MIN_PACK_SCORE, earnedParts, packPool, pickPack } from '../parts.js';
import { addPoints, getState, grantParts, isLevelOpen, ownedIds, practiceLevels, recordAnswer, recordDuel, recordPractice, recordTrick } from '../store.js';
import { makePractice } from '../levels/practice.js';
import { bossArt } from './boss.js';
import { createDial } from './dial.js';
import { packCard } from './package.js';
import { minuteOf, mod, sameClockTime, secondOf } from '../time.js';
import { dayBadge, digitalDisplay } from './digital.js';
import { backButton, confirmDialog, h, icon, starRow } from '../ui.js';

const PRAISE = ['Riktig!', 'Helt riktig!', 'Stemmer!', 'Bra!', 'Sånn ja!'];
const NOT_QUITE = ['Ikke helt', 'Nesten', 'Ikke denne gangen'];
const randomOf = (list) => list[Math.floor(Math.random() * list.length)];

/** Klokka nullstilles til dette før hvert spørsmål, så ingenting henger igjen fra forrige. */
const BASE_CLOCK = { drag: [], tappable: false, hands: true, wedge: false, quarterLines: false, hourStep: false, minuteLabels: false, seconds: false, running: false, snapHour: false, snapMinutes: 1, numerals: null };

/** Øvingsrunde: nivåene står i adressen, f.eks. #/ov/2-4-5. Bare nivåer hun har tilgang til, brukes. */
export function practiceView({ params, onCleanup }) {
  const allowed = practiceLevels();
  const chosen = String(params.levels ?? '')
    .split('-')
    .map(Number)
    .filter((n) => allowed.includes(n));
  const levels = chosen.length ? chosen : allowed;
  if (!levels.length) {
    queueMicrotask(() => navigate('/ovingsrom', { replace: true }));
    return h('div');
  }
  const questions = makePractice(levels, { skills: getState().skills });
  return roundView({ params: {}, onCleanup }, { questions, practice: levels });
}

export function roundView({ params, onCleanup }, practiceRound = null) {
  const practice = practiceRound?.practice ?? null;
  const level = practice ? null : levelByNumber(params.n);
  if (!practice && (!level || !isBuilt(level) || !isLevelOpen(level.n))) {
    queueMicrotask(() => navigate('/', { replace: true }));
    return h('div');
  }

  const boss = practice ? null : bossFor(level.n);
  const questions = practiceRound?.questions ?? buildDeck(level.content.makeRound);
  let index = 0;
  let score = 0;
  let answered = false;
  let combo = 0;
  let misses = 0;
  let earned = 0;
  let hp = BOSS_HP;
  let nextTimer = null;
  let stopTrick = null;
  let dial = null;
  let nudge = false; // etter en bom blinker triksknappen på neste oppgave

  const clock = createClock();
  const stage = h('div', { class: 'clock-stage' }, clock.el);
  const progress = h('div', { class: 'round-progress' }, questions.map(() => h('span')));
  const prompt = h('h1', { class: 'round-prompt', 'aria-live': 'polite' });
  const topic = h('p', { class: 'round-topic' });
  const hint = h('p', { class: 'clock-hint' });
  const context = h('div', { class: 'round-context' });
  const answers = h('div', { class: 'round-answers' });
  const feedback = h('section', { class: 'feedback', hidden: true });
  const streak = h('span', { class: 'streak-chip' });
  const trickBar = h('div', { class: 'trick-bar' });
  const trickCard = h('section', { class: 'trick-card', hidden: true, 'aria-live': 'polite' });
  const portrait = boss ? h('div', { class: 'duel-portrait' }, bossArt(boss)) : null;
  const speech = h('p', { class: 'duel-speech' });
  const health = h('div', { class: 'duel-health', role: 'img' }, Array.from({ length: BOSS_HP }, () => h('span')));
  const arena = boss
    ? h('section', { class: 'duel', style: `--boss: ${boss.colors[0]}; --boss-dark: ${boss.colors[1]}` }, portrait, h('div', { class: 'duel-info' }, h('strong', {}, boss.name), health, speech))
    : null;
  const body = h(
    'main',
    { class: `content round-content ${boss ? 'is-duel' : ''}` },
    arena,
    topic,
    prompt,
    context,
    stage,
    hint,
    trickCard,
    answers,
    trickBar,
    feedback,
  );

  const page = h(
    'div',
    { class: 'screen screen-round' },
    h('header', { class: 'topbar' }, backButton('Avslutt'), progress, streak),
    body,
  );

  function updateCombo() {
    streak.replaceChildren(icon('flame'), String(combo));
    streak.setAttribute('aria-label', `${combo} riktige på rad`);
    streak.classList.toggle('is-hot', combo >= 3);
  }

  function updateHealth() {
    [...health.children].forEach((cell, i) => cell.classList.toggle('is-empty', i >= hp));
    health.setAttribute('aria-label', `${hp} av ${BOSS_HP} energi igjen`);
    arena?.classList.toggle('is-weak', hp <= 3);
  }

  function say(text) {
    speech.textContent = text;
  }

  /** Spiller en CSS-animasjon på nytt. */
  function animate(node, name) {
    node.classList.remove('is-hit', 'is-crit', 'is-laughing');
    void node.offsetWidth;
    node.classList.add(name);
  }

  function floatText(text, className) {
    const node = h('span', { class: `float-text ${className}`, 'aria-hidden': 'true' }, text);
    (arena ?? stage).append(node);
    setTimeout(() => node.remove(), 1000);
  }

  function hitBoss() {
    const damage = damageFor(combo);
    hp = Math.max(0, hp - damage);
    animate(portrait, damage > 1 ? 'is-crit' : 'is-hit');
    floatText(damage > 1 ? 'DOBBELT TREFF!' : 'Treff!', damage > 1 ? 'is-crit' : '');
    updateHealth();
    say(hp ? randomOf(boss.hurt) : boss.beaten);
    return damage;
  }

  function markProgress(correct) {
    progress.children[index].classList.add(correct ? 'is-right' : 'is-wrong');
  }

  const isLast = () => index === questions.length - 1 || (boss && hp === 0);

  function showFeedback(correct, question, { sound = true } = {}) {
    answered = true;
    endTrick();
    trickBar.replaceChildren();
    if (correct) {
      score += 1;
      combo += 1;
      earned += pointsFor(combo);
    } else {
      combo = 0;
      misses += 1;
    }
    nudge = !correct;
    recordAnswer(correct, question.level ?? level?.n);
    updateCombo();
    markProgress(correct);

    if (correct) {
      const damage = boss ? hitBoss() : 0;
      if (!boss) floatText(`+${pointsFor(combo)}`, '');
      if (sound) play(damage > 1 ? 'crit' : boss ? 'hit' : 'correct');
      feedback.hidden = false;
      feedback.className = 'feedback is-right is-quick';
      feedback.replaceChildren(h('div', { class: 'feedback-head' }, h('span', { class: 'feedback-icon' }, icon('check')), h('strong', {}, randomOf(PRAISE))));
      // Riktig svar går videre av seg selv, så farten holdes oppe. Et trykk hopper rett videre.
      feedback.onclick = nextQuestion;
      nextTimer = setTimeout(nextQuestion, isLast() ? 1600 : 1150);
      return;
    }

    if (boss) {
      animate(portrait, 'is-laughing');
      say(randomOf(boss.miss));
    }
    if (sound) play('wrong');
    feedback.onclick = null;
    feedback.hidden = false;
    feedback.className = 'feedback is-wrong';
    feedback.replaceChildren(
      h('div', { class: 'feedback-head' }, h('span', { class: 'feedback-icon' }, '→'), h('strong', {}, randomOf(NOT_QUITE))),
      h('p', { html: question.explain }),
      h('button', { class: 'button button-wide', type: 'button', onclick: nextQuestion }, isLast() ? 'Se resultat' : 'Neste'),
    );
    requestAnimationFrame(() => feedback.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
  }

  // --- Triks ---

  function endTrick() {
    stopTrick?.();
    stopTrick = null;
    trickCard.hidden = true;
    clock.highlight([]);
    trickBar.querySelectorAll('.is-on').forEach((button) => button.classList.remove('is-on'));
  }

  function useTrick(trick, button) {
    const same = button.classList.contains('is-on');
    endTrick();
    if (same || answered) return;
    play('tap');
    recordTrick(trick.id);
    button.classList.add('is-on');
    trickCard.replaceChildren(
      h('strong', {}, trick.name),
      h('p', { html: trick.text }),
      ...(trick.line ? [h('div', { class: 'trick-line' }, trick.line.map((label) => h('span', {}, label)))] : []),
    );
    trickCard.hidden = false;
    const cleanup = trick.run?.({ clock, play });
    stopTrick = typeof cleanup === 'function' ? cleanup : null;
  }

  function renderTricks(question) {
    const tricks = tricksFor(question, question.level ?? level.n);
    trickBar.classList.toggle('is-nudging', nudge);
    trickBar.replaceChildren(
      ...tricks.map((trick) => {
        const button = h('button', { class: 'trick-button', type: 'button' }, icon('bulb'), trick.name);
        button.addEventListener('click', () => useTrick(trick, button));
        return button;
      }),
    );
  }

  /** Svaralternativ med egen lille klokke (koble analog og digital, «hvilken er feil?»). */
  function optionContent(option) {
    if (option.time === undefined) return option.label;
    const mini = createClock({ ...BASE_CLOCK, time: option.time });
    return [h('span', { class: 'option-clock' }, mini.el), option.label ? h('span', { class: 'option-label' }, option.label) : null];
  }

  function renderChoice(question) {
    if (question.clock) clock.configure({ ...BASE_CLOCK, ...question.clock });
    const buttons = question.options.map((option) =>
      h(
        'button',
        {
          class: option.time === undefined ? 'option' : 'option option-with-clock',
          type: 'button',
          onclick: () => {
            if (answered) return;
            buttons.forEach((button, i) => {
              button.disabled = true;
              if (question.options[i].correct) button.classList.add('is-right');
            });
            if (!option.correct) buttons[question.options.indexOf(option)].classList.add('is-wrong');
            showFeedback(option.correct, question);
          },
        },
        optionContent(option),
      ),
    );
    const long = question.options.some((o) => o.time === undefined && o.label.length > 22);
    answers.className = `round-answers ${long ? 'is-list' : 'is-grid'}`;
    answers.replaceChildren(...buttons);
  }

  function renderTap(question) {
    const { accept } = question;
    clock.configure({
      ...BASE_CLOCK,
      ...question.clock,
      // Skal hun trykke på tall, må tallene synes, uansett hvilken tallstil hun har valgt.
      numerals: 'arabiske',
      tappable: true,
      onTap: (target) => {
        if (answered) return;
        const correct = target.kind === accept.kind && (target.kind === 'num' ? target.n === accept.n : target.hand === accept.hand);
        if (target.kind === 'num') clock.markNumber(target.n, correct ? 'correct' : 'wrong');
        if (target.kind === 'hand') clock.markHand(target.hand, correct ? 'correct' : 'wrong');
        if (!correct) {
          if (accept.kind === 'num') clock.markNumber(accept.n, 'correct');
          else clock.markHand(accept.hand, 'correct');
        }
        clock.configure({ tappable: false });
        showFeedback(correct, question);
      },
    });
    answers.className = 'round-answers';
    answers.replaceChildren(h('p', { class: 'muted tap-hint' }, 'Trykk på klokka'));
  }

  function renderSet(question) {
    clock.configure({ ...BASE_CLOCK, ...question.clock, time: question.start });
    // check: 'minute' / 'second' betyr at bare den viseren teller, uansett resten av klokka.
    const isRight = (time) => {
      if (question.check === 'second') return secondOf(time) === secondOf(question.target);
      if (question.check === 'minute') return minuteOf(Math.round(time)) === minuteOf(question.target);
      return sameClockTime(time, question.target);
    };
    const answerTime = (time) => {
      if (question.check === 'second') {
        let delta = mod(secondOf(question.target) - secondOf(time), 60);
        if (delta > 30) delta -= 60;
        return Math.round(time * 60) / 60 + delta / 60;
      }
      if (question.check !== 'minute') return question.target;
      let delta = mod(minuteOf(question.target) - minuteOf(Math.round(time)), 60);
      if (delta > 30) delta -= 60;
      return Math.round(time) + delta;
    };
    const check = h(
      'button',
      {
        class: 'button button-wide',
        type: 'button',
        onclick: async () => {
          if (answered) return;
          answered = true;
          check.disabled = true;
          clock.configure({ drag: [] });
          const correct = isRight(clock.getTime());
          if (!correct) {
            // Vis riktig svar ved å flytte viserne dit de skal.
            play('wrong');
            await new Promise((resolve) => setTimeout(resolve, 350));
            await clock.animateTo(answerTime(clock.getTime()), { duration: 1200 });
            clock.highlight(['hour', 'minute']);
          }
          check.remove();
          // Feil-lyden kom før animasjonen, så den spilles ikke en gang til.
          showFeedback(correct, question, { sound: correct });
        },
      },
      'Sjekk',
    );
    answers.className = 'round-answers';
    answers.replaceChildren(check);
  }

  /** Hun taster den digitale tiden selv. */
  function renderDial(question) {
    if (question.clock) clock.configure({ ...BASE_CLOCK, ...question.clock });
    dial = createDial({ hours24: question.hours24, step: question.step });
    const check = h(
      'button',
      {
        class: 'button button-wide',
        type: 'button',
        onclick: async () => {
          if (answered) return;
          answered = true;
          const result = compareTimes(dial.getTime(), question.target, { hours24: question.hours24 });
          const correct = result.hour && result.minute;
          dial.lock();
          dial.mark(result);
          check.remove();
          if (!correct) {
            play('wrong');
            await new Promise((resolve) => setTimeout(resolve, 900));
            dial.setTime(question.target);
            dial.mark({ hour: true, minute: true });
          }
          showFeedback(correct, question, { sound: correct });
        },
      },
      'Sjekk',
    );
    answers.className = 'round-answers is-dial';
    answers.replaceChildren(dial.el, check);
  }

  function showQuestion() {
    const question = questions[index];
    dial?.destroy();
    dial = null;
    answered = false;
    clock.clearMarks();
    clock.highlight([]);
    feedback.hidden = true;
    progress.children[index].classList.add('is-current');
    prompt.textContent = question.prompt;
    // I øvingsrommet står det hvilket nivå oppgaven er fra, så hun vet hva det handler om.
    const from = question.level ? levelByNumber(question.level) : null;
    topic.textContent = from ? `Nivå ${from.n} · ${from.title}` : '';
    topic.hidden = !from;
    hint.textContent = question.hint ?? '';
    hint.hidden = !question.hint;
    body.classList.toggle('has-dial', question.type === 'dial');
    stage.hidden = !question.clock && question.type !== 'tap';
    // Digital klokke og/eller «om ettermiddagen»-merke over den analoge klokka.
    context.replaceChildren(
      ...[
        question.digital !== undefined && digitalDisplay(question.digital, { seconds: question.digitalSeconds }),
        question.dayTime !== undefined && dayBadge(question.dayTime),
      ].filter(Boolean),
    );
    if (question.type === 'choice') renderChoice(question);
    if (question.type === 'tap') renderTap(question);
    if (question.type === 'set') renderSet(question);
    if (question.type === 'dial') renderDial(question);
    renderTricks(question);
    window.scrollTo({ top: 0 });
  }

  function nextQuestion() {
    clearTimeout(nextTimer);
    nextTimer = null;
    feedback.onclick = null;
    progress.children[index].classList.remove('is-current');
    if (!isLast()) {
      index += 1;
      showQuestion();
    } else {
      finish();
    }
  }

  function finish() {
    setLeaveGuard(null);
    if (practice) {
      finishPractice();
      return;
    }
    finishDuel();
  }

  function finishDuel() {
    const won = hp === 0;
    const stars = starsFor(misses);
    const bonus = won ? 20 * stars : 0;
    const result = recordDuel(level.n, { won, stars });
    addPoints(earned + bonus);
    const nextLevel = LEVELS.find((l) => l.n === level.n + 1);
    play(won ? 'win' : 'tap');

    // Belønninger: en pakke for duellen, pluss deler for nye nivåer og innsats (rekker, dager, stjerner).
    const packScore = score / (index + 1) >= MIN_PACK_SCORE / 5 ? 5 : 0;
    const pack = pickPack(ownedIds(), level.n, packScore);
    grantParts([...(pack ? [pack] : []), ...earnedParts(getState())]);
    let packNote = null;
    if (won && !pack && !packPool(ownedIds(), level.n).length) {
      packNote = nextLevel ? `Du har alle pakkedelene fra nivå 1–${level.n}. Nivå ${nextLevel.n} har nye!` : 'Du har alle pakkedelene.';
    }

    let message;
    if (!won) message = `${boss.name} hadde ${hp} energi igjen. Tre riktige på rad gir dobbelt treff, og triksene er gratis.`;
    else if (result.newlyPassed && nextLevel) message = `Neste tyv er ${bossFor(nextLevel.n).name}: ${nextLevel.title.toLowerCase()}.`;
    else if (result.newlyPassed) message = 'Alle åtte tidstyvene er tatt. Nå er det du som bestemmer over tiden!';
    else if (stars < 3) message = 'Klarer du uten en eneste bom, får du tre stjerner.';
    else message = 'Tre stjerner. Bedre går det ikke an å gjøre det.';

    progress.replaceChildren();
    body.replaceChildren(
      h(
        'section',
        { class: `summary ${won ? 'is-won' : ''}`, style: `--boss: ${boss.colors[0]}` },
        h('div', { class: 'summary-boss' }, bossArt(boss, { caught: won })),
        won ? starRow(stars) : null,
        h('h1', {}, won ? `${boss.name} er tatt!` : `${boss.name} slapp unna`),
        won ? h('p', { class: 'summary-quote' }, `«${boss.beaten}»`) : null,
        h('p', { class: 'muted' }, message),
        h('p', { class: 'summary-points' }, `+${earned + bonus} poeng`),
        packCard(packNote),
        h(
          'div',
          { class: 'summary-actions' },
          result.newlyPassed && nextLevel
            ? h('button', { class: 'button button-wide', type: 'button', onclick: () => navigate(`/niva/${nextLevel.n}`, { replace: true }) }, `Til nivå ${nextLevel.n}`)
            : null,
          h('button', { class: `button button-wide ${result.newlyPassed && nextLevel ? 'button-soft' : ''}`, type: 'button', onclick: () => navigate(`/niva/${level.n}/oppgaver`, { replace: true }) }, won ? 'Omkamp' : 'Prøv igjen'),
          won ? null : h('button', { class: 'button button-wide button-soft', type: 'button', onclick: () => navigate(`/niva/${level.n}`, { replace: true }) }, 'Se forklaringen'),
          h('button', { class: 'button button-wide button-ghost', type: 'button', onclick: () => goBack() }, 'Hjem'),
        ),
      ),
    );
    window.scrollTo({ top: 0 });
  }

  /**
   * Slutt på en øvingsrunde. Pakke for minst 7 av 10, fra det høyeste nivået i runden,
   * så det ikke lønner seg å øve bare på det letteste.
   */
  function finishPractice() {
    recordPractice();
    addPoints(earned);
    const need = Math.ceil(questions.length * 0.7);
    const top = Math.max(...practice);
    const pack = score >= need ? pickPack(ownedIds(), top, 5) : null;
    grantParts([...(pack ? [pack] : []), ...earnedParts(getState())]);
    play(score >= need ? 'complete' : 'tap');
    let note = null;
    if (score < need) note = `Få minst ${need} av ${questions.length} for å få en pakke.`;
    else if (!pack) note = 'Du har alle pakkedelene fra disse nivåene.';
    const again = `/ov/${practice.join('-')}`;
    body.replaceChildren(
      h(
        'section',
        { class: 'summary' },
        h('div', { class: `summary-score ${score >= need ? 'is-passed' : ''}` }, h('span', {}, String(score)), h('small', {}, `av ${questions.length}`)),
        h('h1', {}, score === questions.length ? 'Alle riktige!' : score >= need ? 'Godt øvd!' : 'Øvingen er ferdig'),
        h('p', { class: 'summary-points' }, `+${earned} poeng`),
        h('p', { class: 'muted' }, 'Nivåene du bommer mest på, kommer oftere neste gang.'),
        packCard(note),
        h(
          'div',
          { class: 'summary-actions' },
          h('button', { class: 'button button-wide', type: 'button', onclick: () => navigate(again, { replace: true }) }, 'Ny øvingsrunde'),
          h('button', { class: 'button button-wide button-soft', type: 'button', onclick: () => navigate('/ovingsrom', { replace: true }) }, 'Velg andre nivåer'),
          h('button', { class: 'button button-wide button-ghost', type: 'button', onclick: () => navigate('/', { replace: true }) }, 'Hjem'),
        ),
      ),
    );
    progress.replaceChildren();
  }

  updateCombo();
  updateHealth();
  showQuestion();
  if (boss) {
    say(boss.hello);
    play('boss');
  }
  setLeaveGuard(() =>
    confirmDialog({
      title: boss ? 'Forlate duellen?' : 'Avslutte runden?',
      text: boss ? `Da slipper ${boss.name} unna denne gangen.` : 'Runden blir ikke fullført.',
      confirm: 'Avslutt',
      cancel: 'Fortsett',
    }),
  );
  onCleanup(() => {
    clearTimeout(nextTimer);
    stopTrick?.();
    dial?.destroy();
    clock.destroy();
  });
  return page;
}
