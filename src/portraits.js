// Option B (Park Table): Option A's repainted portraits, in daylight (a flat, light ground in each person's colour).
// Option A (Honours Board): the club's portraits. The same ten people as before (same hair, colours and
// accessories, from `look` in opponents.js), repainted as one set of portrait miniatures: a deep ground in each
// person's colour lit from behind, light from the upper left, a face shape and an expression of their own.
// SVG generated at run time; nothing to download.

const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgb = ([r, g, b]) => `rgb(${r | 0},${g | 0},${b | 0})`;
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return rgb(A.map((v, i) => v + (B[i] - v) * t)); };
const shade = (h, amt) => rgb(hex(h).map((v) => Math.max(0, Math.min(255, v + amt))));

// Each person's face and mood. w/h: half-width and height of the head; jaw: width at the jaw (0..1 of w);
// brow: [inner, outer] y offsets (negative = raised); mouth: the expression.
const FACE = {
  pip: { w: 18, h: 21, jaw: 0.8, brow: [-2.2, -1.2], mouth: 'grin', eye: 'round' },
  rosa: { w: 17, h: 21, jaw: 0.74, brow: [-1.6, -0.6], mouth: 'laugh', eye: 'smile' },
  marco: { w: 17.5, h: 21.5, jaw: 0.86, brow: [1.6, -1.2], mouth: 'shout', eye: 'round' },
  priya: { w: 16, h: 22, jaw: 0.68, brow: [0, -2.4], mouth: 'smirk', eye: 'level' },
  tomasz: { w: 18.5, h: 21, jaw: 0.9, brow: [0, 0.4], mouth: 'calm', eye: 'soft' },
  aiko: { w: 15.5, h: 21, jaw: 0.66, brow: [0.4, -1.6], mouth: 'sly', eye: 'side' },
  ofori: { w: 17, h: 23, jaw: 0.78, brow: [-0.6, 0.2], mouth: 'warm', eye: 'soft' },
  ines: { w: 16, h: 22, jaw: 0.72, brow: [0.8, -0.6], mouth: 'firm', eye: 'level' },
  emil: { w: 16.5, h: 23, jaw: 0.8, brow: [1, 0], mouth: 'thin', eye: 'level' },
};

const CX = 50, CY = 44; // the head's centre
// A head: rounded crown, cheeks, a jaw of the given width, a chin.
function head(f) {
  const { w, h, jaw } = f, top = CY - h * 0.95, jy = CY + h * 0.52, cy = CY + h;
  return `M${CX - w} ${CY}C${CX - w} ${top + 4} ${CX - w * 0.55} ${top} ${CX} ${top}C${CX + w * 0.55} ${top} ${CX + w} ${top + 4} ${CX + w} ${CY}`
    + `C${CX + w} ${CY + h * 0.3} ${CX + w * jaw + 1} ${jy - 3} ${CX + w * jaw} ${jy}C${CX + w * jaw * 0.7} ${cy - 2} ${CX + 4} ${cy} ${CX} ${cy}`
    + `C${CX - 4} ${cy} ${CX - w * jaw * 0.7} ${cy - 2} ${CX - w * jaw} ${jy}C${CX - w * jaw - 1} ${jy - 3} ${CX - w} ${CY + h * 0.3} ${CX - w} ${CY}Z`;
}

function eyes(f, ink) {
  const y = CY + 2, dx = 6.6, hi = '<circle r=".85" fill="#fff" opacity=".9"/>';
  const one = (x, s) => {
    switch (f.eye) {
      case 'smile': return `<path d="M${x - 2.8} ${y + 0.6}Q${x} ${y - 2.6} ${x + 2.8} ${y + 0.6}" stroke="${ink}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`;
      case 'soft': return `<ellipse cx="${x}" cy="${y}" rx="2" ry="2.1" fill="${ink}"/><path d="M${x - 3} ${y - 1.2}Q${x} ${y - 3} ${x + 3} ${y - 1.2}" stroke="${ink}" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".7"/><g transform="translate(${x + 0.7} ${y - 0.7})">${hi}</g>`;
      case 'side': return `<path d="M${x - 3} ${y}Q${x} ${y - 2.2} ${x + 3} ${y}Q${x} ${y + 1.8} ${x - 3} ${y}Z" fill="#f4ede4"/><circle cx="${x + 1.2 * s}" cy="${y}" r="1.55" fill="${ink}"/><path d="M${x - 3.2} ${y - 0.4}Q${x} ${y - 2.6} ${x + 3.2} ${y - 0.4}" stroke="${ink}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
      case 'level': return `<path d="M${x - 3} ${y}Q${x} ${y - 2.4} ${x + 3} ${y}Q${x} ${y + 2} ${x - 3} ${y}Z" fill="#f4ede4"/><circle cx="${x}" cy="${y}" r="1.7" fill="${ink}"/><path d="M${x - 3.2} ${y - 0.3}Q${x} ${y - 2.8} ${x + 3.2} ${y - 0.3}" stroke="${ink}" stroke-width="1.3" fill="none" stroke-linecap="round"/><g transform="translate(${x + 0.6} ${y - 0.6})">${hi}</g>`;
      default: return `<ellipse cx="${x}" cy="${y}" rx="2.3" ry="2.7" fill="${ink}"/><g transform="translate(${x + 0.8} ${y - 0.9})">${hi}</g>`;
    }
  };
  return one(CX - dx, 1) + one(CX + dx, 1);
}

function brows(f, col) {
  const y = CY - 4.2, [inner, outer] = f.brow;
  const one = (s) => `<path d="M${CX + s * 3.2} ${y + inner}Q${CX + s * 6.5} ${y - 1.6 + (inner + outer) / 2} ${CX + s * 10} ${y + outer}" stroke="${col}" stroke-width="2.1" fill="none" stroke-linecap="round"/>`;
  return one(-1) + one(1);
}

function mouth(f, lip) {
  const y = CY + 11.5, dark = '#4a1c18', teeth = '#f7f1e6';
  switch (f.mouth) {
    case 'grin': return `<path d="M${CX - 6.5} ${y - 1}Q${CX} ${y + 7.5} ${CX + 6.5} ${y - 1}Z" fill="${dark}"/><path d="M${CX - 5.6} ${y - 0.6}Q${CX} ${y + 1.6} ${CX + 5.6} ${y - 0.6}L${CX + 5} ${y + 0.8}Q${CX} ${y + 2.6} ${CX - 5} ${y + 0.8}Z" fill="${teeth}"/>`;
    case 'laugh': return `<path d="M${CX - 6} ${y - 1.5}Q${CX} ${y + 8} ${CX + 6} ${y - 1.5}Z" fill="${dark}"/><path d="M${CX - 5} ${y - 1}H${CX + 5}L${CX + 4.4} ${y + 0.6}H${CX - 4.4}Z" fill="${teeth}"/><path d="M${CX - 3} ${y + 4.2}Q${CX} ${y + 2.6} ${CX + 3} ${y + 4.2}Q${CX} ${y + 5.6} ${CX - 3} ${y + 4.2}" fill="#c8574a"/>`;
    case 'shout': return `<ellipse cx="${CX}" cy="${y + 1.6}" rx="4.2" ry="4.6" fill="${dark}"/><path d="M${CX - 3.4} ${y - 1.2}Q${CX} ${y - 2.4} ${CX + 3.4} ${y - 1.2}L${CX + 3} ${y}Q${CX} ${y - 0.9} ${CX - 3} ${y}Z" fill="${teeth}"/>`;
    case 'smirk': return `<path d="M${CX - 4.5} ${y + 0.8}Q${CX + 0.5} ${y + 2.8} ${CX + 5.2} ${y - 1.4}" stroke="${lip}" stroke-width="1.9" fill="none" stroke-linecap="round"/>`;
    case 'calm': return `<path d="M${CX - 4} ${y + 0.6}Q${CX} ${y + 2.6} ${CX + 4} ${y + 0.6}" stroke="${lip}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
    case 'sly': return `<path d="M${CX - 4.8} ${y}Q${CX - 0.5} ${y + 2.2} ${CX + 4.6} ${y - 0.6}" stroke="${lip}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M${CX + 4.6} ${y - 0.6}l1.1 -.9" stroke="${lip}" stroke-width="1.4" stroke-linecap="round"/>`;
    case 'warm': return `<path d="M${CX - 5.5} ${y - 0.4}Q${CX} ${y + 5} ${CX + 5.5} ${y - 0.4}Q${CX} ${y + 1.6} ${CX - 5.5} ${y - 0.4}Z" fill="${dark}"/><path d="M${CX - 4.6} ${y - 0.1}Q${CX} ${y + 1.3} ${CX + 4.6} ${y - 0.1}L${CX + 4} ${y + 0.8}Q${CX} ${y + 1.8} ${CX - 4} ${y + 0.8}Z" fill="${teeth}"/>`;
    case 'firm': return `<path d="M${CX - 4} ${y + 0.8}Q${CX} ${y + 1.8} ${CX + 4} ${y + 0.8}" stroke="${lip}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    default: return `<path d="M${CX - 3.8} ${y + 0.6}Q${CX} ${y + 1.6} ${CX + 3.8} ${y + 0.4}" stroke="${lip}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  }
}

// Hair in two layers (behind the head, over it), each with a lighter strand where the light catches it.
function hairBack(l, f) {
  const c = l.hairColor, w = f.w;
  if (l.hair === 'long') return `<path d="M${CX - w - 3} ${CY - 2}C${CX - w - 4} ${CY - 26} ${CX + w + 4} ${CY - 26} ${CX + w + 3} ${CY - 2}L${CX + w + 6} ${CY + 34}H${CX - w - 6}Z" fill="${c}"/>`;
  if (l.hair === 'bob') return `<path d="M${CX - w - 4} ${CY}C${CX - w - 5} ${CY - 26} ${CX + w + 5} ${CY - 26} ${CX + w + 4} ${CY}L${CX + w + 4} ${CY + 16}C${CX + w - 2} ${CY + 18} ${CX - w + 2} ${CY + 18} ${CX - w - 4} ${CY + 16}Z" fill="${c}"/>`;
  if (l.hair === 'pony') return `<path d="M${CX + 8} ${CY - 20}C${CX + 26} ${CY - 26} ${CX + 34} ${CY - 8} ${CX + 29} ${CY + 10}C${CX + 26} ${CY + 20} ${CX + 20} ${CY + 25} ${CX + 15} ${CY + 25}C${CX + 21} ${CY + 12} ${CX + 21} ${CY - 2} ${CX + 12} ${CY - 10}Z" fill="${c}"/>`;
  return '';
}
function hairFront(l, f) {
  const c = l.hairColor, lit = shade(c, 46), w = f.w, t = CY - f.h * 0.95;
  const strand = (d) => `<path d="${d}" stroke="${lit}" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".7"/>`;
  switch (l.hair) {
    case 'cap': return `<path d="M${CX - w - 2} ${CY - 2}C${CX - w - 3} ${t - 6} ${CX + w + 3} ${t - 6} ${CX + w + 2} ${CY - 2}C${CX + w - 6} ${CY - 6} ${CX - w + 6} ${CY - 6} ${CX - w - 2} ${CY - 2}Z" fill="${c}"/>`
      + `<path d="M${CX - w + 3} ${CY - 6}C${CX - w + 4} ${t - 1} ${CX - 5} ${t - 4} ${CX + 2} ${t - 4}" stroke="${shade(c, 55)}" stroke-width="2.2" fill="none" opacity=".5" stroke-linecap="round"/>`
      + `<path d="M${CX + 3} ${CY - 5.5}C${CX + 12} ${CY - 9} ${CX + w + 14} ${CY - 8} ${CX + w + 16} ${CY - 4}C${CX + w + 10} ${CY - 1} ${CX + 10} ${CY - 1} ${CX + 3} ${CY - 2.5}Z" fill="${shade(c, -36)}"/><circle cx="${CX}" cy="${t - 4.5}" r="2.4" fill="${shade(c, -36)}"/>`;
    case 'bun': return `<circle cx="${CX + 1}" cy="${t - 5}" r="7.5" fill="${c}"/><circle cx="${CX - 1.5}" cy="${t - 7}" r="2.4" fill="${lit}" opacity=".5"/>`
      + `<path d="M${CX - w - 1} ${CY - 1}C${CX - w - 2} ${t + 2} ${CX + w + 2} ${t + 2} ${CX + w + 1} ${CY - 1}C${CX + w - 4} ${CY - 12} ${CX + 4} ${CY - 14} ${CX - 1} ${CY - 13}C${CX - 7} ${CY - 12} ${CX - w + 3} ${CY - 8} ${CX - w - 1} ${CY - 1}Z" fill="${c}"/>`
      + strand(`M${CX - 9} ${CY - 15}C${CX - 5} ${CY - 19} ${CX + 3} ${CY - 20} ${CX + 8} ${CY - 18}`);
    case 'curly': return [[-13, -12], [-6, -18], [2, -20], [10, -17], [15, -11], [-17, -4], [17, -4], [-2, -15], [6, -13]]
      .map(([x, y], i) => `<circle cx="${CX + x}" cy="${CY + y}" r="${i > 6 ? 5.5 : 7}" fill="${c}"/>`).join('')
      + [[-8, -19], [3, -22], [12, -18]].map(([x, y]) => `<circle cx="${CX + x}" cy="${CY + y}" r="1.8" fill="${lit}" opacity=".55"/>`).join('');
    case 'long': return `<path d="M${CX - w - 1} ${CY + 2}C${CX - w - 2} ${t - 1} ${CX + w + 2} ${t - 1} ${CX + w + 1} ${CY + 2}C${CX + w - 3} ${CY - 9} ${CX + 6} ${CY - 15} ${CX - 3} ${CY - 13}C${CX - 9} ${CY - 11} ${CX - w + 2} ${CY - 6} ${CX - w - 1} ${CY + 2}Z" fill="${c}"/>`
      + strand(`M${CX + 4} ${t + 2}C${CX + 11} ${t + 4} ${CX + w} ${CY - 8} ${CX + w + 1} ${CY + 2}`);
    case 'short': return `<path d="M${CX - w} ${CY - 2}C${CX - w - 1} ${t - 1} ${CX + w + 1} ${t - 1} ${CX + w} ${CY - 2}C${CX + w - 3} ${CY - 11} ${CX + 5} ${CY - 13} ${CX} ${CY - 13}C${CX - 7} ${CY - 13} ${CX - w + 3} ${CY - 10} ${CX - w} ${CY - 2}Z" fill="${c}"/>`
      + strand(`M${CX - 8} ${t + 2}C${CX - 2} ${t} ${CX + 6} ${t + 1} ${CX + 11} ${t + 4}`);
    case 'bob': return `<path d="M${CX - w - 2} ${CY + 4}C${CX - w - 3} ${t - 13} ${CX + w + 3} ${t - 13} ${CX + w + 2} ${CY + 4}L${CX + w - 1} ${CY - 5}C${CX + 6} ${CY - 6.5} ${CX - 6} ${CY - 6.5} ${CX - w + 1} ${CY - 5}Z" fill="${c}"/>`
      + strand(`M${CX - 7} ${t + 1}C${CX - 1} ${t - 1} ${CX + 7} ${t} ${CX + 12} ${t + 4}`);
    case 'pony': return `<path d="M${CX - w - 1} ${CY + 1}C${CX - w - 2} ${t - 1} ${CX + w + 2} ${t - 1} ${CX + w + 1} ${CY + 1}C${CX + w - 3} ${CY - 10} ${CX + 5} ${CY - 14} ${CX - 2} ${CY - 13}C${CX - 8} ${CY - 12} ${CX - w + 2} ${CY - 7} ${CX - w - 1} ${CY + 1}Z" fill="${c}"/>`
      + `<circle cx="${CX + 12}" cy="${t + 4}" r="2.6" fill="#d8a541"/>` + strand(`M${CX - 8} ${t + 3}C${CX - 2} ${t} ${CX + 4} ${t + 1} ${CX + 8} ${t + 3}`);
    case 'swept': return `<path d="M${CX - w - 0.5} ${CY - 1}C${CX - w - 2} ${t - 7} ${CX + w + 2} ${t - 9} ${CX + w + 0.5} ${CY - 1}C${CX + w - 2} ${CY - 10} ${CX + 4} ${CY - 12.5} ${CX - 3} ${CY - 12}C${CX - 9} ${CY - 11.5} ${CX - w + 2} ${CY - 8} ${CX - w - 0.5} ${CY - 1}Z" fill="${c}"/>`
      + `<path d="M${CX - w - 0.5} ${CY - 1}C${CX - w - 1} ${CY - 6} ${CX - w + 1} ${CY - 10} ${CX - w + 3.5} ${CY - 11}L${CX - w + 3} ${CY - 3}Z M${CX + w + 0.5} ${CY - 1}C${CX + w + 1} ${CY - 6} ${CX + w - 1} ${CY - 10} ${CX + w - 3.5} ${CY - 11}L${CX + w - 3} ${CY - 3}Z" fill="${l.temples || c}"/>`
      + strand(`M${CX - 10} ${t - 1}C${CX - 3} ${t - 6} ${CX + 7} ${t - 5} ${CX + 13} ${t + 1}`) + strand(`M${CX - 6} ${t + 3}C${CX} ${t - 1} ${CX + 7} ${t} ${CX + 12} ${t + 5}`);
    case 'grey': return `<path d="M${CX - w - 1} ${CY - 1}C${CX - w - 1} ${CY - 8} ${CX - w + 2} ${CY - 12} ${CX - w + 5} ${CY - 13}L${CX - w + 3} ${CY - 3}Z M${CX + w + 1} ${CY - 1}C${CX + w + 1} ${CY - 8} ${CX + w - 2} ${CY - 12} ${CX + w - 5} ${CY - 13}L${CX + w - 3} ${CY - 3}Z" fill="${c}"/>`
      + `<path d="M${CX - 8} ${t + 2}C${CX - 3} ${t} ${CX + 3} ${t} ${CX + 8} ${t + 2}" stroke="${c}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/>`;
    default: return '';
  }
}

function robot(l, id) {
  const glow = '#f2c25a';
  return `<defs><radialGradient id="${id}g" cx=".5" cy=".38" r=".7"><stop offset="0" stop-color="#3b4654"/><stop offset="1" stop-color="#151a20"/></radialGradient>
    <linearGradient id="${id}m" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#e3e8ee"/><stop offset=".6" stop-color="#b4bdc8"/><stop offset="1" stop-color="#7d8794"/></linearGradient></defs>
    <rect width="100" height="100" fill="url(#${id}g)"/>
    <path d="M16 100C16 81 31 74 50 74C69 74 84 81 84 100Z" fill="#3c4450"/><path d="M50 74C69 74 84 81 84 100H62Z" fill="#2f3640"/>
    <rect x="43" y="63" width="14" height="14" fill="#5d6673"/>
    <path d="M50 9V20" stroke="#8b95a2" stroke-width="2.6"/><circle cx="50" cy="8.5" r="4" fill="${glow}"/><circle cx="48.8" cy="7.3" r="1.2" fill="#fff6dc"/>
    <rect x="26" y="20" width="48" height="46" rx="13" fill="url(#${id}m)"/>
    <path d="M62 20h-1c7 0 13 6 13 13v20c0 7-6 13-13 13h1" fill="#6e7885" opacity=".35"/>
    <rect x="22" y="37" width="6" height="15" rx="3" fill="#8b95a2"/><rect x="72" y="37" width="6" height="15" rx="3" fill="#6e7885"/>
    <rect x="32" y="32" width="36" height="16" rx="8" fill="#141920"/>
    <rect x="37.5" y="37.6" width="9" height="4.8" rx="2.4" fill="${glow}"/><rect x="53.5" y="37.6" width="9" height="4.8" rx="2.4" fill="${glow}"/>
    <path d="M42 55.5h16" stroke="#59636f" stroke-width="2.6" stroke-linecap="round"/><path d="M45 55.5h3M52 55.5h3" stroke="#2a3038" stroke-width="2.6"/>
    <path d="M31 25c3-3 7-4 12-4" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".6"/>`;
}

let uid = 0;
export function avatarSvg(o) {
  const l = o.look, id = `pa${++uid}`; // unique per instance: the same face can be on screen twice
  if (l.robot) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true"><clipPath id="${id}c"><circle cx="50" cy="50" r="50"/></clipPath><g clip-path="url(#${id}c)">${robot(l, id)}</g></svg>`;
  const f = FACE[o.id] || FACE.tomasz, skin = l.skin, dark = shade(skin, -26), ink = '#1f1714';
  const ground = mix(l.bg, '#ffffff', 0.18), glow = mix(l.bg, '#ffffff', 0.42), lip = mix(skin, '#7a2e2a', 0.55);
  const shirtShade = shade(l.shirt, -32);
  const face = head(f);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true"><defs>
    <clipPath id="${id}c"><circle cx="50" cy="50" r="50"/></clipPath><clipPath id="${id}f"><path d="${face}"/></clipPath>
    <radialGradient id="${id}g" cx=".42" cy=".36" r=".72"><stop offset="0" stop-color="${glow}"/><stop offset="1" stop-color="${ground}"/></radialGradient></defs>
    <g clip-path="url(#${id}c)">
    <rect width="100" height="100" fill="url(#${id}g)"/>
    ${hairBack(l, f)}
    <path d="M14 100C14 80 30 72 50 72C70 72 86 80 86 100Z" fill="${l.shirt}"/>
    <path d="M50 72C70 72 86 80 86 100H64C64 88 60 80 50 76Z" fill="${shirtShade}" opacity=".55"/>
    ${l.collar ? `<path d="M38 74C40 66 60 66 62 74C57 78 43 78 38 74Z" fill="${shade(l.shirt, 24)}"/>` : `<path d="M41 72.5C44 79 56 79 59 72.5Z" fill="${shade(l.shirt, -40)}"/>`}
    <path d="M43.5 58H56.5V71C56.5 75 43.5 75 43.5 71Z" fill="${dark}"/>
    <ellipse cx="${CX - f.w - 0.5}" cy="${CY + 3}" rx="3.6" ry="4.8" fill="${skin}"/><ellipse cx="${CX + f.w + 0.5}" cy="${CY + 3}" rx="3.6" ry="4.8" fill="${dark}"/>
    <path d="${face}" fill="${skin}"/>
    <g clip-path="url(#${id}f)"><ellipse cx="${CX + f.w + 4}" cy="${CY + 6}" rx="${f.w * 0.75}" ry="${f.h * 1.2}" fill="${dark}" opacity=".45"/>
      <ellipse cx="${CX}" cy="${CY + f.h + 3}" rx="${f.w}" ry="5" fill="${dark}" opacity=".4"/></g>
    ${l.beard ? `<path d="M${CX - f.w + 0.5} ${CY + 2}C${CX - f.w + 2} ${CY + f.h - 2} ${CX - 6} ${CY + f.h + 2} ${CX} ${CY + f.h + 2}C${CX + 6} ${CY + f.h + 2} ${CX + f.w - 2} ${CY + f.h - 2} ${CX + f.w - 0.5} ${CY + 2}C${CX + f.w - 4} ${CY + 9} ${CX + 7} ${CY + 9} ${CX} ${CY + 8.5}C${CX - 7} ${CY + 9} ${CX - f.w + 4} ${CY + 9} ${CX - f.w + 0.5} ${CY + 2}Z" fill="${l.beard}"/>
      <path d="M${CX - 7} ${CY + 9.6}C${CX - 4} ${CY + 7.4} ${CX + 4} ${CY + 7.4} ${CX + 7} ${CY + 9.6}" stroke="${shade(l.beard, -25)}" stroke-width="2.2" fill="none" stroke-linecap="round"/>` : ''}
    ${hairFront(l, f)}
    ${brows(f, shade(l.hairColor || '#333333', l.hair === 'grey' ? -40 : -6))}
    ${eyes(f, ink)}
    <path d="M${CX + 0.5} ${CY + 3}C${CX + 2.8} ${CY + 6.5} ${CX + 2.8} ${CY + 8} ${CX - 0.5} ${CY + 8.4}" stroke="${shade(skin, -48)}" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".8"/>
    ${l.beard ? mouth({ ...f, mouth: f.mouth }, shade(l.beard, -60)).replace(/stroke-width="1.8"/, 'stroke-width="1.6"') : mouth(f, lip)}
    <circle cx="${CX - 10}" cy="${CY + 8.5}" r="3.4" fill="#e0685a" opacity=".16"/><circle cx="${CX + 10}" cy="${CY + 8.5}" r="3.4" fill="#e0685a" opacity=".12"/>
    ${l.glasses ? `<g fill="none" stroke="#d9b25e" stroke-width="1.5"><circle cx="${CX - 6.6}" cy="${CY + 2}" r="5.4"/><circle cx="${CX + 6.6}" cy="${CY + 2}" r="5.4"/><path d="M${CX - 1.4} ${CY + 1.6}Q${CX} ${CY + 0.6} ${CX + 1.4} ${CY + 1.6}"/></g><path d="M${CX - 10} ${CY - 0.5}l3 -2" stroke="#fff" stroke-width="1" opacity=".5"/>` : ''}
    ${o.id === 'pip' ? [[-9, 7], [-11, 9.5], [-7, 9.5], [9, 7], [11, 9.5], [7, 9.5]].map(([x, y]) => `<circle cx="${CX + x}" cy="${CY + y}" r=".75" fill="#b5652f" opacity=".7"/>`).join('') : ''}
    ${o.id === 'rosa' ? `<circle cx="${CX - f.w - 1}" cy="${CY + 9}" r="2.6" fill="none" stroke="#e2b04a" stroke-width="1.4"/><circle cx="${CX + f.w + 1}" cy="${CY + 9}" r="2.6" fill="none" stroke="#c99a3c" stroke-width="1.4"/>` : ''}
    ${o.id === 'ofori' ? `<path d="M44 74.5L50 77.5L56 74.5L56 79L50 77.5L44 79Z" fill="#7a2e2a"/>` : ''}
    </g></svg>`;
}
