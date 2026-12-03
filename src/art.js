// Icons and illustrations for Home (DECISIONS §24). Hand-built SVG in the portraits' style: flat colour, one shade,
// light from the top left. Original to this project (MIT). Every function returns an SVG string.

const svg = (vb, body, cls = '') => `<svg viewBox="${vb}" aria-hidden="true" focusable="false"${cls ? ` class="${cls}"` : ''}>${body}</svg>`;

// NeutroChess's own knight (the first release's 2D outline), on a foot.
const KNIGHT = 'M34 80C33 71 38 64 45 58C40 58 34 60.5 28 61.5C23.5 62 19.5 59.5 18.5 55C17.5 51 19.5 48 23 45.5L39 27C41 23.5 44.5 20.5 48 19.5L49.5 10.5L57 18C68 20 77 31 78.5 47C80 61 77 72 73 80Z';

const gear = (cx, cy, r, teeth = 8) => {
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2, w = Math.PI / teeth * 0.55;
    for (const [ang, rad] of [[a - w * 1.25, r * 0.8], [a - w, r], [a + w, r], [a + w * 1.25, r * 0.8]]) d += `${d ? 'L' : 'M'}${(cx + rad * Math.cos(ang)).toFixed(2)} ${(cy + rad * Math.sin(ang)).toFixed(2)}`;
  }
  return d + 'Z';
};

// Tab bar and small UI icons: one colour (currentColor), 24-unit grid.
export const ICON = {
  play: svg('8 4 84 92', `<path d="${KNIGHT}" fill="currentColor"/><rect x="22" y="80" width="62" height="12" rx="5" fill="currentColor"/>`),
  puzzles: svg('0 0 24 24', `<path d="M3 5a2 2 0 0 1 2-2h6v8H3zM11 11h8v8a2 2 0 0 1-2 2h-6z" fill="currentColor"/><path d="M3 11h8v10H5a2 2 0 0 1-2-2zM11 3h6a2 2 0 0 1 2 2v6h-8z" fill="currentColor" opacity=".38"/><path d="M19 1.5l1.1 2.4l2.4 1.1l-2.4 1.1L19 8.5l-1.1-2.4l-2.4-1.1l2.4-1.1z" fill="currentColor"/>`),
  records: svg('0 0 24 24', `<path d="M7 3h10v6a5 5 0 0 1-10 0z" fill="currentColor"/><path d="M7 5H4v2a4 4 0 0 0 3.6 4M17 5h3v2a4 4 0 0 1-3.6 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10.5 13.6h3l.6 3.4h-4.2z" fill="currentColor"/><rect x="7" y="17.5" width="10" height="3.5" rx="1.2" fill="currentColor"/>`),
  settings: svg('0 0 24 24', `<path d="${gear(12, 12, 10)}" fill="currentColor"/><circle cx="12" cy="12" r="3.4" fill="var(--tab-bg, #141311)"/>`),
  back: svg('0 0 24 24', `<path d="M15 4.5L7.5 12L15 19.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`),
  next: svg('0 0 24 24', `<path d="M9 5l7 7l-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`),
  down: svg('0 0 24 24', `<path d="M5.5 9l6.5 6.5L18.5 9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`),
  options: svg('0 0 24 24', `<path d="M4 7h16M4 17h16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="9" cy="7" r="3" fill="currentColor"/><circle cx="15" cy="17" r="3" fill="currentColor"/>`),
  tick: svg('0 0 24 24', `<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`),
  streak: svg('0 0 24 24', `<path d="M13.5 2L5 13.5h6L9.5 22L19 9.5h-6.2z" fill="currentColor"/>`),
};

// The beaten mark: a brass rosette with a tick, on the corner of a portrait.
export const MEDAL = svg('0 0 28 28', `<path d="M8 17l-3 9l5-2l3 4l2-8zM20 17l3 9l-5-2l-3 4l-2-8z" fill="#7fae8c"/><path d="M8 17l-3 9l5-2l1 1.4z" fill="#5f8d6c"/>`
  + `<circle cx="14" cy="12" r="10" fill="#f2b545"/><circle cx="14" cy="12" r="10" fill="none" stroke="#a8701c" stroke-width="1.6"/><path d="M5 9a10 10 0 0 1 6-6" fill="none" stroke="#fde3a2" stroke-width="2" stroke-linecap="round"/>`
  + `<path d="M9.4 12.2l3.2 3.2l6-6.4" fill="none" stroke="#3b2605" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`);

// A pawn in the portraits' style, for the Two players row: ivory or ebony.
const pawn = (x, s, c, shade, hi) => `<g transform="translate(${x} 0) scale(${s})">`
  + `<path d="M-14 58h28c0-5-3-8-8-9c0-5 1-10 4-14h-6c4-2 6-5 6-9a8 8 0 0 0-16 0c0 4 2 7 6 9h-6c3 4 4 9 4 14c-5 1-8 4-8 9z" fill="${c}"/>`
  + `<path d="M2 18a8 8 0 0 1 2 15l-2 2h2c3 4 4 9 4 14c3 1 6 4 6 9H2c1-9 2-27 0-40z" fill="${shade}"/>`
  + `<path d="M-6 21a7 7 0 0 1 4-4" fill="none" stroke="${hi}" stroke-width="2.4" stroke-linecap="round"/>`
  + `<rect x="-17" y="57" width="34" height="7" rx="3.5" fill="${shade}"/></g>`;

// Illustrated icons for the Play hub's rows (64-unit square).
export const ROW_ART = {
  duo: svg('0 0 64 64', `<ellipse cx="32" cy="58" rx="27" ry="4" fill="#000" opacity=".28"/>` + pawn(21, 0.82, '#f5efe0', '#d6cdb8', '#fff') + pawn(43, 0.82, '#3a352f', '#24201c', '#6d655a')),
};

// The puzzle coach's speech and the opponents' lines sit in the same bubble; this is the tail.
export const TAIL = svg('0 0 14 20', `<path d="M14 0v20C10 13 5 8 0 6c6-1 11-3 14-6z" fill="currentColor"/>`);

// The Play hub's stage: a strip of the board in perspective (your board's colours, from CSS), its front edge, and a
// pool of light. Two rows of eight squares.
export function slabSvg(n = 0) {
  const T = 10, F = 70, D = 88, l0 = 76, r0 = 317, l1 = -12, r1 = 405;
  const x = (y, t) => { const k = (y - T) / (F - T), L = l0 + (l1 - l0) * k, R = r0 + (r1 - r0) * k; return L + (R - L) * t; };
  const mid = T + (F - T) * 0.43;
  let sq = '';
  [[T, mid], [mid, F]].forEach(([y0, y1], r) => {
    for (let c = 0; c < 8; c++) {
      const a = c / 8, b = (c + 1) / 8;
      sq += `<path class="${(r + c) % 2 ? 'd' : 'l'}" d="M${x(y0, a).toFixed(1)} ${y0}L${x(y0, b).toFixed(1)} ${y0}L${x(y1, b).toFixed(1)} ${y1}L${x(y1, a).toFixed(1)} ${y1}Z"/>`;
    }
  });
  return `<svg class="slab" viewBox="0 0 393 ${D}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">`
    + `<defs><linearGradient id="slab-fade${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".55" stop-color="#000" stop-opacity="0"/></linearGradient>`
    + `<radialGradient id="slab-light${n}" cx=".5" cy=".55" r=".55"><stop offset="0" stop-color="#fff2cf" stop-opacity=".22"/><stop offset="1" stop-color="#fff2cf" stop-opacity="0"/></radialGradient></defs>`
    + sq + `<path d="M${l0} ${T}L${r0} ${T}L${r1} ${F}L${l1} ${F}Z" fill="url(#slab-fade${n})"/><path d="M${l0} ${T}L${r0} ${T}L${r1} ${F}L${l1} ${F}Z" fill="url(#slab-light${n})"/>`
    + `<path d="M${l1} ${F}L${r1} ${F}L${r1} ${D}L${l1} ${D}Z" class="edge"/><path d="M${l1} ${F}L${r1} ${F}" stroke="#fff" stroke-opacity=".18" stroke-width="1.5"/></svg>`;
}

// A path tile in the puzzle world (an isometric square with depth). state: done | now | next | flag.
export function tileSvg(state) {
  const top = { done: '#a6cfae', now: '#f6c75e', next: '#efe7d2', flag: '#efe7d2' }[state];
  const side = { done: '#5f8d6b', now: '#a26a17', next: '#a99f86', flag: '#a99f86' }[state];
  return `<svg viewBox="0 0 74 56" aria-hidden="true" focusable="false"><ellipse cx="37" cy="44" rx="36" ry="13" fill="#000" opacity=".25"/>`
    + `<path d="M4 22L37 41L70 22V31L37 50L4 31Z" fill="${side}"/>`
    + `<path d="M33 3.2Q37 1 41 3.2L67.5 18.6Q72 21 67.5 23.4L41 38.8Q37 41 33 38.8L6.5 23.4Q2 21 6.5 18.6Z" fill="${top}"/>`
    + `<path d="M10 19L35 4.6" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>`
    + (state === 'done' ? `<path d="M27 21l7 6l13-11" fill="none" stroke="#2f5a3b" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>` : '')
    + (state === 'flag' ? `<path d="M37 21V-6" stroke="#5a4630" stroke-width="2.6" stroke-linecap="round"/><path d="M38 -6h17l-5 6l5 6H38z" fill="#d9553d"/><path d="M38 -6h17l-2 2.4H38z" fill="#f08a6f"/>` : '')
    + `</svg>`;
}

// The puzzle world's ground: a lawn laid out like a giant board, hedges and lamps around the path.
export function lawnSvg() {
  const bush = (x, y, s, c = '#2f5a43') => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="16" rx="30" ry="8" fill="#000" opacity=".25"/><circle cx="-14" cy="2" r="14" fill="${c}"/><circle cx="12" cy="0" r="16" fill="${c}"/><circle cx="0" cy="-10" r="15" fill="#3d7354"/><circle cx="-5" cy="-15" r="6" fill="#5b9470" opacity=".7"/><circle cx="18" cy="-4" r="5" fill="#5b9470" opacity=".45"/></g>`;
  const lamp = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="-58" r="34" fill="#ffd98a" opacity=".12"/><circle cx="0" cy="-58" r="16" fill="#ffd98a" opacity=".2"/><ellipse cx="0" cy="2" rx="10" ry="3.4" fill="#000" opacity=".3"/><rect x="-2.2" y="-50" width="4.4" height="52" rx="2" fill="#2b2a2c"/><rect x="-7" y="-4" width="14" height="6" rx="2" fill="#2b2a2c"/><path d="M-8 -52h16l-3 -12h-10z" fill="#fff0c4"/><path d="M-10 -64h20l-10 -7z" fill="#2b2a2c"/></g>`;
  let tiles = '';
  for (let r = -2; r < 16; r++) for (let c = -2; c < 8; c++) {
    const cx = c * 80 + (r % 2 ? 40 : 0), cy = r * 46;
    tiles += `<path d="M${cx} ${cy - 23}L${cx + 40} ${cy}L${cx} ${cy + 23}L${cx - 40} ${cy}Z" fill="${(r + c) % 2 ? '#2c4b3d' : '#27443a'}"/>`;
  }
  return `<svg class="lawn" viewBox="0 0 393 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">`
    + `<rect width="393" height="560" fill="#24402f"/><g opacity=".9">${tiles}</g>`
    + `<rect width="393" height="560" fill="url(#lawn-v)"/><defs><radialGradient id="lawn-v" cx=".5" cy=".42" r=".75"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient></defs>`
    + bush(40, 300, 1.1) + bush(352, 210, 0.9) + bush(330, 470, 1.2) + bush(60, 500, 0.8, '#2a5240') + lamp(312, 360, 1) + lamp(70, 225, 0.85) + `</svg>`;
}
