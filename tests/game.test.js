import assert from 'node:assert/strict';
import test from 'node:test';
import { BOSSES } from '../js/bosses.js';
import * as game from '../js/game.js';
import { LEVELS } from '../js/levels/index.js';
import { seeded } from '../js/levels/random.js';
import { earnedParts } from '../js/parts.js';
import { digital, mod, sameClockTime, timePhrase } from '../js/time.js';
import { TRICKS, tricksFor } from '../js/tricks.js';

const SEEDS = Array.from({ length: 150 }, (_, i) => i + 1);

test('duell: fem riktige på rad slår tyven, og 10 oppgaver rekker for den som bommer litt', () => {
  const play = (answers) => {
    let hp = game.BOSS_HP;
    let combo = 0;
    for (const right of answers) {
      combo = right ? combo + 1 : 0;
      if (right) hp -= game.damageFor(combo);
    }
    return hp <= 0;
  };
  assert.ok(play([1, 1, 1, 1, 1]));
  assert.ok(!play([1, 1, 1, 1]));
  assert.ok(play([1, 1, 1, 0, 1, 1, 1]), 'én bom');
  assert.ok(!play([1, 0, 1, 0, 1, 0, 1, 0, 1, 0]), 'annenhver riktig er ikke nok');
});

test('duellen har 10 ulike oppgaver på alle nivåer, og hvert nivå har en tyv', () => {
  for (const level of LEVELS) {
    assert.ok(BOSSES.some((boss) => boss.level === level.n));
    for (const seed of SEEDS) {
      const deck = game.buildDeck(level.content.makeRound, seeded(seed));
      assert.equal(deck.length, game.DECK_SIZE, `nivå ${level.n}`);
      assert.equal(new Set(deck.map(game.questionKey)).size, deck.length, `nivå ${level.n}`);
      const early = deck.slice(0, 5).map((q) => q.type);
      if (level.n >= 2 && level.n !== 8) assert.ok(early.includes('set'), `nivå ${level.n} mangler stilling tidlig`);
      if ([3, 4, 5, 7, 8].includes(level.n)) assert.ok(early.includes('dial'), `nivå ${level.n} mangler digital tidlig`);
    }
  }
});

test('stjerner: gammel fremdrift regnes om og går aldri tapt', () => {
  assert.equal(game.starsOf({ rounds: 1, best: 5, passed: true }), 3);
  assert.equal(game.starsOf({ rounds: 1, best: 4, passed: true }), 2);
  assert.equal(game.starsOf({ rounds: 1, best: 2, passed: false }), 0);
  assert.equal(game.starsOf({ passed: true, best: 5, stars: 1 }), 1);
});

test('lagring: gammel data beholdes, og en dårligere duell tar ikke stjerner', async () => {
  const old = { version: 1, sound: true, levels: { 1: { rounds: 2, best: 5, passed: true } }, stats: { answered: 60, correct: 50, streak: 4, bestStreak: 12, days: ['2026-12-01'] }, owned: ['papir'], pending: [], design: { face: 'papir' } };
  const memory = { 'tikk-v1': JSON.stringify(old) };
  globalThis.localStorage = { getItem: (key) => memory[key] ?? null, setItem: (key, value) => { memory[key] = value; } };
  const store = await import('../js/store.js');
  assert.deepEqual(store.getState().owned, ['papir']);
  assert.equal(store.getState().design.face, 'papir');
  assert.equal(store.getState().points, 500);
  assert.equal(store.levelStars(1), 3);
  assert.ok(store.isLevelOpen(2));
  store.recordDuel(1, { won: true, stars: 1 });
  assert.equal(store.levelStars(1), 3);
  store.recordDuel(1, { won: false, stars: 1 });
  assert.equal(store.levelStars(1), 3);
  assert.equal(store.recordDuel(2, { won: true, stars: 2 }).newlyPassed, true);
  assert.equal(store.recordArcade('par', 20, { lowIsBest: true }), true);
  assert.equal(store.recordArcade('par', 22, { lowIsBest: true }), false);
  assert.equal(JSON.parse(memory['tikk-v1']).arcade.par, 20);
});

test('triks røper aldri svaret i teksten, og nye oppgaver har alltid et triks', () => {
  const plain = (html) => html.replace(/<[^>]+>/g, '').toLowerCase();
  for (const level of LEVELS) {
    for (const seed of SEEDS) {
      for (const question of level.content.makeRound(seeded(seed))) {
        const tricks = tricksFor(question, level.n);
        assert.ok(tricks.length <= 3);
        if (level.n >= 2 && level.n !== 6) assert.ok(tricks.length >= 1, `nivå ${level.n}: ${question.prompt}`);
        const answers = [];
        if (question.type === 'choice') answers.push(question.options.find((o) => o.correct).label);
        if (question.type === 'dial' || question.type === 'set') answers.push(timePhrase(question.target), digital(question.target, { hours24: true }));
        for (const trick of tricks) {
          for (const answer of answers.filter(Boolean)) {
            // Enkeltord som «to» og «ti» finnes i vanlige setninger, så det er hele svaret som sjekkes.
            if (/^[a-zæøå]{1,6}$/i.test(answer)) continue;
            const pattern = new RegExp(`(^|[^\\wæøå])${answer.toLowerCase()}($|[^\\wæøå])`);
            assert.doesNotMatch(plain(trick.text), pattern, `${trick.name} røper «${answer}»`);
          }
        }
      }
    }
  }
});

test('triks er bare fra nivåer hun har kommet til', () => {
  for (const level of LEVELS) {
    for (const question of level.content.makeRound(seeded(7))) assert.ok(tricksFor(question, level.n).every((t) => t.level <= level.n));
  }
  assert.equal(new Set(TRICKS.map((t) => t.id)).size, TRICKS.length);
});

test('Tidsjag: målene følger det hun har lært, og digitalt kommer først etter analoge minutter', () => {
  for (const seed of SEEDS) {
    const rng = seeded(seed);
    let previous = 0;
    for (let solved = 0; solved < 8; solved += 1) {
      const easy = game.rushTarget(2, solved, previous, rng);
      assert.equal(easy.digital, false);
      assert.equal(easy.time % 60, 0);
      const hard = game.rushTarget(7, solved, previous, rng);
      assert.ok(!sameClockTime(hard.time, previous));
      assert.equal(hard.time % 5, 0);
      previous = hard.time;
    }
  }
});

test('Hvelvet og Klokkepar lager gyldige, ulike oppgaver', () => {
  for (const passed of [3, 4, 5, 7, 8]) {
    for (const seed of SEEDS) {
      const locks = game.makeLocks(passed, seeded(seed));
      assert.equal(locks.length, game.VAULT_LOCKS);
      assert.equal(new Set(locks.map((l) => mod(l.time, 720))).size, locks.length);
      assert.ok(locks.every((l) => l.time >= 0 && l.time < 1440 && (passed >= 7 || l.time < 720)));
      const cards = game.makePairs(passed, seeded(seed));
      assert.equal(cards.length, 12);
      for (let pair = 0; pair < game.PAIRS; pair += 1) {
        const two = cards.filter((card) => card.pair === pair);
        assert.equal(two.length, 2);
        assert.equal(two.filter((card) => card.text).length, 1);
      }
    }
  }
});

test('sammenligning av tider sier hvilken del som er riktig', () => {
  assert.deepEqual(game.compareTimes(150, 870), { hour: true, minute: true });
  assert.deepEqual(game.compareTimes(150, 870, { hours24: true }), { hour: false, minute: true });
  assert.deepEqual(game.compareTimes(155, 150), { hour: true, minute: false });
});

test('rang og deler fra spillhallen', () => {
  assert.equal(game.rankFor(0).name, 'Lærling');
  assert.equal(game.rankFor(99999).next, null);
  const base = { levels: {}, stats: { correct: 0, bestStreak: 0, days: [] } };
  assert.ok(!earnedParts(base).includes('arkade'));
  assert.ok(earnedParts({ ...base, arcade: { jag: 10 } }).includes('arkade'));
  assert.ok(earnedParts({ ...base, arcade: { par: 12 } }).includes('memo'));
  assert.ok(!earnedParts({ ...base, arcade: { par: 15 } }).includes('memo'));
  const all = Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((n) => [n, { passed: true, stars: 3 }]));
  assert.ok(earnedParts({ ...base, levels: all }).includes('lyn'));
});
