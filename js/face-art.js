// Motivene på urskivene. Hver urskive har egen form på kanten og egen tegning, så de er lette å
// skille fra hverandre også når klokka er liten. Tegningen ligger under streker, tall og visere.
const NS = 'http://www.w3.org/2000/svg';
export const C = 100; // sentrum i viewBox 0 0 200 200

export function svg(tag, attributes = {}, ...children) {
  const element = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.append(...children);
  return element;
}

export const polar = (angle, radius) => {
  const radians = (angle * Math.PI) / 180;
  return [C + radius * Math.sin(radians), C - radius * Math.cos(radians)];
};

const point = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const closed = (points) => `M${points.map(point).join('L')}Z`;
const range = (n) => Array.from({ length: n }, (_, i) => i);
/** Radius som funksjon av vinkelen, tegnet som en lukket kurve. */
const wave = (radius, steps = 180) => closed(range(steps).map((i) => polar((i * 360) / steps, radius((i * 360) / steps))));
const circle = (radius) => `M${C} ${C - radius}A${radius} ${radius} 0 1 1 ${C - 0.01} ${C - radius}Z`;
const rad = (degrees) => (degrees * Math.PI) / 180;

/** Avrundet firkant. Høyere n gir skarpere hjørner. */
const square = (n) =>
  closed(range(120).map((i) => {
    const t = rad(i * 3);
    const axis = (v) => Math.sign(v) * Math.abs(v) ** (2 / n) * 97;
    return [C + axis(Math.cos(t)), C + axis(Math.sin(t))];
  }));

/** Formen på klokka. Alle er minst 91 i radius, så strekene alltid får plass. */
export const RIMS = {
  circle: () => circle(97),
  hand: () => wave((a) => 95.6 + 0.9 * Math.sin(rad(a * 3)) + 0.7 * Math.sin(rad(a * 7 + 40))),
  square: () => square(4.6),
  pixel: () => square(12),
  octagon: () => closed(range(8).map((i) => polar(i * 45 + 22.5, 99.5))),
  dodecagon: () => closed(range(12).map((i) => polar(i * 30 + 15, 99))),
  scallop: () => wave((a) => 95.6 + 2.6 * Math.cos(rad(a * 16)), 320),
  sun: () => closed(range(72).map((i) => polar(i * 5, i % 2 ? 93 : 99.5))),
  gear: () => closed(range(12).flatMap((i) => [[-11, 93.5], [-8, 99.5], [8, 99.5], [11, 93.5]].map(([a, r]) => polar(i * 30 + 15 + a, r)))),
};

const stroke = (d, color, width, more = {}) => svg('path', { d, fill: 'none', stroke: color, 'stroke-width': width, ...more });
const disc = (r, fill, more = {}) => svg('circle', { cx: C, cy: C, r, fill, ...more });
const ring = (r, color, width, more = {}) => svg('circle', { cx: C, cy: C, r, fill: 'none', stroke: color, 'stroke-width': width, ...more });

/** Faste «tilfeldige» stjerner, så klokka ser lik ut hver gang. */
const stars = (count, within = 92) =>
  range(count).map((i) => {
    const [x, y] = polar((i * 137.5) % 360, 12 + ((i * 53) % (within - 12)));
    return svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 0.5 + ((i * 7) % 10) / 11, fill: '#fff', opacity: 0.35 + ((i * 3) % 7) / 11 });
  });

const spiral = (offset) =>
  `M${range(46).map((i) => point(polar(offset + i * 9, 5 + i * 1.95))).join('L')}`;

export const FACE_ART = {
  // Kladdebok: ruter, rød marg og blekkblå kant.
  papir: () => [
    stroke(range(20).map((i) => `M0 ${i * 10 + 5}H200M${i * 10 + 5} 0V200`).join(''), '#a9cbe6', 0.8),
    stroke('M36 0V200', '#e5707b', 1.4),
  ],

  // Gammel TV: stråler i brunt og oransje bak en kremhvit skive.
  retro: () => [
    ...range(24).map((i) => svg('path', { d: closed([[C, C], polar(i * 15, 150), polar(i * 15 + 15, 150)]), fill: ['#d9622b', '#f0a63a', '#7a3d1d'][i % 3] })),
    disc(92, '#f4e6c6'),
    ring(56, '#f0a63a', 4, { opacity: 0.55 }),
    ring(49, '#d9622b', 4, { opacity: 0.5 }),
    ring(42, '#7a3d1d', 4, { opacity: 0.35 }),
  ],

  // Racing: to striper over skiva og en todelt ring.
  sport: () => [
    svg('path', { d: 'M78 0H94V200H78Z', fill: '#d7263d' }),
    svg('path', { d: 'M106 0H122V200H106Z', fill: '#f4f6f8', opacity: 0.35 }),
    disc(60, '#0d1b3a', { opacity: 0.45 }),
    stroke(`M${point(polar(0, 95))}A95 95 0 0 1 ${point(polar(180, 95))}`, '#d7263d', 6),
    stroke(`M${point(polar(180, 95))}A95 95 0 0 1 ${point(polar(360, 95))}`, '#2f7bff', 6),
  ],

  // Karbonfiber med gule og svarte varselstriper rundt.
  karbon: (id) => [
    svg(
      'defs',
      {},
      svg(
        'pattern',
        { id: `${id}-weave`, width: 14, height: 14, patternUnits: 'userSpaceOnUse' },
        svg('path', { d: 'M0 0H7V7H0ZM7 7H14V14H7Z', fill: '#30353c' }),
        svg('path', { d: 'M7 0H14V7H7ZM0 7H7V14H0Z', fill: '#14161a' }),
      ),
    ),
    svg('path', { d: 'M0 0H200V200H0Z', fill: `url(#${id}-weave)` }),
    ring(96, '#0c0d0f', 9),
    ring(96, '#ffd60a', 9, { 'stroke-dasharray': '12.57 12.57' }),
  ],

  // Hvit marmor med grå og gylne årer.
  marmor: () => [
    ...[
      ['M-5 60C30 66 44 40 78 52S120 92 205 70', '#aaa59d', 7, 0.35],
      ['M20 205C40 160 70 168 92 138S140 118 205 128', '#aaa59d', 9, 0.3],
      ['M130 -5C120 30 150 46 142 76S170 120 205 118', '#8f8a82', 3, 0.45],
      ['M-5 128C26 120 40 142 66 134S96 170 120 205', '#c79a2b', 2.4, 1],
      ['M62 -5C70 26 98 30 106 54S158 74 205 44', '#c79a2b', 2.4, 1],
      ['M106 54C100 76 82 82 78 104', '#c79a2b', 1.2, 1],
      ['M66 134C84 124 100 140 128 132', '#c79a2b', 1.2, 1],
    ].map(([d, color, width, opacity]) => stroke(d, color, width, { opacity, 'stroke-linecap': 'round' })),
    ring(94, '#c79a2b', 2),
  ],

  // Neonby: solnedgang i striper over et lysende rutenett.
  neon: (id) => [
    svg(
      'defs',
      {},
      svg('linearGradient', { id: `${id}-sun`, x1: 0, y1: 0, x2: 0, y2: 1 }, svg('stop', { offset: '0%', 'stop-color': '#ff9a3d' }), svg('stop', { offset: '100%', 'stop-color': '#ff2e9a' })),
    ),
    svg('circle', { cx: C, cy: 92, r: 52, fill: `url(#${id}-sun)`, opacity: 0.55 }),
    ...range(6).map((i) => svg('path', { d: `M40 ${84 + i * 8}H160V${86 + i * 9}H40Z`, fill: '#12061f' })),
    svg('path', { d: 'M0 126H200V200H0Z', fill: '#1c0733' }),
    stroke(`M0 126H200M0 134H200M0 146H200M0 164H200M0 188H200${range(13).map((i) => `M${C + (i - 6) * 9} 126L${C + (i - 6) * 34} 200`).join('')}`, '#ff3df2', 1.1, { opacity: 0.75 }),
    ring(94, '#5ef3ff', 1.6),
  ],

  // Spiralgalakse med en planet i ring.
  galakse: (id) => [
    svg(
      'defs',
      {},
      svg('radialGradient', { id: `${id}-core` }, svg('stop', { offset: '0%', 'stop-color': '#ffd9f6', 'stop-opacity': 0.9 }), svg('stop', { offset: '100%', 'stop-color': '#c86bfa', 'stop-opacity': 0 })),
    ),
    ...[[0, '#c86bfa'], [180, '#5b8cff']].flatMap(([offset, color]) => [
      stroke(spiral(offset), color, 20, { opacity: 0.22, 'stroke-linecap': 'round' }),
      stroke(spiral(offset + 6), color, 8, { opacity: 0.4, 'stroke-linecap': 'round' }),
    ]),
    disc(34, `url(#${id}-core)`),
    ...stars(60),
    svg('circle', { cx: 64, cy: 131, r: 9, fill: '#ffb347' }),
    svg('path', { d: 'M56 128Q64 133 73 129', fill: 'none', stroke: '#d9742b', 'stroke-width': 2.4 }),
    svg('ellipse', { cx: 64, cy: 131, rx: 16, ry: 4, fill: 'none', stroke: '#ffe3b0', 'stroke-width': 1.8, transform: 'rotate(-20 64 131)' }),
  ],

  // Vinternatt: nordlys, måne og fjell.
  midnatt: () => [
    ...stars(34),
    stroke('M-5 84C40 40 70 96 112 60S170 40 205 66', '#36f1a3', 26, { opacity: 0.22 }),
    stroke('M-5 76C40 32 70 88 112 52S170 32 205 58', '#36f1a3', 9, { opacity: 0.5 }),
    stroke('M-5 104C50 66 84 112 130 82S180 70 205 88', '#7a7dff', 14, { opacity: 0.3 }),
    svg('path', { d: 'M132 34A13 13 0 1 0 146 51A10.500 10.500 0 0 1 132 34Z', fill: '#fff3c4', transform: 'translate(-60 22)' }),
    svg('path', { d: 'M0 152L34 122L56 144L88 112L118 146L146 120L200 158V200H0Z', fill: '#1d3a68' }),
    svg('path', { d: 'M34 122L43 131L36 134L30 130L25 130ZM88 112L99 124L90 127L83 122L77 123ZM146 120L157 128L147 131L138 128Z', fill: '#eaf3ff' }),
    svg('path', { d: 'M0 178L40 150L78 176L112 154L156 178L200 160V200H0Z', fill: '#0a1730' }),
  ],

  // Krystall: slipte flater i blått og turkis.
  skifer: () => {
    const inner = range(8).map((i) => polar(i * 45, i % 2 ? 40 : 50));
    const outer = range(16).map((i) => polar(i * 22.5 + 11.25, 112));
    const shades = ['#123a5c', '#1b5877', '#0d2c49', '#246c86', '#15466a', '#0f3352', '#1f6280'];
    const facet = (points, i) => svg('path', { d: closed(points), fill: shades[i % shades.length], stroke: '#7fd8ee', 'stroke-width': 0.8, 'stroke-opacity': 0.55 });
    return [
      ...range(8).map((i) => facet([[C, C], inner[i], inner[(i + 1) % 8]], i * 3)),
      ...range(8).flatMap((i) => [
        facet([inner[i], outer[(i * 2 + 15) % 16], outer[i * 2]], i * 2 + 1),
        facet([inner[i], outer[i * 2], inner[(i + 1) % 8]], i * 5 + 2),
        facet([inner[(i + 1) % 8], outer[i * 2], outer[i * 2 + 1]], i * 3 + 4),
      ]),
    ];
  },

  // Regnbue i pastell, ring utenpå ring.
  pastell: () => ['#ff9fc0', '#ffc59a', '#fff0a0', '#b4ecbf', '#a9dcf7', '#cfbdf5'].map((color, i) => disc(97 - i * 11, color)).concat(disc(31, '#fff8fc')),

  // Pilotklokke med tre små målere.
  kronograf: () => [
    ring(95, '#f2f4f7', 6, { 'stroke-dasharray': '1.500 3.475' }),
    ...[[C, 139], [61, C], [139, C]].flatMap(([cx, cy], i) => [
      svg('circle', { cx, cy, r: 17, fill: '#262b33', stroke: '#aeb6c0', 'stroke-width': 1.6 }),
      svg('circle', { cx, cy, r: 12.5, fill: 'none', stroke: ['#ff5d73', '#ffd84a', '#5ce1a0'][i], 'stroke-width': 3.4, 'stroke-dasharray': '46 33', transform: `rotate(120 ${cx} ${cy})` }),
    ]),
  ],

  // Gull med flettet mønster og solstråler i kanten.
  gull: () => [
    disc(99.5, '#8a6414'),
    ...range(36).map((i) => stroke(`M${point(polar(i * 10, 91))}L${point(polar(i * 10, 99))}`, '#ffe28a', 2)),
    disc(91, '#1d1608'),
    ...range(18).map((i) => svg('ellipse', { cx: C, cy: C, rx: 88, ry: 40, fill: 'none', stroke: '#e0b23a', 'stroke-width': 0.9, opacity: 0.6, transform: `rotate(${i * 10} ${C} ${C})` })),
    ring(70, '#1d1608', 23, { opacity: 0.72 }),
    ring(91, '#ffe28a', 1.6),
  ],

  // Spillautomat: fargede piksler i kanten og figurer i hjørnene.
  arkade: () => {
    const colors = ['#ff4fa3', '#5ef3ff', '#ffe14d'];
    const cells = range(25).flatMap((i) => [[i, 0], [i, 24], [0, i], [24, i]]);
    const pixels = (rows, x, y, size, fill) =>
      svg('path', { fill, d: rows.flatMap((row, r) => [...row].map((c, col) => (c === '#' ? `M${x + col * size} ${y + r * size}h${size}v${size}h${-size}Z` : ''))).join('') });
    const heart = ['.#.#.', '#####', '#####', '.###.', '..#..'];
    const bolt = ['..##.', '.##..', '####.', '.##..', '##...'];
    return [
      stroke(range(50).map((i) => `M0 ${i * 4}H200`).join(''), '#3a2380', 1.2, { opacity: 0.6 }),
      ...cells.map(([col, row]) => svg('rect', { x: col * 8, y: row * 8, width: 8, height: 8, fill: colors[(col + row) % 3] })),
      pixels(heart, 13, 14, 3.6, '#ff4fa3'),
      pixels(bolt, 169, 14, 3.600, '#ffe14d'),
      pixels(bolt, 13, 169, 3.6, '#5ef3ff'),
      pixels(heart, 169, 169, 3.6, '#ff4fa3'),
    ];
  },

  // Bankhvelv: tannhjul, bolter og ratt.
  hvelv: () => [
    ...range(12).map((i) => {
      const [cx, cy] = polar(i * 30 + 15, 95);
      return svg('circle', { cx, cy, r: 3.1, fill: '#eef3f8', stroke: '#3c444e', 'stroke-width': 1.2 });
    }),
    stroke(range(60).map((i) => `M${point(polar(i * 6 + 3, 52))}L${point(polar(i * 6 + 3, 90))}`).join(''), '#a4b0bd', 0.9, { opacity: 0.3 }),
    disc(52, '#1f262d'),
    ring(52, '#8793a0', 2.4),
    ...range(3).map((i) => stroke(`M${point(polar(i * 60 + 30, 42))}L${point(polar(i * 60 + 210, 42))}`, '#4b5662', 6, { 'stroke-linecap': 'round' })),
    ring(33, '#4b5662', 5),
  ],
};
