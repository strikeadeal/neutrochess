// Original piece artwork for NeutroChess (MIT, see README). 100x100 viewBox, drawn back-to-front so
// overlapping outlines become the detail lines. Shadows are baked in: no CSS filters needed.

const base = (x0, x1) => `<rect x="${x0}" y="79" width="${x1 - x0}" height="10" rx="3.5"/>`;

const SHAPES = {
  p: `<path d="M39 53C39 64 31 72 29 80H71C69 72 61 64 61 53Z"/>${base(24, 76)}
      <rect x="34" y="47" width="32" height="9" rx="4.5"/><circle cx="50" cy="34.5" r="14"/>`,
  r: `<path d="M34 40L31 80H69L66 40Z"/>${base(21, 79)}<rect x="27" y="72" width="46" height="8" rx="3"/>
      <rect x="30" y="37" width="40" height="7" rx="2.5"/>
      <path d="M26 14H37V21.5H44.5V14H55.5V21.5H63V14H74V35A3 3 0 0 1 71 38H29A3 3 0 0 1 26 35Z"/>`,
  b: `<path d="M41 58C39 68 33 74 30 80H70C67 74 61 68 59 58Z"/>${base(23, 77)}
      <rect x="34" y="53" width="32" height="8" rx="4"/>
      <path d="M50 15C63 24 68 36 64 46C62 52 57 55.5 50 55.5C43 55.5 38 52 36 46C32 36 37 24 50 15Z"/>
      <path class="d" d="M56 27L46 39" fill="none"/><circle cx="50" cy="12" r="4.6"/>`,
  n: `<path d="M34 80C33 71 38 64 45 58C40 58 34 60.5 28 61.5C23.5 62 19.5 59.5 18.5 55C17.5 51 19.5 48 23 45.5L39 27C41 23.5 44.5 20.5 48 19.5L49.5 10.5L57 18C68 20 77 31 78.5 47C80 61 77 72 73 80Z"/>
      ${base(22, 78)}<path class="d" d="M59 23C68 29 72.5 41 72 57" fill="none"/>
      <ellipse class="e" cx="40.5" cy="33.5" rx="3" ry="3.6"/><circle class="e" cx="24.5" cy="52" r="1.9"/>`,
  q: `<path d="M37 50C36 63 29 72 26 80H74C71 72 64 63 63 50Z"/>${base(21, 79)}<rect x="29" y="72" width="42" height="8" rx="3"/>
      <path d="M34 46L24.5 22L37 33L39 15L46 30L50 12L54 30L61 15L63 33L75.5 22L66 46Z"/>
      <rect x="33" y="43" width="34" height="8" rx="3.5"/>
      <circle cx="24.5" cy="21" r="4.2"/><circle cx="39" cy="14" r="4.2"/><circle cx="50" cy="11" r="4.4"/><circle cx="61" cy="14" r="4.2"/><circle cx="75.5" cy="21" r="4.2"/>`,
  k: `<path d="M37 50C36 63 29 72 26 80H74C71 72 64 63 63 50Z"/>${base(21, 79)}<rect x="29" y="72" width="42" height="8" rx="3"/>
      <path d="M47 6.5H53V13H59.5V19H53V30H47V19H40.5V13H47Z"/>
      <path d="M33 47C26 37 30 25 41 26C45 26 48.5 29 50 32.5C51.5 29 55 26 59 26C70 25 74 37 67 47Z"/>
      <rect x="33" y="43" width="34" height="8" rx="3.5"/>`,
};

const PALETTE = {
  w: { top: '#ffffff', bottom: '#e6dfcf', line: '#2b2824', detail: '#2b2824', eye: '#2b2824' },
  b: { top: '#57534d', bottom: '#2a2825', line: '#141312', detail: '#8f897f', eye: '#d9d2c3' },
};

export function pieceSvg(color, type, onDark = false) {
  const c = PALETTE[color], id = `g${color}${type}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.top}"/><stop offset="1" stop-color="${c.bottom}"/></linearGradient></defs>
<ellipse cx="50" cy="90" rx="31" ry="4.5" fill="#000" opacity=".2"/>
<g fill="url(#${id})" stroke="${onDark ? PALETTE.w.bottom : c.line}" stroke-width="${onDark ? 5 : 3.5}" stroke-linejoin="round" stroke-linecap="round">${SHAPES[type]
    .replace(/class="d"/g, `stroke="${c.detail}" stroke-width="2.6"`)
    .replace(/class="e"/g, `fill="${c.eye}" stroke="none"`)}</g></svg>`.replace(/\s*\n\s*/g, ' ');
}

export const pieceUrl = (color, type, onDark) => `url("data:image/svg+xml,${encodeURIComponent(pieceSvg(color, type, onDark))}")`;
