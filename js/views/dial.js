// Digital klokke hun stiller selv, med opp- og nedknapper for timer og minutter.
import { play } from '../sound.js';
import { mod } from '../time.js';
import { h, icon } from '../ui.js';

const pad = (n) => String(n).padStart(2, '0');

/** hours24: 00–23, ellers 1–12. getTime() svarer i minutter. */
export function createDial({ hours24 = false, step = 5, hour = 12, minute = 0 } = {}) {
  let value = { hour: hours24 ? hour % 24 : hour, minute };
  let locked = false;
  let holdTimer = null;

  const digits = { hour: h('span', { class: 'dial-digits' }), minute: h('span', { class: 'dial-digits' }) };
  const columns = {};

  function render() {
    digits.hour.textContent = hours24 ? pad(value.hour) : String(value.hour);
    digits.minute.textContent = pad(value.minute);
  }

  function change(part, direction) {
    if (locked) return;
    if (part === 'minute') value.minute = mod(value.minute + direction * step, 60);
    else value.hour = hours24 ? mod(value.hour + direction, 24) : mod(value.hour - 1 + direction, 12) + 1;
    columns[part].classList.remove('is-right', 'is-wrong');
    play('tick');
    render();
  }

  const release = () => {
    clearTimeout(holdTimer);
    holdTimer = null;
  };

  function stepButton(part, direction) {
    const name = `${part === 'hour' ? 'Time' : 'Minutter'} ${direction > 0 ? 'opp' : 'ned'}`;
    return h(
      'button',
      {
        class: 'dial-step',
        type: 'button',
        'aria-label': name,
        onpointerdown: () => {
          release();
          change(part, direction);
          // Holder hun inne, ruller tallene videre.
          const repeat = () => {
            change(part, direction);
            holdTimer = setTimeout(repeat, 110);
          };
          holdTimer = setTimeout(repeat, 420);
        },
        onpointerup: release,
        onpointerleave: release,
        onpointercancel: release,
        // Tastatur og skjermleser gir klikk uten peker.
        onclick: (event) => event.detail === 0 && change(part, direction),
      },
      icon(direction > 0 ? 'up' : 'down'),
    );
  }

  for (const part of ['hour', 'minute']) {
    columns[part] = h('div', { class: 'dial-column' }, stepButton(part, 1), digits[part], stepButton(part, -1));
  }
  const el = h('div', { class: 'dial', role: 'group', 'aria-label': 'Digital klokke' }, columns.hour, h('span', { class: 'dial-colon' }, ':'), columns.minute);
  render();

  return {
    el,
    getTime: () => (hours24 ? value.hour : value.hour % 12) * 60 + value.minute,
    setTime(time) {
      const total = mod(time, 1440);
      const hour24 = Math.floor(total / 60);
      value = { hour: hours24 ? hour24 : hour24 % 12 || 12, minute: total % 60 };
      render();
    },
    lock() {
      locked = true;
      release();
      el.classList.add('is-locked');
    },
    /** Viser hvilken del som stemmer: { hour: true, minute: false }. */
    mark(result) {
      for (const part of ['hour', 'minute']) {
        columns[part].classList.toggle('is-right', result[part]);
        columns[part].classList.toggle('is-wrong', !result[part]);
      }
    },
    destroy: release,
  };
}
