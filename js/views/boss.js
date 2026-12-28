// Tegner tidstyvene i SVG av enkle former og klokkedeler.
const NS = 'http://www.w3.org/2000/svg';
let uid = 0;

function svg(tag, attributes = {}, ...children) {
  const element = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.append(...children);
  return element;
}

/** Kroppen: en stjerneform med myke hjørner. depth er hvor spiss den er, twist hvor mye den vris. */
function bodyPath({ points, depth, twist }) {
  const steps = points * 2;
  const at = (i) => {
    const outer = i % 2 === 0;
    const angle = ((i / steps) * 360 + (outer ? twist : 0)) * (Math.PI / 180);
    const radius = outer ? 48 : 48 - depth - (points <= 4 ? 6 : 2);
    return [60 + radius * Math.sin(angle), 60 - radius * Math.cos(angle)];
  };
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const f = (p) => p.map((v) => v.toFixed(1)).join(' ');
  let d = `M${f(mid(at(steps - 1), at(0)))}`;
  for (let i = 0; i < steps; i += 1) d += `Q${f(at(i))} ${f(mid(at(i), at((i + 1) % steps)))}`;
  return `${d}Z`;
}

const DARK = '#0b0d12';
const eye = (x, y, r = 8) => [
  svg('circle', { cx: x, cy: y, r, fill: '#fff' }),
  svg('circle', { cx: x, cy: y + 1, r: r * 0.5, fill: DARK, class: 'boss-pupil' }),
];
const line = (d, width = 4) => svg('path', { d, fill: 'none', stroke: DARK, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });

const EYES = {
  round: () => [...eye(45, 52), ...eye(75, 52), line('M35 40L52 44M85 40L68 44')],
  slit: () => [line('M34 47L52 54M86 47L68 54', 6), svg('circle', { cx: 46, cy: 56, r: 3, fill: '#fff' }), svg('circle', { cx: 74, cy: 56, r: 3, fill: '#fff' })],
  one: () => [...eye(60, 50, 14), line('M43 36L77 36')],
  three: () => [...eye(42, 55, 7), ...eye(78, 55, 7), ...eye(60, 40, 8), line('M33 43L49 48M87 43L71 48')],
  split: () => [...eye(43, 52, 9), line('M68 53H84', 6), line('M60 26V72', 2)],
  digital: () => ['M36 44h14v18H36z', 'M70 44h14v18H70z'].map((d) => line(d, 5)),
};

const MOUTHS = {
  hands: () => [line('M60 78L42 71M60 78L82 73'), svg('circle', { cx: 60, cy: 78, r: 4, fill: DARK })],
  teeth: () => [svg('path', { d: 'M40 72H80L76 84H44Z', fill: DARK }), svg('path', { d: 'M44 72l4 6 4-6 4 6 4-6 4 6 4-6 4 6 4-6Z', fill: '#fff' })],
  flat: () => [line('M46 77Q60 72 74 77')],
  zigzag: () => [line('M42 77l6-5 6 7 6-7 6 7 6-7 6 5')],
};

/** caught: tyven er tatt. unknown: bare silhuett, så hun ser at det kommer noen. */
export function bossArt(boss, { caught = false, unknown = false } = {}) {
  const id = `boss${(uid += 1)}`;
  const root = svg('svg', { viewBox: '0 0 120 120', class: `boss-art ${unknown ? 'is-unknown' : ''} ${caught ? 'is-caught' : ''}`, 'aria-hidden': 'true' });
  root.append(
    svg(
      'defs',
      {},
      svg('radialGradient', { id, cx: '40%', cy: '30%', r: '80%' }, svg('stop', { offset: '0%', 'stop-color': boss.colors[0] }), svg('stop', { offset: '100%', 'stop-color': boss.colors[1] })),
    ),
    // Former med få hjørner blir mindre når de rundes av, så de skaleres opp.
    svg('path', { d: bodyPath(boss.shape), transform: `translate(60 60) scale(${boss.shape.points <= 4 ? 1.42 : boss.shape.points <= 7 ? 1.16 : 1.04}) translate(-60 -60)`, fill: unknown ? '#232936' : `url(#${id})`, class: 'boss-body' }),
  );
  if (unknown) {
    const mark = svg('text', { x: 60, y: 62, class: 'boss-question', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, '?');
    root.append(mark);
    return root;
  }
  root.append(svg('g', { class: 'boss-face' }, ...EYES[boss.eyes](), ...MOUTHS[boss.mouth]()));
  if (caught) root.append(svg('path', { d: 'M24 8V112M42 4V116M60 2V118M78 4V116M96 8V112', stroke: '#c4cad3', 'stroke-width': 4, 'stroke-linecap': 'round', class: 'boss-bars' }));
  return root;
}
