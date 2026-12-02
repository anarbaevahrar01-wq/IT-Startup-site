/**
 * Иллюстрации блюд ресторана Qazagym (SVG 800×600) в стиле его меню:
 * тёплый фон, орнамент «қошқар мүйіз», плоская иллюстрация блюда.
 *
 * Картинки не лежат файлами в репозитории — сервер рисует их сам по адресу
 * /img/menu/qazagym/<вид>.svg (см. app.js) и кеширует в памяти.
 * Настоящее фото можно загрузить в админке — оно заменит иллюстрацию.
 */

/* ---------- утилиты ---------- */
function rng(seed) {
  let s = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const f = (n) => Math.round(n * 10) / 10;
const ell = (cx, cy, rx, ry, fill, extra = '') => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${extra}/>`;
const circ = (cx, cy, r, fill, extra = '') => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${fill}" ${extra}/>`;
const g = (content, t = '') => `<g ${t ? `transform="${t}"` : ''}>${content}</g>`;

/** Точки внутри эллипса (для раскладки ингредиентов) */
function scatter(r, n, cx, cy, rx, ry) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    pts.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, r()]);
  }
  return pts.sort((a, b) => a[1] - b[1]);
}

/* ---------- орнамент «қошқар мүйіз» ---------- */
const HORN = 'M0 0 C-4 -26 -34 -30 -38 -8 C-41 8 -24 14 -18 4 C-13 -4 -22 -10 -26 -4 M0 0 C4 -26 34 -30 38 -8 C41 8 24 14 18 4 C13 -4 22 -10 26 -4 M0 0 L0 18';
const horn = (x, y, s, rot, color) =>
  `<path d="${HORN}" transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" fill="none" stroke="${color}" stroke-width="${f(5 / s)}" stroke-linecap="round"/>`;

function background(theme) {
  const { bg, bg2, orn } = theme;
  let s = `<defs><radialGradient id="bg" cx="50%" cy="55%" r="70%"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="${bg2}"/></radialGradient></defs>`;
  s += `<rect width="800" height="600" fill="url(#bg)"/>`;
  // угловые орнаменты
  s += horn(70, 70, 1.3, 135, orn) + horn(730, 70, 1.3, 225, orn) + horn(70, 530, 1.3, 45, orn) + horn(730, 530, 1.3, 315, orn);
  // полоса ромбов сверху и снизу
  for (let x = 160; x <= 640; x += 40) {
    s += `<path d="M${x} 34 l9 -9 l9 9 l-9 9z" fill="${orn}"/>`;
    s += `<path d="M${x} 566 l9 -9 l9 9 l-9 9z" fill="${orn}"/>`;
  }
  return s;
}

/* ---------- посуда ---------- */
const shadow = (cx, cy, rx, ry) => ell(cx, cy + 8, rx, ry, '#000', 'opacity=".16"');
function plate(cx, cy, rx, ry, color = '#fbf7ef', rim = '#e6dccb') {
  return shadow(cx, cy, rx, ry) + ell(cx, cy, rx, ry, rim) + ell(cx, cy - 3, rx * 0.86, ry * 0.84, color) +
    ell(cx, cy - 2, rx * 0.68, ry * 0.66, '#f3ede1');
}
/** Блюдо с казахским орнаментом по краю (астау) */
function astau(cx, cy, rx, ry) {
  let s = shadow(cx, cy, rx, ry) + ell(cx, cy, rx, ry, '#8a5a34') + ell(cx, cy - 4, rx * 0.9, ry * 0.86, '#a8703f');
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    s += circ(cx + Math.cos(a) * rx * 0.95, cy - 2 + Math.sin(a) * ry * 0.93, 4, '#e8c27a');
  }
  return s + ell(cx, cy - 4, rx * 0.8, ry * 0.76, '#7a4c2a');
}
/** Кесе / пиала в 3/4 */
function bowl(cx, cy, rx, soup, { body = '#f6f1e6', band = '#2f6f8a', deep = 1 } = {}) {
  const ry = rx * 0.34, h = rx * 0.75 * deep;
  return shadow(cx, cy + h - ry * 0.3, rx * 0.75, ry * 0.7) +
    `<path d="M${cx - rx} ${cy} C${cx - rx} ${cy + h} ${cx - rx * 0.45} ${cy + h * 1.05} ${cx} ${cy + h * 1.05} C${cx + rx * 0.45} ${cy + h * 1.05} ${cx + rx} ${cy + h} ${cx + rx} ${cy}z" fill="${body}"/>` +
    `<path d="M${cx - rx * 0.96} ${cy + h * 0.28} C${cx - rx * 0.6} ${cy + h * 0.5} ${cx + rx * 0.6} ${cy + h * 0.5} ${cx + rx * 0.96} ${cy + h * 0.28}" stroke="${band}" stroke-width="${f(rx * 0.07)}" fill="none"/>` +
    ell(cx, cy, rx, ry, body) + ell(cx, cy + 2, rx * 0.92, ry * 0.85, soup);
}
function glass(cx, cy, w, h, liquid, { level = 0.75, tint = '#ffffff' } = {}) {
  const top = cy - h, lt = cy - h * level;
  return shadow(cx, cy, w * 0.6, w * 0.15) +
    `<path d="M${cx - w / 2} ${top} L${cx - w * 0.42} ${cy} L${cx + w * 0.42} ${cy} L${cx + w / 2} ${top}z" fill="${tint}" opacity=".35"/>` +
    `<path d="M${cx - w * 0.47} ${lt} L${cx - w * 0.42} ${cy} L${cx + w * 0.42} ${cy} L${cx + w * 0.47} ${lt}z" fill="${liquid}"/>` +
    ell(cx, lt, w * 0.47, w * 0.08, liquid, 'opacity=".75"') +
    `<path d="M${cx - w * 0.38} ${top + 12} L${cx - w * 0.34} ${cy - 10}" stroke="#fff" stroke-width="6" opacity=".45" stroke-linecap="round"/>` +
    ell(cx, top, w / 2, w * 0.09, 'none', `stroke="#fff" stroke-width="3" opacity=".7"`);
}
function bottle(cx, cy, w, h, color, label, { cap = '#c0392b', glassy = false } = {}) {
  const neck = w * 0.32, sh = cy - h * 0.62, top = cy - h;
  return shadow(cx, cy, w * 0.65, w * 0.16) +
    `<path d="M${cx - w / 2} ${cy - 8} Q${cx - w / 2} ${cy} ${cx - w / 2 + 8} ${cy} L${cx + w / 2 - 8} ${cy} Q${cx + w / 2} ${cy} ${cx + w / 2} ${cy - 8} L${cx + w / 2} ${sh} C${cx + w / 2} ${sh - h * 0.12} ${cx + neck / 2} ${sh - h * 0.16} ${cx + neck / 2} ${sh - h * 0.26} L${cx + neck / 2} ${top} L${cx - neck / 2} ${top} L${cx - neck / 2} ${sh - h * 0.26} C${cx - neck / 2} ${sh - h * 0.16} ${cx - w / 2} ${sh - h * 0.12} ${cx - w / 2} ${sh}z" fill="${color}" ${glassy ? 'opacity=".85"' : ''}/>` +
    `<rect x="${cx - neck / 2 - 3}" y="${top - 14}" width="${neck + 6}" height="18" rx="4" fill="${cap}"/>` +
    `<rect x="${cx - w / 2}" y="${cy - h * 0.48}" width="${w}" height="${h * 0.22}" fill="${label}"/>` +
    `<path d="M${cx - w * 0.3} ${sh} L${cx - w * 0.3} ${cy - 20}" stroke="#fff" stroke-width="7" opacity=".35" stroke-linecap="round"/>`;
}
function teacup(cx, cy, r, tea, { saucer = true, band = '#2f6f8a' } = {}) {
  let s = '';
  if (saucer) s += shadow(cx, cy + r * 0.55, r * 1.45, r * 0.32) + ell(cx, cy + r * 0.55, r * 1.45, r * 0.32, '#f6f1e6') + ell(cx, cy + r * 0.5, r * 1.05, r * 0.2, '#ebe3d3');
  return s + bowl(cx, cy - r * 0.35, r, tea, { band, deep: 0.85 });
}

/* ---------- ингредиенты ---------- */
const leaf = (x, y, rot, s = 1, c = '#4f8a3c') =>
  `<path d="M0 0 C10 -14 30 -14 40 0 C30 14 10 14 0 0z" fill="${c}" transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${s})"/>` +
  `<path d="M2 0 L36 0" stroke="#2f5e22" stroke-width="1.5" transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${s})"/>`;
const tomato = (x, y, r = 16) => circ(x, y, r, '#d8402f') + circ(x, y, r * 0.75, '#e8604b') + circ(x - r * 0.3, y - r * 0.2, r * 0.13, '#f7d36b') + circ(x + r * 0.3, y + r * 0.15, r * 0.13, '#f7d36b');
const cucumber = (x, y, r = 15) => circ(x, y, r, '#3f7a2d') + circ(x, y, r * 0.8, '#bfe08f') + circ(x, y, r * 0.35, '#e7f5c8');
const meat = (x, y, rot, w = 46, h = 22, c = '#8c4a2b') =>
  `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h / 2.4}" fill="${c}" transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"/>` +
  `<rect x="${-w / 2 + 5}" y="${-h / 2 + 3}" width="${w - 14}" height="${h / 3.5}" rx="3" fill="#b36a43" opacity=".7" transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"/>`;
const egg = (x, y, r = 18) => ell(x, y, r * 1.2, r, '#fffdf6') + circ(x + 2, y, r * 0.55, '#f2b632');
const cheese = (x, y, s = 16, c = '#f4d37a') => `<rect x="${f(x - s / 2)}" y="${f(y - s / 2)}" width="${s}" height="${s}" rx="3" fill="${c}"/>`;
const olive = (x, y, c = '#2a2420') => ell(x, y, 9, 7, c) + circ(x + 2, y - 1, 2.5, '#6b5a4a');
const sauceSwirl = (cx, cy, r, c) => `<path d="M${cx - r} ${cy} C${cx - r} ${cy - r * 0.5} ${cx + r} ${cy - r * 0.5} ${cx + r} ${cy} C${cx + r} ${cy + r * 0.4} ${cx - r * 0.4} ${cy + r * 0.4} ${cx - r * 0.3} ${cy}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`;

/* ---------- компоненты блюд ---------- */
const CX = 400, CY = 340;

function saladPlate(seed, parts) {
  const r = rng(seed);
  let s = plate(CX, CY, 250, 120);
  // подложка из листьев
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    s += leaf(CX + Math.cos(a) * 95, CY - 4 + Math.sin(a) * 42, (a * 180) / Math.PI + r() * 30, 1.4, i % 2 ? '#6aa84f' : '#4f8a3c');
  }
  for (const [x, y, k] of scatter(r, parts.length * 4, CX, CY - 6, 150, 58)) {
    const p = parts[Math.floor(k * parts.length)];
    s += p(x, y, r);
  }
  return s;
}
const P = {
  tomato: (x, y) => tomato(x, y, 15),
  cherry: (x, y) => circ(x, y, 12, '#d8402f') + circ(x - 4, y - 4, 3, '#fff', 'opacity=".5"'),
  cucumber: (x, y) => cucumber(x, y, 14),
  meat: (x, y, r) => meat(x, y, r() * 180, 40, 18),
  chicken: (x, y, r) => meat(x, y, r() * 180, 38, 18, '#e3b77f'),
  duck: (x, y, r) => meat(x, y, r() * 180, 40, 16, '#9b3f2c'),
  salmon: (x, y, r) => meat(x, y, r() * 180, 40, 16, '#f08a5d'),
  egg: (x, y) => egg(x, y, 15),
  cheese: (x, y) => cheese(x, y, 16),
  feta: (x, y) => cheese(x, y, 18, '#fbf7ea'),
  olive: (x, y) => olive(x, y),
  greens: (x, y, r) => leaf(x, y, r() * 360, 0.8, '#3f8f3a'),
  eggplant: (x, y, r) => meat(x, y, r() * 180, 42, 14, '#6b2f5a'),
  fig: (x, y) => circ(x, y, 16, '#6a2a4a') + circ(x, y, 11, '#c0485a') + circ(x, y, 4, '#f3c6a0'),
  orange: (x, y) => circ(x, y, 15, '#f39c12') + circ(x, y, 11, '#f7c46c'),
  avocado: (x, y, r) => ell(x, y, 16, 11, '#9cc65a', `transform="rotate(${f(r() * 180)} ${f(x)} ${f(y)})"`),
  grape: (x, y) => circ(x, y, 9, '#8fbf4d') + circ(x - 2, y - 3, 2, '#fff', 'opacity=".5"'),
  sausage: (x, y, r) => meat(x, y, r() * 180, 44, 14, '#b5532f'),
  cauli: (x, y) => circ(x, y, 13, '#f2e2b4') + circ(x + 6, y - 4, 9, '#f7ecc7'),
  potato: (x, y, r) => meat(x, y, r() * 180, 30, 8, '#f0c75e'),
  radish: (x, y) => circ(x, y, 12, '#f3f0ea') + circ(x, y, 12, 'none', 'stroke="#d94f6f" stroke-width="3"'),
  broccoli: (x, y) => circ(x, y, 12, '#3b7d2c') + circ(x + 8, y - 5, 9, '#4f9a3a') + circ(x - 7, y - 4, 8, '#47902f'),
  kurt: (x, y) => circ(x, y, 10, '#f7f3e8') + circ(x - 3, y - 3, 3, '#e8e0cc'),
  onion: (x, y) => circ(x, y, 13, 'none', 'stroke="#b04a7a" stroke-width="3"'),
};

function soupBowl(seed, broth, bits) {
  const r = rng(seed);
  let s = plate(CX, CY + 90, 230, 60) + bowl(CX, CY - 40, 190, broth, { deep: 0.9 });
  for (const [x, y, k] of scatter(r, 26, CX, CY - 36, 150, 48)) s += bits[Math.floor(k * bits.length)](x, y, r);
  return s;
}
const B = {
  meat: (x, y, r) => meat(x, y, r() * 180, 34, 18),
  carrot: (x, y) => circ(x, y, 8, '#e67e22') + circ(x, y, 4, '#f5a65b'),
  potato: (x, y) => cheese(x, y, 14, '#f3d48a'),
  herb: (x, y, r) => leaf(x, y, r() * 360, 0.45, '#3f8f3a'),
  noodle: (x, y, r) => `<path d="M${f(x - 20)} ${f(y)} q10 -${f(6 + r() * 6)} 20 0 t20 0" stroke="#f6e7bf" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  dumpling: (x, y) => ell(x, y, 15, 10, '#f7ecd2') + `<path d="M${f(x - 12)} ${f(y)} q12 -8 24 0" stroke="#e5d4ad" stroke-width="2" fill="none"/>`,
  chick: (x, y, r) => meat(x, y, r() * 180, 30, 16, '#e7c08b'),
  corn: (x, y) => circ(x, y, 6, '#f4c430'),
  chickpea: (x, y) => circ(x, y, 7, '#e7c88f'),
  grain: (x, y) => circ(x, y, 4, '#f4ecd6'),
  pepper: (x, y) => circ(x, y, 6, '#c0392b'),
};

function onPlatter(seed, pieces, { round = false } = {}) {
  const r = rng(seed);
  let s = round ? plate(CX, CY, 250, 120) : astau(CX, CY, 260, 118);
  for (const [x, y] of scatter(r, 3, CX, CY - 10, 140, 50)) s += leaf(x, y, r() * 360, 1.2, '#4f8a3c');
  for (const [x, y, k] of scatter(r, pieces.length * 6, CX, CY - 8, 170, 62)) s += pieces[Math.floor(k * pieces.length)](x, y, r);
  return s;
}
const M = {
  kazy: (x, y) => circ(x, y, 20, '#6e2f22') + circ(x, y, 14, '#9b4a33') + circ(x + 3, y - 2, 6, '#f4e7d0'),
  zhaya: (x, y, r) => meat(x, y, r() * 40 - 20, 50, 22, '#8c4a2b') + meat(x, y + 8, r() * 40 - 20, 50, 8, '#f4e7d0'),
  karta: (x, y, r) => `<path d="M${f(x - 22)} ${f(y)} q22 -${f(14 + r() * 6)} 44 0" stroke="#d9c49a" stroke-width="9" fill="none" stroke-linecap="round"/>`,
  fishRed: (x, y, r) => meat(x, y, r() * 50 - 25, 52, 18, '#ee7f55'),
  fishWhite: (x, y, r) => meat(x, y, r() * 50 - 25, 50, 18, '#f1e8da'),
  caviar: (x, y) => circ(x, y, 12, '#e5532f') + circ(x - 4, y - 2, 3, '#ffb08f') + circ(x + 4, y + 2, 3, '#ffb08f'),
  wing: (x, y, r) => `<path d="M0 0 C10 -20 40 -18 44 0 C40 14 12 16 0 0z" fill="#c9783a" transform="translate(${f(x - 22)} ${f(y)}) rotate(${f(r() * 60 - 30)})"/>`,
  roll: (x, y) => circ(x, y, 17, '#f0d3a2') + `<path d="M${x} ${y} m-9 0 a9 9 0 1 0 18 0 a6 6 0 1 0 -12 0" stroke="#c98a5a" stroke-width="3" fill="none"/>`,
  cucumber: (x, y) => cucumber(x, y, 14),
  tomato: (x, y) => tomato(x, y, 14),
  radish: P.radish,
  pepper: (x, y, r) => meat(x, y, r() * 180, 36, 12, '#e8a33a'),
  cheese: (x, y) => cheese(x, y, 16, '#fbf7ea'),
  olive: (x, y) => olive(x, y),
  rice: (x, y) => circ(x, y, 18, '#f7f1e3') + circ(x + 8, y - 4, 10, '#fffaf0'),
  carrot: (x, y, r) => meat(x, y, r() * 180, 26, 7, '#e67e22'),
};

function skewer(x1, y1, x2, y2, pieces) {
  let s = `<line x1="${x1 - 30}" y1="${y1 + 4}" x2="${x2 + 30}" y2="${y2 - 4}" stroke="#bfc4c9" stroke-width="5" stroke-linecap="round"/>` +
    `<rect x="${x2 + 24}" y="${y2 - 14}" width="34" height="16" rx="4" fill="#5b3a22" transform="rotate(-2 ${x2 + 24} ${y2})"/>`;
  pieces.forEach((p, i) => {
    const t = (i + 0.5) / pieces.length;
    s += p(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t);
  });
  return s;
}
const S = {
  lamb: (x, y) => `<rect x="${x - 26}" y="${y - 22}" width="52" height="44" rx="12" fill="#7a3b22"/><rect x="${x - 18}" y="${y - 16}" width="22" height="10" rx="4" fill="#a85a35"/><path d="M${x - 20} ${y + 8} l40 -4" stroke="#3f1d10" stroke-width="4" opacity=".6"/>`,
  chicken: (x, y) => `<rect x="${x - 26}" y="${y - 22}" width="52" height="44" rx="14" fill="#c9843d"/><rect x="${x - 16}" y="${y - 14}" width="20" height="9" rx="4" fill="#e7b16a"/><path d="M${x - 20} ${y + 8} l40 -4" stroke="#7a4a1c" stroke-width="4" opacity=".6"/>`,
  onion: (x, y) => ell(x, y, 10, 22, '#f2e6f2', 'stroke="#b04a7a" stroke-width="3"'),
  pepper: (x, y) => `<rect x="${x - 18}" y="${y - 22}" width="36" height="44" rx="10" fill="#d8402f"/>`,
  pepperG: (x, y) => `<rect x="${x - 18}" y="${y - 22}" width="36" height="44" rx="10" fill="#4f8a3c"/>`,
  mushroom: (x, y) => ell(x, y - 6, 24, 16, '#c8a27a') + `<rect x="${x - 8}" y="${y - 4}" width="16" height="22" rx="5" fill="#efe2cc"/>`,
  tomato: (x, y) => circ(x, y, 22, '#d8402f'),
  lyulya: (x, y) => `<rect x="${x - 50}" y="${y - 18}" width="100" height="36" rx="18" fill="#8a4426"/><path d="M${x - 36} ${y - 8} l12 0 M${x - 6} ${y - 8} l12 0 M${x + 24} ${y - 8} l12 0" stroke="#b9653c" stroke-width="5" stroke-linecap="round"/>`,
  rib: (x, y) => `<rect x="${x - 28}" y="${y - 20}" width="56" height="40" rx="10" fill="#7a3b22"/><rect x="${x - 34}" y="${y - 4}" width="68" height="8" rx="4" fill="#f4e7d0"/>`,
};
function shashlikPlate(pieces, { two = true } = {}) {
  let s = plate(CX, CY + 20, 260, 115, '#f7f1e6');
  s += leaf(CX - 160, CY + 40, 20, 1.3) + leaf(CX + 130, CY + 60, -30, 1.3);
  s += P.onion(CX - 120, CY + 70) + P.onion(CX - 95, CY + 60) + P.onion(CX + 150, CY + 20);
  s += skewer(CX - 170, CY - 10, CX + 170, CY - 40, pieces);
  if (two) s += skewer(CX - 160, CY + 50, CX + 180, CY + 20, pieces);
  return s;
}

/* ---------- тематические палитры ---------- */
const T = {
  salad: { bg: '#f3ead6', bg2: '#e4d6b8', orn: '#c9b48a' },
  soup: { bg: '#f1e2c8', bg2: '#ddc39c', orn: '#c4a173' },
  snack: { bg: '#efe0cb', bg2: '#d9bf9a', orn: '#c09a6b' },
  hot: { bg: '#ead6bb', bg2: '#cfae85', orn: '#b38a5c' },
  grill: { bg: '#4a3326', bg2: '#2a1c14', orn: '#6e4a33' },
  bread: { bg: '#f5e6c8', bg2: '#e3c896', orn: '#cfac70' },
  pizza: { bg: '#f3e3cf', bg2: '#ddbf9b', orn: '#c79f72' },
  sweet: { bg: '#f6e4dc', bg2: '#e6c4b4', orn: '#d1a38d' },
  tea: { bg: '#e2ece6', bg2: '#bfd4c9', orn: '#95b4a4' },
  coffee: { bg: '#eadfd3', bg2: '#cdb8a3', orn: '#ad9077' },
  drink: { bg: '#e3ebf2', bg2: '#bfd0df', orn: '#97afc4' },
  side: { bg: '#f3e8d2', bg2: '#dfcaa3', orn: '#c8ab78' },
};

/* ---------- блюда ---------- */
const DISHES = {
  // салаты
  'salad-meat': ['salad', () => saladPlate('m', [P.meat, P.meat, P.tomato, P.cheese, P.greens, P.cherry])],
  'salad-eggplant': ['salad', () => saladPlate('e', [P.eggplant, P.eggplant, P.cherry, P.greens, P.tomato])],
  'salad-nest': ['salad', () => saladPlate('n', [P.potato, P.potato, P.chicken, P.cucumber, P.egg])],
  'salad-hunter': ['salad', () => saladPlate('h', [P.cauli, P.sausage, P.cherry, P.cucumber])],
  'salad-chicken': ['salad', () => saladPlate('c', [P.chicken, P.chicken, P.egg, P.grape, P.cheese])],
  'salad-duck': ['salad', () => saladPlate('d', [P.duck, P.duck, P.orange, P.cherry, P.cheese, P.greens])],
  'salad-salmon': ['salad', () => saladPlate('s', [P.salmon, P.salmon, P.cucumber, P.cherry, P.feta])],
  'salad-fig': ['salad', () => saladPlate('f', [P.fig, P.fig, P.feta, P.cherry, P.greens])],
  'salad-greek': ['salad', () => saladPlate('g', [P.tomato, P.cucumber, P.feta, P.olive, P.onion, P.kurt])],
  'salad-fresh': ['salad', () => saladPlate('fr', [P.tomato, P.tomato, P.cucumber, P.cucumber, P.onion, P.radish])],
  'salad-green': ['salad', () => saladPlate('gr', [P.avocado, P.cucumber, P.broccoli, P.greens, P.cherry])],
  // сорпы
  'soup-sorpa': ['soup', () => soupBowl('sp', '#e2b867', [B.meat, B.meat, B.chickpea, B.corn, B.herb, B.carrot])],
  'soup-koje': ['soup', () => soupBowl('kj', '#efe6cf', [B.grain, B.grain, B.grain, B.meat, B.herb])],
  'soup-noodle': ['soup', () => soupBowl('nr', '#dcb06a', [B.noodle, B.noodle, B.meat, B.herb])],
  'soup-chicken': ['soup', () => soupBowl('ch', '#f0cf7d', [B.chick, B.noodle, B.carrot, B.herb, B.potato])],
  'soup-red': ['soup', () => soupBowl('rd', '#c9572f', [B.meat, B.potato, B.carrot, B.pepper, B.herb])],
  'soup-dumpling': ['soup', () => soupBowl('dm', '#e7bd6c', [B.dumpling, B.dumpling, B.dumpling, B.herb, B.carrot])],
  // тіске басар
  'platter-meat': ['snack', () => onPlatter('pm', [M.kazy, M.kazy, M.zhaya, M.karta, M.carrot])],
  'platter-fish': ['snack', () => onPlatter('pf', [M.fishRed, M.fishWhite, M.fishRed, M.caviar], { round: true })],
  'platter-chicken': ['snack', () => onPlatter('pc', [M.wing, M.wing, M.roll], { round: true })],
  'platter-veg': ['snack', () => onPlatter('pv', [M.cucumber, M.tomato, M.radish, M.pepper, M.cheese, M.olive], { round: true })],
  'bone-marrow': ['snack', () => plate(CX, CY, 250, 115) + [-90, 0, 90].map((dx) =>
    g(`<rect x="-70" y="-26" width="140" height="52" rx="26" fill="#efe3cc"/>${ell(0, 0, 50, 14, '#c99a5e')}${ell(0, -2, 40, 9, '#e7c38a')}`, `translate(${CX + dx} ${CY + dx * 0.15}) rotate(${-20 + dx / 9})`)).join('') + leaf(CX + 160, CY + 10, 40, 1.2)],
  samsa: ['snack', () => { let s = astau(CX, CY, 250, 112); [[-110, 0], [0, -20], [110, 0], [-55, 40], [55, 40]].forEach(([dx, dy]) => { s += `<path d="M${CX + dx - 55} ${CY + dy + 26} L${CX + dx} ${CY + dy - 40} L${CX + dx + 55} ${CY + dy + 26}z" fill="#d99a4a" stroke="#b9772f" stroke-width="4" stroke-linejoin="round"/>` + [-12, 0, 12].map((o) => circ(CX + dx + o, CY + dy + 6, 2.5, '#2d2016')).join(''); }); return s; }],
  chebureki: ['snack', () => { let s = plate(CX, CY, 250, 115); [[-110, 10], [0, -14], [110, 10], [-50, 44], [60, 44]].forEach(([dx, dy]) => { s += `<path d="M${CX + dx - 62} ${CY + dy + 14} A62 46 0 0 1 ${CX + dx + 62} ${CY + dy + 14}z" fill="#e0a95a" stroke="#c48a3a" stroke-width="4"/>` + `<path d="M${CX + dx - 54} ${CY + dy + 14} L${CX + dx + 54} ${CY + dy + 14}" stroke="#b3772c" stroke-width="5" stroke-dasharray="6 6"/>`; }); return s; }],
  pumpkin: ['snack', () => plate(CX, CY, 250, 115) + [-90, 0, 90].map((dx) => `<path d="M${CX + dx - 44} ${CY + 20} C${CX + dx - 40} ${CY - 50} ${CX + dx + 40} ${CY - 50} ${CX + dx + 44} ${CY + 20}z" fill="#e8892c" stroke="#c46a1a" stroke-width="5"/>` + ell(CX + dx, CY - 6, 18, 10, '#fbf7ea')).join('') + leaf(CX - 170, CY + 20, 10, 1.1)],
  rolls: ['snack', () => { let s = plate(CX, CY, 250, 115); [-120, -40, 40, 120].forEach((dx, i) => { s += g(`<rect x="-58" y="-24" width="116" height="48" rx="22" fill="#e7b76a"/><path d="M-40 -14 l10 28 M-10 -14 l10 28 M20 -14 l10 28" stroke="#c99245" stroke-width="4"/>`, `translate(${CX + dx * 0.9} ${CY + (i % 2 ? 18 : -18)}) rotate(${i % 2 ? 20 : -20})`); }); return s + circ(CX + 170, CY + 40, 26, '#b8432a') + circ(CX + 170, CY + 40, 20, '#d5582f'); }],
  bruschetta: ['snack', () => { let s = plate(CX, CY, 250, 115); [-120, 0, 120].forEach((dx) => { s += `<rect x="${CX + dx - 55}" y="${CY - 30}" width="110" height="62" rx="12" fill="#d9a25a"/>` + `<rect x="${CX + dx - 48}" y="${CY - 36}" width="96" height="30" rx="10" fill="#8c4a2b"/>` + tomato(CX + dx - 22, CY - 28, 11) + tomato(CX + dx + 20, CY - 26, 11) + leaf(CX + dx - 6, CY - 34, -20, 0.5); }); return s; }],
  ribs: ['hot', () => { let s = astau(CX, CY, 260, 118); for (let i = 0; i < 5; i++) s += g(`<rect x="-40" y="-26" width="80" height="52" rx="14" fill="#6e321d"/><rect x="-30" y="-18" width="40" height="12" rx="5" fill="#9b4f2c"/><rect x="34" y="-6" width="38" height="12" rx="6" fill="#f2e6d0"/>`, `translate(${CX - 140 + i * 70} ${CY - 6 + (i % 2) * 22}) rotate(${-25 + i * 12})`); return s + leaf(CX - 40, CY + 60, 0, 1.2) + leaf(CX + 60, CY + 62, 160, 1.1); }],
  // ыстық
  'hot-signature': ['hot', () => onPlatter('sig', [M.rice, M.kazy, M.zhaya, M.rice, (x, y, r) => meat(x, y, r() * 180, 52, 18, '#6b2a1a')])],
  'hot-stew': ['hot', () => soupBowl('st', '#a8532c', [B.meat, B.meat, B.potato, B.carrot, B.herb, B.pepper])],
  'hot-kuyrdak': ['hot', () => { const r = rng('kq'); let s = `<ellipse cx="${CX}" cy="${CY + 18}" rx="250" ry="105" fill="#000" opacity=".18"/>` + ell(CX, CY, 245, 100, '#2b2b2b') + ell(CX, CY - 4, 220, 86, '#3a3a3a') + `<rect x="${CX + 230}" y="${CY - 22}" width="120" height="26" rx="10" fill="#2b2b2b"/>`; for (const [x, y, k] of scatter(r, 40, CX, CY - 4, 190, 70)) s += k < 0.45 ? meat(x, y, r() * 180, 34, 20, '#7a3b22') : k < 0.8 ? cheese(x, y, 16, '#e9b85a') : leaf(x, y, r() * 360, 0.4, '#3f8f3a'); return s; }],
  beshbarmak: ['hot', () => { const r = rng('bb'); let s = astau(CX, CY, 265, 120); for (let i = 0; i < 9; i++) s += `<rect x="${f(CX - 170 + (i % 3) * 120 + r() * 20)}" y="${f(CY - 60 + Math.floor(i / 3) * 34)}" width="96" height="40" rx="6" fill="#f4e9cf" stroke="#e2d2ad" stroke-width="2" transform="rotate(${f(r() * 16 - 8)} ${CX} ${CY})"/>`; for (const [x, y, k] of scatter(r, 16, CX, CY - 14, 150, 50)) s += k < 0.5 ? M.kazy(x, y) : k < 0.8 ? meat(x, y, r() * 90, 44, 22) : P.onion(x, y); return s; }],
  'fish-fried': ['hot', () => plate(CX, CY, 260, 118) + `<path d="M${CX - 170} ${CY} C${CX - 110} ${CY - 70} ${CX + 70} ${CY - 70} ${CX + 120} ${CY} C${CX + 70} ${CY + 60} ${CX - 110} ${CY + 60} ${CX - 170} ${CY}z" fill="#c9782f"/><path d="M${CX + 112} ${CY} L${CX + 190} ${CY - 50} L${CX + 180} ${CY} L${CX + 190} ${CY + 50}z" fill="#b2662a"/>` + circ(CX - 130, CY - 10, 8, '#fff') + circ(CX - 130, CY - 10, 4, '#222') + [-60, -10, 40].map((dx) => `<path d="M${CX + dx} ${CY - 40} q14 40 0 80" stroke="#9b5420" stroke-width="5" fill="none"/>`).join('') + circ(CX - 150, CY + 70, 20, '#f4d03f') + circ(CX - 150, CY + 70, 14, '#f9e79f')],
  manti: ['hot', () => { let s = plate(CX, CY, 250, 115); [[-120, 0], [-40, -30], [40, -30], [120, 0], [-80, 40], [0, 20], [80, 40]].forEach(([dx, dy]) => { s += ell(CX + dx, CY + dy, 44, 30, '#f6ecd6', 'stroke="#e1cfa8" stroke-width="3"') + `<path d="M${CX + dx - 26} ${CY + dy - 6} q26 -26 52 0 M${CX + dx - 16} ${CY + dy - 18} l32 20 M${CX + dx + 16} ${CY + dy - 18} l-32 20" stroke="#d9c393" stroke-width="3" fill="none"/>`; }); return s + circ(CX + 175, CY + 55, 22, '#fbf7ea') + circ(CX + 175, CY + 55, 22, 'none', 'stroke="#d0c3a8" stroke-width="3"'); }],
  pot: ['hot', () => shadow(CX, CY + 120, 150, 30) + `<path d="M${CX - 150} ${CY - 60} C${CX - 190} ${CY + 40} ${CX - 130} ${CY + 130} ${CX} ${CY + 130} C${CX + 130} ${CY + 130} ${CX + 190} ${CY + 40} ${CX + 150} ${CY - 60}z" fill="#a4542a"/><path d="M${CX - 160} ${CY + 10} C${CX - 60} ${CY + 40} ${CX + 60} ${CY + 40} ${CX + 160} ${CY + 10}" stroke="#7d3c1c" stroke-width="10" fill="none"/>` + ell(CX, CY - 60, 158, 44, '#b7642f') + `<path d="M${CX - 150} ${CY - 70} C${CX - 150} ${CY - 150} ${CX + 150} ${CY - 150} ${CX + 150} ${CY - 70} C${CX + 80} ${CY - 50} ${CX - 80} ${CY - 50} ${CX - 150} ${CY - 70}z" fill="#e3b268"/>` + ell(CX - 30, CY - 120, 40, 12, '#f0c983', 'opacity=".8"') + [-60, 0, 60].map((d) => circ(CX + d, CY - 98, 3, '#7a5a2a')).join('')],
  steak: ['hot', () => plate(CX, CY, 250, 115, '#3a3a3a', '#262626') + `<path d="M${CX - 130} ${CY - 10} C${CX - 140} ${CY - 70} ${CX + 60} ${CY - 80} ${CX + 120} ${CY - 30} C${CX + 160} ${CY + 10} ${CX + 60} ${CY + 60} ${CX - 40} ${CY + 50} C${CX - 100} ${CY + 46} ${CX - 126} ${CY + 30} ${CX - 130} ${CY - 10}z" fill="#6b2a1a"/>` + [-80, -30, 20, 70].map((d) => `<path d="M${CX + d - 30} ${CY - 50} l60 60" stroke="#3c140b" stroke-width="7" stroke-linecap="round"/>`).join('') + leaf(CX + 140, CY + 50, -20, 1) + circ(CX - 150, CY + 50, 14, '#d8402f') + circ(CX - 120, CY + 62, 12, '#d8402f')],
  sausage: ['hot', () => plate(CX, CY, 250, 115) + `<path d="M${CX - 150} ${CY + 10} C${CX - 150} ${CY - 90} ${CX + 150} ${CY - 90} ${CX + 150} ${CY + 10} C${CX + 150} ${CY + 50} ${CX + 100} ${CY + 40} ${CX + 100} ${CY + 10} C${CX + 100} ${CY - 40} ${CX - 100} ${CY - 40} ${CX - 100} ${CY + 10} C${CX - 100} ${CY + 40} ${CX - 150} ${CY + 50} ${CX - 150} ${CY + 10}z" fill="#9b3f22"/>` + [-90, -30, 30, 90].map((d) => `<path d="M${CX + d} ${CY - 60} l10 26" stroke="#6b2412" stroke-width="5" stroke-linecap="round"/>`).join('') + [-40, 0, 40].map((d) => P.potato(CX + d, CY + 30, () => 0.3)).join('') + leaf(CX - 20, CY - 4, 10, 1)],
  dolma: ['hot', () => { let s = astau(CX, CY, 255, 115); [[-120, -10], [-50, -30], [20, -30], [90, -10], [-90, 35], [-10, 25], [70, 35]].forEach(([dx, dy], i) => { s += i % 3 === 0 ? `<rect x="${CX + dx - 30}" y="${CY + dy - 20}" width="60" height="40" rx="18" fill="#5c7a2e"/><path d="M${CX + dx - 20} ${CY + dy} l40 0" stroke="#7d9b46" stroke-width="3"/>` : i % 3 === 1 ? ell(CX + dx, CY + dy, 34, 24, '#c0392b') + ell(CX + dx, CY + dy - 20, 8, 6, '#4f8a3c') : ell(CX + dx, CY + dy, 32, 24, '#efe4f0', 'stroke="#b04a7a" stroke-width="3"'); }); return s; }],
  'whole-lamb': ['hot', () => astau(CX, CY, 290, 125) + `<path d="M${CX - 200} ${CY} C${CX - 200} ${CY - 90} ${CX + 160} ${CY - 100} ${CX + 200} ${CY - 20} C${CX + 220} ${CY + 30} ${CX + 120} ${CY + 60} ${CX} ${CY + 60} C${CX - 120} ${CY + 60} ${CX - 200} ${CY + 40} ${CX - 200} ${CY}z" fill="#8a3f1f"/>` + [-120, -60, 0, 60, 120].map((d) => `<path d="M${CX + d} ${CY - 60} q10 50 0 100" stroke="#5e2812" stroke-width="7" fill="none"/>`).join('') + ell(CX - 40, CY - 40, 80, 16, '#b25a2c', 'opacity=".7"') + leaf(CX - 230, CY + 50, 20, 1.3) + leaf(CX + 200, CY + 60, -20, 1.3) + circ(CX + 230, CY + 10, 18, '#d8402f')],
  plov: ['hot', () => { const r = rng('pl'); let s = astau(CX, CY, 260, 118) + ell(CX, CY - 20, 200, 80, '#f0c46a'); for (const [x, y] of scatter(r, 120, CX, CY - 22, 185, 70)) s += ell(x, y, 5, 2.5, '#fff3d6'); for (const [x, y] of scatter(r, 40, CX, CY - 22, 180, 66)) s += meat(x, y, r() * 180, 20, 5, '#e8772a'); for (const [x, y] of scatter(r, 8, CX, CY - 40, 90, 30)) s += meat(x, y, r() * 180, 38, 22, '#7a3b22'); return s + circ(CX + 60, CY - 50, 22, '#f1e4c8') + circ(CX - 60, CY - 46, 20, '#f1e4c8'); }],
  'grill-platter': ['grill', () => astau(CX, CY, 280, 125) + skewer(CX - 200, CY - 30, CX + 150, CY - 60, [S.lamb, S.onion, S.lamb, S.pepper, S.lamb]) + skewer(CX - 190, CY + 30, CX + 170, CY + 10, [S.chicken, S.tomato, S.chicken, S.pepperG, S.chicken]) + g(S.lyulya(0, 0), `translate(${CX - 20} ${CY + 70})`) + leaf(CX + 180, CY + 70, -30, 1.2)],
  // кәуап
  shashlik: ['grill', () => shashlikPlate([S.lamb, S.onion, S.lamb, S.lamb, S.onion, S.lamb])],
  'shashlik-ribs': ['grill', () => shashlikPlate([S.rib, S.rib, S.rib, S.rib])],
  'shashlik-chicken': ['grill', () => shashlikPlate([S.chicken, S.pepper, S.chicken, S.chicken, S.pepperG, S.chicken])],
  'shashlik-veg': ['grill', () => shashlikPlate([S.tomato, S.pepperG, S.mushroom, S.pepper, S.onion, S.mushroom])],
  lyulya: ['grill', () => plate(CX, CY + 20, 260, 115, '#f7f1e6') + skewer(CX - 160, CY - 20, CX + 160, CY - 40, [S.lyulya]) + skewer(CX - 150, CY + 40, CX + 170, CY + 20, [S.lyulya]) + `<path d="M${CX - 220} ${CY + 60} q60 30 120 0" stroke="#4f8a3c" stroke-width="10" fill="none"/>` + P.onion(CX + 150, CY + 70) + P.onion(CX + 120, CY + 80)],
  // нан
  flatbread: ['bread', () => shadow(CX, CY, 230, 100) + ell(CX, CY, 230, 100, '#c9893f') + ell(CX, CY - 4, 160, 66, '#e9c27b') + ell(CX, CY - 4, 160, 66, 'none', 'stroke="#b7732e" stroke-width="10"') + (() => { let s = ''; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) s += circ(CX - 90 + i * 36, CY - 30 + j * 26, 4, '#9b5d22'); return s; })() + [-70, -20, 30, 80].map((d) => circ(CX + d, CY - 20, 3, '#2d2016')).join('')],
  baursak: ['bread', () => { const r = rng('bs'); let s = astau(CX, CY, 250, 112); for (const [x, y] of scatter(r, 24, CX, CY - 10, 175, 60)) s += g(`<rect x="-24" y="-20" width="48" height="40" rx="16" fill="#d48b38"/><rect x="-16" y="-16" width="26" height="12" rx="6" fill="#f0b766"/>`, `translate(${f(x)} ${f(y)}) rotate(${f(r() * 40 - 20)})`); return s; }],
  'bread-basket': ['bread', () => { let s = shadow(CX, CY + 90, 230, 50) + `<path d="M${CX - 240} ${CY - 10} L${CX - 200} ${CY + 110} L${CX + 200} ${CY + 110} L${CX + 240} ${CY - 10}z" fill="#9b6a3a"/>`; for (let i = 0; i < 5; i++) s += `<path d="M${CX - 225 + i * 4} ${CY + 14 + i * 22} L${CX + 225 - i * 4} ${CY + 14 + i * 22}" stroke="#7a4f27" stroke-width="6"/>`; s += ell(CX - 90, CY - 30, 110, 44, '#c9893f') + ell(CX - 90, CY - 34, 76, 28, '#e9c27b') + ell(CX + 100, CY - 40, 110, 46, '#5a3a24') + ell(CX + 100, CY - 44, 80, 30, '#6e4a30'); for (let i = 0; i < 4; i++) s += g(`<rect x="-22" y="-18" width="44" height="36" rx="14" fill="#d48b38"/>`, `translate(${CX - 40 + i * 40} ${CY - 6}) rotate(${i * 15})`); return s + ell(CX, CY - 10, 250, 26, '#7a4f27'); }],
  // пицца
  pizza: ['pizza', () => { const r = rng('pz'); let s = shadow(CX, CY, 240, 106) + ell(CX, CY, 240, 106, '#d49a4c') + ell(CX, CY - 4, 214, 92, '#f3d27a'); for (const [x, y] of scatter(r, 16, CX, CY - 4, 180, 74)) s += meat(x, y, r() * 180, 30, 16, '#e3b77f'); for (const [x, y] of scatter(r, 10, CX, CY, 180, 74)) s += leaf(x, y, r() * 360, 0.4, '#3f8f3a'); return s + [0, 60, 120].map((a) => `<line x1="${CX}" y1="${CY - 4}" x2="${f(CX + Math.cos((a * Math.PI) / 180) * 214)}" y2="${f(CY - 4 + Math.sin((a * Math.PI) / 180) * 92)}" stroke="#c98a3e" stroke-width="3"/>`).join(''); }],
  'pizza-margherita': ['pizza', () => { const r = rng('pm'); let s = shadow(CX, CY, 240, 106) + ell(CX, CY, 240, 106, '#d49a4c') + ell(CX, CY - 4, 214, 92, '#d8462f'); for (const [x, y] of scatter(r, 9, CX, CY - 4, 160, 64)) s += ell(x, y, 30, 16, '#fbf6e6'); for (const [x, y] of scatter(r, 7, CX, CY - 4, 170, 70)) s += leaf(x, y, r() * 360, 0.6, '#2f7d32'); return s; }],
  'pizza-pepperoni': ['pizza', () => { const r = rng('pp'); let s = shadow(CX, CY, 240, 106) + ell(CX, CY, 240, 106, '#d49a4c') + ell(CX, CY - 4, 214, 92, '#f2c869'); for (const [x, y] of scatter(r, 18, CX, CY - 4, 180, 74)) s += ell(x, y, 22, 13, '#b8341f') + ell(x - 4, y - 3, 6, 3, '#d9583c'); return s; }],
  // тәттілер
  sweets: ['sweet', () => { let s = astau(CX, CY, 250, 112); const items = [['#e9b44c', 'r'], ['#f6e6c6', 's'], ['#8b5a2b', 'r'], ['#d9a066', 's'], ['#f2d4a0', 'r'], ['#c2793a', 's'], ['#fbf3e0', 'r'], ['#e3a857', 's']]; items.forEach(([c, t], i) => { const x = CX - 150 + (i % 4) * 100, y = CY - 34 + Math.floor(i / 4) * 52; s += t === 'r' ? circ(x, y, 24, c) + circ(x - 6, y - 6, 6, '#fff', 'opacity=".35"') : `<rect x="${x - 26}" y="${y - 20}" width="52" height="40" rx="8" fill="${c}"/><path d="M${x - 20} ${y - 6} l40 0 M${x - 20} ${y + 6} l40 0" stroke="#fff" stroke-width="3" opacity=".5"/>`; }); return s; }],
  fruit: ['sweet', () => { const r = rng('fr'); let s = astau(CX, CY, 260, 118); for (const [x, y, k] of scatter(r, 22, CX, CY - 10, 175, 62)) s += k < 0.25 ? circ(x, y, 22, '#d63031') + `<path d="M${x} ${y - 22} l4 -10" stroke="#5a3a1a" stroke-width="3"/>` : k < 0.45 ? circ(x, y, 22, '#f39c12') + circ(x, y, 16, '#f7c46c') : k < 0.65 ? [0, 1, 2, 3].map((i) => circ(x + (i % 2) * 12 - 6, y + Math.floor(i / 2) * 11 - 5, 8, '#7a3b8f')).join('') : k < 0.8 ? ell(x, y, 26, 14, '#f1c40f', `transform="rotate(${f(r() * 60)} ${f(x)} ${f(y)})"`) : circ(x, y, 14, '#c0392b') + circ(x - 4, y - 4, 3, '#fff', 'opacity=".5"'); return s; }],
  melon: ['sweet', () => plate(CX, CY, 260, 118) + [-130, -45, 45, 130].map((dx, i) => i % 2 ? `<path d="M${CX + dx - 50} ${CY + 30} A50 50 0 0 1 ${CX + dx + 50} ${CY + 30}z" fill="#f4d36b"/><path d="M${CX + dx - 50} ${CY + 30} L${CX + dx + 50} ${CY + 30}" stroke="#c9b25a" stroke-width="8"/>` : `<path d="M${CX + dx - 54} ${CY + 30} L${CX + dx} ${CY - 60} L${CX + dx + 54} ${CY + 30}z" fill="#e74c3c"/><path d="M${CX + dx - 54} ${CY + 30} L${CX + dx + 54} ${CY + 30}" stroke="#2e7d32" stroke-width="10"/>${[-14, 0, 14].map((o) => circ(CX + dx + o, CY - 4 + Math.abs(o), 3, '#2d2016')).join('')}`).join('')],
  dessert: ['sweet', () => plate(CX, CY + 40, 230, 90) + shadow(CX, CY + 40, 120, 30) + `<path d="M${CX - 120} ${CY + 40} L${CX - 100} ${CY - 70} L${CX + 100} ${CY - 70} L${CX + 120} ${CY + 40}z" fill="#f6ecd3"/><path d="M${CX - 112} ${CY} L${CX + 112} ${CY}" stroke="#e7b75a" stroke-width="14"/><path d="M${CX - 104} ${CY - 40} L${CX + 104} ${CY - 40}" stroke="#d99a3c" stroke-width="10"/>` + ell(CX, CY - 70, 100, 22, '#fbf5e6') + circ(CX - 30, CY - 76, 9, '#c0392b') + circ(CX + 20, CY - 74, 9, '#8e44ad') + leaf(CX, CY - 84, -20, 0.6)],
  waffles: ['sweet', () => { let s = plate(CX, CY, 250, 115); [[-70, -10, -8], [60, 10, 10]].forEach(([dx, dy, rot]) => { let w = `<rect x="-90" y="-60" width="180" height="120" rx="12" fill="#e0a050"/>`; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) w += `<rect x="${-80 + i * 42}" y="${-50 + j * 36}" width="32" height="26" rx="4" fill="#c4832f"/>`; s += g(w, `translate(${CX + dx} ${CY + dy - 20}) scale(1 .55) rotate(${rot})`); }); return s + circ(CX + 120, CY - 40, 30, '#fdf6e3') + circ(CX + 150, CY - 30, 16, '#d63031') + circ(CX - 150, CY + 40, 10, '#2e86de') + circ(CX - 130, CY + 50, 10, '#2e86de'); }],
  icecream: ['sweet', () => bowl(CX, CY - 10, 170, '#efe3cc', { band: '#c0392b', deep: 0.8 }) + circ(CX - 60, CY - 50, 56, '#fdf6e3') + circ(CX + 50, CY - 50, 56, '#a3c77a') + circ(CX, CY - 110, 56, '#7b4a2a') + leaf(CX + 20, CY - 160, -40, 0.8)],
  // гарнир
  'potato-wedges': ['side', () => { const r = rng('pw'); let s = plate(CX, CY, 240, 110); for (const [x, y] of scatter(r, 16, CX, CY - 6, 160, 56)) s += `<path d="M0 0 C10 -26 50 -26 60 0z" fill="#e7a84b" stroke="#b9772f" stroke-width="3" transform="translate(${f(x - 30)} ${f(y)}) rotate(${f(r() * 80 - 40)} 30 0)"/>`; return s + leaf(CX + 140, CY + 40, 0, 1); }],
  fries: ['side', () => { const r = rng('ff'); let s = plate(CX, CY + 40, 230, 90); for (let i = 0; i < 18; i++) s += `<rect x="${f(CX - 80 + r() * 160)}" y="${f(CY - 140 + r() * 40)}" width="18" height="140" rx="4" fill="#f4c64a" stroke="#d9a62a" stroke-width="2" transform="rotate(${f(r() * 24 - 12)} ${CX} ${CY})"/>`; return s + `<path d="M${CX - 110} ${CY - 40} L${CX - 80} ${CY + 70} L${CX + 80} ${CY + 70} L${CX + 110} ${CY - 40}z" fill="#c0392b"/><path d="M${CX - 100} ${CY - 10} L${CX + 100} ${CY - 10}" stroke="#f6f0e2" stroke-width="10"/>`; }],
  nuggets: ['side', () => { const r = rng('ng'); let s = plate(CX, CY, 240, 110); for (const [x, y] of scatter(r, 12, CX, CY - 6, 150, 52)) s += ell(x, y, 30, 22, '#d99a44', `transform="rotate(${f(r() * 90)} ${f(x)} ${f(y)})"`) + circ(x - 6, y - 4, 4, '#b9772f'); return s + bowl(CX + 160, CY + 10, 40, '#d8402f', { band: '#2f6f8a' }); }],
  mash: ['side', () => plate(CX, CY, 230, 105) + `<path d="M${CX - 130} ${CY + 10} C${CX - 120} ${CY - 70} ${CX + 120} ${CY - 70} ${CX + 130} ${CY + 10} C${CX + 60} ${CY + 40} ${CX - 60} ${CY + 40} ${CX - 130} ${CY + 10}z" fill="#f7e7b4"/>` + sauceSwirl(CX, CY - 24, 60, '#efd88e') + ell(CX + 10, CY - 34, 22, 8, '#f4c430') + leaf(CX - 20, CY - 50, -30, 0.6)],
  rice: ['side', () => { const r = rng('rc'); let s = plate(CX, CY, 230, 105) + `<path d="M${CX - 130} ${CY + 10} C${CX - 120} ${CY - 80} ${CX + 120} ${CY - 80} ${CX + 130} ${CY + 10} C${CX + 60} ${CY + 40} ${CX - 60} ${CY + 40} ${CX - 130} ${CY + 10}z" fill="#fbf7ea"/>`; for (const [x, y] of scatter(r, 70, CX, CY - 20, 110, 40)) s += ell(x, y, 5, 2.4, '#e9e1cc', `transform="rotate(${f(r() * 180)} ${f(x)} ${f(y)})"`); return s + leaf(CX + 30, CY - 60, 20, 0.6); }],
  // шай
  'tea-black': ['tea', () => teacup(CX, CY + 10, 150, '#8a3b12') + ell(CX + 30, CY - 66, 24, 8, '#fff', 'opacity=".25"')],
  'tea-milk': ['tea', () => teacup(CX, CY + 10, 150, '#c58b5a') + ell(CX + 30, CY - 66, 24, 8, '#fff', 'opacity=".3"')],
  'tea-green': ['tea', () => teacup(CX, CY + 10, 150, '#b7a446', { band: '#2e7d32' }) + leaf(CX - 230, CY + 80, -20, 1.1, '#5a9a3c') + leaf(CX + 200, CY + 90, 200, 1, '#5a9a3c')],
  'tea-berry': ['tea', () => teacup(CX, CY + 10, 150, '#8e1f3a', { band: '#8e1f3a' }) + circ(CX - 40, CY - 50, 12, '#c0392b') + circ(CX + 10, CY - 42, 10, '#6c3483') + circ(CX + 50, CY - 54, 11, '#c0392b') + leaf(CX + 200, CY + 90, 200, 1, '#5a9a3c')],
  samovar: ['tea', () => { const c = '#c9a24a', d = '#9c7a2c'; return shadow(CX, CY + 160, 150, 26) + `<rect x="${CX - 70}" y="${CY + 120}" width="140" height="40" rx="10" fill="${d}"/>` + `<path d="M${CX - 120} ${CY + 120} C${CX - 170} ${CY + 20} ${CX - 150} ${CY - 100} ${CX - 90} ${CY - 120} L${CX + 90} ${CY - 120} C${CX + 150} ${CY - 100} ${CX + 170} ${CY + 20} ${CX + 120} ${CY + 120}z" fill="${c}"/>` + `<path d="M${CX - 140} ${CY - 10} L${CX + 140} ${CY - 10}" stroke="${d}" stroke-width="10"/><path d="M${CX - 130} ${CY + 60} L${CX + 130} ${CY + 60}" stroke="${d}" stroke-width="8"/>` + `<path d="M${CX - 150} ${CY - 70} q-50 0 -50 50" stroke="${d}" stroke-width="12" fill="none"/><path d="M${CX + 150} ${CY - 70} q50 0 50 50" stroke="${d}" stroke-width="12" fill="none"/>` + `<rect x="${CX - 50}" y="${CY - 170}" width="100" height="54" rx="10" fill="${d}"/>` + teacup(CX, CY - 220, 52, '#8a3b12', { saucer: false }) + `<rect x="${CX - 16}" y="${CY + 70}" width="80" height="16" rx="6" fill="${d}"/>` + teacup(CX + 250, CY + 110, 60, '#c58b5a') + teacup(CX - 250, CY + 110, 60, '#c58b5a') + [-60, -20, 20, 60].map((d2) => circ(CX + d2, CY + 25, 7, '#e8c86a')).join(''); }],
  // кофе
  'coffee-black': ['coffee', () => teacup(CX, CY + 20, 120, '#3b2014', { band: '#5d4037' }) + ell(CX - 10, CY - 52, 50, 14, '#6d4027', 'opacity=".7"') + `<path d="M${CX + 118} ${CY - 20} c50 0 50 70 0 70" stroke="#f6f1e6" stroke-width="18" fill="none"/>`],
  'coffee-latte': ['coffee', () => teacup(CX, CY + 20, 130, '#c69c6d', { band: '#5d4037' }) + `<path d="M${CX} ${CY - 70} c-40 -10 -40 30 0 34 c40 -4 40 -44 0 -34z" fill="#f6efe2"/><path d="M${CX} ${CY - 50} l0 30" stroke="#f6efe2" stroke-width="6"/>` + `<path d="M${CX + 128} ${CY - 10} c50 0 50 70 0 70" stroke="#f6f1e6" stroke-width="18" fill="none"/>`],
  // сусындар (без логотипов брендов)
  'soda-cola': ['drink', () => bottle(CX - 90, CY + 170, 110, 360, '#3b1f14', '#c0392b', { cap: '#c0392b', glassy: true }) + glass(CX + 110, CY + 170, 130, 200, '#3b1f14') + circ(CX + 90, CY + 40, 8, '#fff', 'opacity=".5"') + circ(CX + 125, CY + 80, 6, '#fff', 'opacity=".5"')],
  'soda-orange': ['drink', () => bottle(CX - 90, CY + 170, 110, 360, '#f39c12', '#1e3a8a', { cap: '#1e3a8a', glassy: true }) + glass(CX + 110, CY + 170, 130, 200, '#f5a623') + circ(CX + 120, CY + 60, 30, '#f39c12') + circ(CX + 120, CY + 60, 22, '#f7c46c')],
  'soda-lime': ['drink', () => bottle(CX - 90, CY + 170, 110, 360, '#9ccc65', '#2e7d32', { cap: '#2e7d32', glassy: true }) + glass(CX + 110, CY + 170, 130, 200, '#e8f5c8') + circ(CX + 120, CY + 60, 30, '#7cb342') + circ(CX + 120, CY + 60, 22, '#c5e1a5')],
  water: ['drink', () => bottle(CX - 90, CY + 170, 110, 380, '#cfe3ee', '#2f6f8a', { cap: '#2f6f8a', glassy: true }) + glass(CX + 110, CY + 170, 130, 200, '#dbeef6')],
  juice: ['drink', () => `<rect x="${CX - 190}" y="${CY - 150}" width="140" height="320" rx="14" fill="#f39c12"/><rect x="${CX - 190}" y="${CY - 50}" width="140" height="120" fill="#fff" opacity=".85"/>` + circ(CX - 120, CY + 10, 34, '#f39c12') + circ(CX - 120, CY + 10, 26, '#f7c46c') + `<path d="M${CX - 190} ${CY - 150} L${CX - 160} ${CY - 190} L${CX - 80} ${CY - 190} L${CX - 50} ${CY - 150}z" fill="#e67e22"/>` + glass(CX + 100, CY + 170, 140, 210, '#f39c12')],
  lemonade: ['drink', () => { let s = shadow(CX - 60, CY + 170, 120, 20) + `<path d="M${CX - 170} ${CY - 150} L${CX - 180} ${CY + 170} L${CX + 60} ${CY + 170} L${CX + 50} ${CY - 150}z" fill="#ffffff" opacity=".35"/>` + `<path d="M${CX - 172} ${CY - 70} L${CX - 180} ${CY + 170} L${CX + 60} ${CY + 170} L${CX + 52} ${CY - 70}z" fill="#f2c94c" opacity=".85"/>` + `<path d="M${CX + 50} ${CY - 120} c60 0 60 160 0 170" stroke="#ffffff" stroke-width="16" fill="none" opacity=".5"/>`; [[-120, -20], [-40, 30], [0, -40], [-90, 90]].forEach(([dx, dy]) => { s += circ(CX + dx, CY + dy, 24, '#f1c40f') + circ(CX + dx, CY + dy, 18, '#f9e79f'); }); [[-60, -60], [-20, 100], [-140, 50]].forEach(([dx, dy]) => { s += leaf(CX + dx, CY + dy, dx, 0.7, '#3f8f3a'); }); return s + glass(CX + 180, CY + 170, 110, 190, '#f2c94c'); }],
  kumis: ['drink', () => teacup(CX - 40, CY + 30, 140, '#fbf8f0', { band: '#8a5a34' }) + `<path d="M${CX + 140} ${CY + 130} C${CX + 120} ${CY + 40} ${CX + 130} ${CY - 60} ${CX + 180} ${CY - 120} L${CX + 220} ${CY - 120} C${CX + 270} ${CY - 60} ${CX + 280} ${CY + 40} ${CX + 260} ${CY + 130}z" fill="#8a5a34"/><path d="M${CX + 150} ${CY + 20} L${CX + 250} ${CY + 20}" stroke="#e8c27a" stroke-width="6" stroke-dasharray="10 8"/><rect x="${CX + 178}" y="${CY - 140}" width="44" height="22" rx="6" fill="#6b4226"/>`],
  // қоспалар
  'addon-lemon': ['tea', () => plate(CX, CY + 20, 200, 90) + [-70, 0, 70].map((dx) => circ(CX + dx, CY + (dx ? 0 : -16), 50, '#f1c40f') + circ(CX + dx, CY + (dx ? 0 : -16), 42, '#f9e79f') + [0, 60, 120, 180, 240, 300].map((a) => `<line x1="${CX + dx}" y1="${CY + (dx ? 0 : -16)}" x2="${f(CX + dx + Math.cos((a * Math.PI) / 180) * 40)}" y2="${f(CY + (dx ? 0 : -16) + Math.sin((a * Math.PI) / 180) * 40)}" stroke="#f1c40f" stroke-width="3"/>`).join('')).join('')],
  'addon-honey': ['tea', () => bowl(CX, CY - 20, 150, '#e6a417', { band: '#8a5a34' }) + `<path d="M${CX + 60} ${CY - 180} L${CX + 20} ${CY - 40}" stroke="#8a5a34" stroke-width="12" stroke-linecap="round"/>` + ell(CX + 20, CY - 40, 22, 14, '#d4900f') + ell(CX - 40, CY - 26, 30, 8, '#f7c948', 'opacity=".7"')],
  'addon-bowl': ['tea', () => { const r = rng('tr'); let s = bowl(CX, CY - 20, 150, '#e0b25a', { band: '#8a5a34' }); for (const [x, y] of scatter(r, 80, CX, CY - 16, 125, 40)) s += circ(x, y, 3.5, r() > 0.5 ? '#c98f2e' : '#f0cf7d'); return s; }],
  'addon-milk': ['tea', () => shadow(CX, CY + 150, 110, 22) + `<path d="M${CX - 100} ${CY + 150} C${CX - 120} ${CY + 40} ${CX - 80} ${CY - 40} ${CX - 70} ${CY - 120} L${CX + 70} ${CY - 120} C${CX + 80} ${CY - 40} ${CX + 120} ${CY + 40} ${CX + 100} ${CY + 150}z" fill="#f6f1e6"/><path d="M${CX - 70} ${CY - 120} l-40 -20 l20 30z" fill="#f6f1e6"/><path d="M${CX + 96} ${CY - 70} c70 0 70 120 0 120" stroke="#f6f1e6" stroke-width="20" fill="none"/><path d="M${CX - 106} ${CY + 40} L${CX + 106} ${CY + 40}" stroke="#2f6f8a" stroke-width="12"/>` + ell(CX, CY - 120, 70, 16, '#fffdf7')],
  'addon-jam': ['tea', () => bowl(CX, CY - 20, 150, '#9b1b30', { band: '#2f6f8a' }) + [[-50, -20], [10, -10], [60, -26], [-10, -36]].map(([dx, dy]) => circ(CX + dx, CY + dy, 13, '#c0392b') + circ(CX + dx - 4, CY + dy - 4, 3, '#fff', 'opacity=".5"')).join('')],
  'addon-syrup': ['tea', () => bottle(CX - 60, CY + 170, 100, 380, '#a0522d', '#f6efe2', { cap: '#3b2014', glassy: true }) + bottle(CX + 80, CY + 170, 100, 340, '#d4a24c', '#f6efe2', { cap: '#3b2014', glassy: true })],
};

/* ---------- обложка ресторана ---------- */
function cover() {
  let s = `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3e2c3"/><stop offset="1" stop-color="#e6caa0"/></linearGradient></defs><rect width="800" height="600" fill="url(#sky)"/>`;
  s += circ(640, 250, 50, '#f0b45a', 'opacity=".8"');
  s += `<path d="M0 360 L120 220 L210 300 L330 170 L450 290 L560 200 L680 300 L800 230 L800 600 L0 600z" fill="#b7895e" opacity=".55"/>`;
  s += `<path d="M330 170 L300 205 L345 200 L360 215z M560 200 L540 222 L575 220z" fill="#fff" opacity=".8"/>`;
  s += `<path d="M0 420 C200 380 600 400 800 380 L800 600 L0 600z" fill="#9b7448"/>`;
  // юрта
  const yurt = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-120 0 L-120 -70 L120 -70 L120 0z" fill="#f6efe2"/><path d="M-130 -70 C-90 -150 90 -150 130 -70z" fill="#efe4cf"/><path d="M-120 -40 L120 -40" stroke="#b04a2f" stroke-width="8"/><path d="M-110 -40 l20 -14 l20 14 l20 -14 l20 14 l20 -14 l20 14 l20 -14 l20 14 l20 -14 l20 14 l20 -14 l10 7" stroke="#b04a2f" stroke-width="3" fill="none"/><rect x="-24" y="-56" width="48" height="56" fill="#8a3b22"/><rect x="-18" y="-50" width="36" height="50" fill="#b85c32"/><path d="M-30 -132 C-10 -142 10 -142 30 -132" stroke="#8a5a34" stroke-width="6" fill="none"/></g>`;
  s += yurt(260, 470, 1.3) + yurt(560, 440, 0.8);
  s += `<rect x="0" y="0" width="800" height="600" fill="none" stroke="#8a5a34" stroke-width="16"/>`;
  s += horn(70, 70, 1.2, 135, '#8a5a34') + horn(730, 70, 1.2, 225, '#8a5a34');
  s += `<rect x="240" y="96" width="320" height="86" rx="16" fill="#2a1c14" opacity=".82"/>`;
  s += `<text x="400" y="156" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="52" font-weight="700" fill="#f3e2c3" letter-spacing="4">QAZAGYM</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">${s}</svg>`;
}

/* ---------- публичный API ---------- */
const cache = new Map();

/** SVG иллюстрации по имени вида ('beshbarmak', 'cover' …) или null, если такого нет. */
export function qazagymArt(name) {
  if (cache.has(name)) return cache.get(name);
  let svg = null;
  if (name === 'cover') {
    svg = cover();
  } else if (Object.hasOwn(DISHES, name)) {
    const [theme, draw] = DISHES[name];
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">${background(T[theme])}<g transform="translate(400 330) scale(1.18) translate(-400 -330)">${draw()}</g></svg>`;
  }
  if (svg) cache.set(name, svg);
  return svg;
}

export const QAZAGYM_ART_KINDS = Object.keys(DISHES);
