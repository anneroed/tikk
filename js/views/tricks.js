// Triksboka: alle triksene hun har lært, med en liten klokke som viser ideen.
import { createClock } from '../clock.js';
import { isLevelOpen } from '../store.js';
import { TRICKS } from '../tricks.js';
import { h, icon, subpage } from '../ui.js';

export function tricksView() {
  return subpage(
    'Triksbok',
    h('p', { class: 'muted' }, 'Triksene viser hvordan du kan tenke. Du finner dem under oppgavene, og de er gratis å bruke.'),
    h(
      'div',
      { class: 'trick-list' },
      [...TRICKS].sort((a, b) => a.level - b.level).map((trick) => {
        if (!isLevelOpen(trick.level)) {
          return h('div', { class: 'trick-page is-locked' }, h('span', { class: 'trick-clock' }, icon('lock')), h('div', {}, h('strong', {}, '???'), h('p', {}, `Lærer du på nivå ${trick.level}`)));
        }
        const { highlight = [], ...look } = trick.demo;
        const clock = createClock(look);
        clock.highlight(highlight);
        return h('div', { class: 'trick-page' }, h('span', { class: 'trick-clock' }, clock.el), h('div', {}, h('strong', {}, trick.name), h('p', { html: trick.text })));
      }),
    ),
  );
}
