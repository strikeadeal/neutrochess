// The eight opponents as illustrated busts (DECISIONS §24). Hand-built SVG, original to this project (MIT).
// One style for every character: flat colour, one shade tone and one highlight per shape, light from the top
// left, no outlines. Drawn on a 120 × 120 canvas; the tile behind a portrait is CSS, so the same drawing works
// in the opponent grid, the large header, the game's panel and Records.

let uid = 0;
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (c, d, t) => '#' + hex(c).map((v, i) => Math.round(v + (hex(d)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const dark = (c, t = 0.18) => mix(c, '#1a0e08', t);
const light = (c, t = 0.25) => mix(c, '#fff8ee', t);

// ---------------------------------------------------------------- shared parts
// A face outline: forehead, cheeks, chin. w = half width, top/chin = y of crown and chin, jaw = 0 round … 1 square.
const facePath = ({ cx = 60, w = 21, top = 30, chin = 80, cheek = 54, jaw = 0.35 }) => {
  const j = jaw * 6;
  return `M${cx} ${top}C${cx + w * 0.62} ${top} ${cx + w} ${top + 9} ${cx + w} ${cheek - 4}`
    + `C${cx + w} ${cheek + 8 + j} ${cx + w * 0.55 + j} ${chin - 2} ${cx} ${chin}`
    + `C${cx - w * 0.55 - j} ${chin - 2} ${cx - w} ${cheek + 8 + j} ${cx - w} ${cheek - 4}`
    + `C${cx - w} ${top + 9} ${cx - w * 0.62} ${top} ${cx} ${top}Z`;
};

// Eyes. kind: open | wide | happy (closed arcs) | narrow | lidded. look: pupil offset in x.
function eyes({ y = 54, gap = 9, kind = 'open', look = 0, iris = '#4a2c1a', lash = '#2a1a12', size = 1 }) {
  let s = '';
  for (const side of [-1, 1]) {
    const x = 60 + side * gap;
    if (kind === 'happy') {
      s += `<path d="M${x - 4.6 * size} ${y + 1}Q${x} ${y - 4.8 * size} ${x + 4.6 * size} ${y + 1}" fill="none" stroke="${lash}" stroke-width="2.4" stroke-linecap="round"/>`;
      continue;
    }
    const rx = 4.4 * size, ry = (kind === 'wide' ? 4.9 : kind === 'narrow' ? 2.7 : kind === 'lidded' ? 3.1 : 4.1) * size;
    const clip = `e${uid}${side < 0 ? 'l' : 'r'}`;
    s += `<clipPath id="${clip}"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/></clipPath>`
      + `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fbf7f0"/>`
      + `<g clip-path="url(#${clip})"><circle cx="${x + look}" cy="${y + 0.4}" r="${3.1 * size}" fill="${iris}"/>`
      + `<circle cx="${x + look}" cy="${y + 0.4}" r="${1.6 * size}" fill="#140c08"/>`
      + `<circle cx="${x + look - 1}" cy="${y - 0.9}" r="${0.95 * size}" fill="#fff"/>`
      + (kind === 'lidded' || kind === 'narrow' ? `<rect x="${x - rx}" y="${y - ry - 1}" width="${rx * 2}" height="${ry * 0.9}" fill="${lash}" opacity=".18"/>` : '')
      + `</g>`
      + `<path d="M${x - rx - 0.6} ${y - ry * 0.15}Q${x} ${y - ry - 1.9} ${x + rx + 0.6} ${y - ry * 0.15}" fill="none" stroke="${lash}" stroke-width="${kind === 'lidded' ? 2.6 : 2}" stroke-linecap="round"/>`;
  }
  return s;
}

// Brows from (inner, outer) heights relative to y. Positive raise = higher.
function brows({ y = 46, gap = 9, inner = 0, outer = 0, color = '#3a2416', w = 2.6, len = 5.2, l = {}, r = {} }) {
  let s = '';
  for (const side of [-1, 1]) {
    const o = { inner, outer, ...(side < 0 ? l : r) };
    const x = 60 + side * gap;
    const xi = x - side * len, xo = x + side * len;
    s += `<path d="M${xi} ${y - o.inner}Q${x} ${y - Math.max(o.inner, o.outer) - 2.2} ${xo} ${y - o.outer}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
  }
  return s;
}

const nose = (skin, y = 62, w = 3.2) =>
  `<path d="M${60 - w} ${y + 1.2}Q60 ${y + 3.8} ${60 + w} ${y + 1.2}" fill="none" stroke="${dark(skin, 0.32)}" stroke-width="1.8" stroke-linecap="round"/>`
  + `<path d="M60.6 ${y - 8}Q62.6 ${y - 2} ${60 + w - 0.4} ${y}" fill="none" stroke="${dark(skin, 0.16)}" stroke-width="1.6" stroke-linecap="round"/>`;

const cheeks = (skin, y = 64, gap = 13, o = 0.32) =>
  `<ellipse cx="${60 - gap}" cy="${y}" rx="4.4" ry="2.6" fill="#e0675a" opacity="${o}"/><ellipse cx="${60 + gap}" cy="${y}" rx="4.4" ry="2.6" fill="#e0675a" opacity="${o}"/>`;

// Mouths. grin: open with top teeth; laugh: wide open; smile: closed curve; smirk: one side up; shout: open O-ish.
function mouth(kind, { y = 70, w = 7, lip = '#5b2420' } = {}) {
  const id = `m${uid}`;
  if (kind === 'smile') return `<path d="M${60 - w} ${y - 1}Q60 ${y + 5} ${60 + w} ${y - 1}" fill="none" stroke="${lip}" stroke-width="2.2" stroke-linecap="round"/>`;
  if (kind === 'smirk') return `<path d="M${60 - w + 1} ${y + 1}Q${60 + 1} ${y + 3.6} ${60 + w} ${y - 2.6}" fill="none" stroke="${lip}" stroke-width="2.2" stroke-linecap="round"/>`
    + `<path d="M${60 + w - 0.6} ${y - 3.6}l1.6 -0.6" stroke="${lip}" stroke-width="1.6" stroke-linecap="round"/>`;
  const shape = kind === 'shout'
    ? `M${60 - w * 0.8} ${y - 1.5}Q60 ${y - 3.5} ${60 + w * 0.8} ${y - 1.5}Q${60 + w * 0.7} ${y + 8} 60 ${y + 8.5}Q${60 - w * 0.7} ${y + 8} ${60 - w * 0.8} ${y - 1.5}Z`
    : kind === 'laugh'
      ? `M${60 - w} ${y - 2}Q60 ${y - 1} ${60 + w} ${y - 2}Q${60 + w * 0.8} ${y + 8.5} 60 ${y + 8.5}Q${60 - w * 0.8} ${y + 8.5} ${60 - w} ${y - 2}Z`
      : `M${60 - w} ${y - 1.5}Q60 ${y} ${60 + w} ${y - 1.5}Q${60 + w * 0.7} ${y + 6.5} 60 ${y + 6.5}Q${60 - w * 0.7} ${y + 6.5} ${60 - w} ${y - 1.5}Z`;
  return `<clipPath id="${id}"><path d="${shape}"/></clipPath><path d="${shape}" fill="${lip}"/>`
    + `<g clip-path="url(#${id})"><rect x="${60 - w}" y="${y - 4}" width="${w * 2}" height="${kind === 'shout' ? 5 : 4.6}" rx="1.4" fill="#fbf7f0"/>`
    + `<ellipse cx="60" cy="${y + (kind === 'shout' ? 9 : 8)}" rx="${w * 0.6}" ry="3.6" fill="#d9655d"/></g>`;
}

const ears = (skin, y = 56, x = 21) =>
  `<ellipse cx="${60 - x}" cy="${y}" rx="4.4" ry="6" fill="${skin}"/><ellipse cx="${60 - x + 0.6}" cy="${y}" rx="2" ry="3.4" fill="${dark(skin, 0.18)}"/>`
  + `<ellipse cx="${60 + x}" cy="${y}" rx="4.4" ry="6" fill="${dark(skin, 0.08)}"/><ellipse cx="${60 + x - 0.6}" cy="${y}" rx="2" ry="3.4" fill="${dark(skin, 0.24)}"/>`;

// Head: neck, face with its shade on the right and under the hairline, and the chin's shadow on the neck.
function head(skin, f = {}) {
  const id = `f${uid}`, d = facePath(f), sh = dark(skin, 0.13);
  return `<path d="M51.5 70h17v24h-17z" fill="${dark(skin, 0.1)}"/><path d="M51.5 73q8.5 10 17 0v-3h-17z" fill="${dark(skin, 0.26)}"/>`
    + `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${skin}"/>`
    + `<g clip-path="url(#${id})"><ellipse cx="${(f.cx || 60) + 26}" cy="60" rx="17" ry="34" fill="${sh}"/>`
    + `<ellipse cx="${(f.cx || 60) - 9}" cy="42" rx="10" ry="6" fill="${light(skin, 0.22)}" opacity=".7"/></g>`;
}

// A torso: shoulders, with its shade on the right.
const torso = (c, { top = 89, w = 50 } = {}) => {
  const d = `M${60 - w} 121C${60 - w} ${top + 13} ${60 - w + 10} ${top + 6} 47 ${top + 2}L51 ${top}L69 ${top}L73 ${top + 2}C${60 + w - 10} ${top + 6} ${60 + w} ${top + 13} ${60 + w} 121Z`;
  const id = `t${uid}`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${c}"/><g clip-path="url(#${id})"><ellipse cx="${60 + w}" cy="118" rx="${w * 0.62}" ry="34" fill="${dark(c, 0.16)}"/></g>`;
};

// ---------------------------------------------------------------- the eight
const DRAW = {
  pip() { // A kid. Backwards cap, big grin, freckles, yellow hoodie.
    const skin = '#f3c9a2', hair = '#a8622e', cap = '#3d7fc4', top = '#f2b63d';
    return torso(top, { top: 90 })
      + `<path d="M38 121c2-15 9-24 22-26c13 2 20 11 22 26z" fill="${dark(top, 0.12)}"/>`
      + `<path d="M44 121c2-11 7-18 16-19c9 1 14 8 16 19z" fill="${dark(top, 0.3)}"/>`
      + `<path d="M52 100v12M68 100v12" stroke="#fbf7f0" stroke-width="2.2" stroke-linecap="round"/><circle cx="52" cy="113" r="2" fill="#fbf7f0"/><circle cx="68" cy="113" r="2" fill="#fbf7f0"/>`
      + `<g transform="rotate(-5 60 86)">` + head(skin, { w: 22.5, top: 31, chin: 81, cheek: 57, jaw: 0 }) + ears(skin, 59, 22.5)
      + `<path d="M40 49c3-1 5 1 6 4c1-3 3-5 6-5c1 2 1 4 0 6c2-2 5-3 8-2l-1-6l-18-2z" fill="${hair}"/>` // fringe locks under the band
      + `<path d="M37.5 51c-1.5-15 8-25 22.5-25s24 10 22.5 25c-5-5-13-7.5-22.5-7.5s-17.5 2.5-22.5 7.5z" fill="${cap}"/>`
      + `<path d="M37.5 51c5-5 13-7.5 22.5-7.5s17.5 2.5 22.5 7.5" fill="none" stroke="${dark(cap, 0.32)}" stroke-width="3"/>`
      + `<path d="M46 31c4-3 9-4.5 14-4.5" fill="none" stroke="${light(cap, 0.4)}" stroke-width="3" stroke-linecap="round"/>`
      + `<path d="M77 36c7-3 14-1 17 4c-4 3-10 3.5-15 2z" fill="${dark(cap, 0.2)}"/>`
      + `<circle cx="60" cy="26.5" r="2.4" fill="${dark(cap, 0.28)}"/>`
      + `<path d="M38 52c-2.5 3-2.6 7-1.4 9.5l4.6-5.5zM82 52c2.5 3 2.6 7 1.4 9.5l-4.6-5.5z" fill="${hair}"/>`
      + brows({ y: 48.5, gap: 9.5, inner: 2.4, outer: 0.4, color: dark(hair, 0.3), len: 4.6, w: 2.8 })
      + eyes({ y: 57, gap: 9.5, kind: 'wide', iris: '#3f7a4e', size: 1.1, look: 0.6 })
      + nose(skin, 65, 2.6)
      + `<g fill="${dark(skin, 0.34)}" opacity=".5"><circle cx="45" cy="65" r=".95"/><circle cx="48.4" cy="67" r=".95"/><circle cx="44" cy="68.4" r=".85"/><circle cx="75" cy="65" r=".95"/><circle cx="71.6" cy="67" r=".95"/><circle cx="76" cy="68.4" r=".85"/></g>`
      + cheeks(skin, 67, 13.5, 0.3)
      + mouth('grin', { y: 72.5, w: 8.6 })
      + '</g>';
  },

  rosa() { // Plays for fun. Big curls, hoops, laughing.
    const skin = '#c98a5e', hair = '#2e1c16', top = '#e8735c';
    const curls = [[38, 44, 9], [44, 33, 10], [56, 27, 10.5], [69, 28, 10], [79, 36, 9.5], [83, 48, 8.5], [36, 56, 7.5], [84, 59, 7], [47, 26, 7], [64, 22, 7]];
    return `<g transform="rotate(4 60 86)">` + `<g fill="${hair}">${curls.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}<ellipse cx="60" cy="52" rx="27" ry="30"/></g>` + '</g>'
      + torso(top, { top: 90 })
      + `<path d="M47 91q13 14 26 0" fill="${dark(skin, 0.1)}"/>`
      + `<g transform="rotate(4 60 86)">` + head(skin, { w: 21, top: 33, chin: 80, cheek: 55, jaw: 0.2 })
      + `<circle cx="38.5" cy="66" r="4.6" fill="none" stroke="#e8b54a" stroke-width="1.8"/><circle cx="81.5" cy="66" r="4.6" fill="none" stroke="#d49f39" stroke-width="1.8"/>`
      + `<g fill="${hair}"><circle cx="44" cy="40" r="7.5"/><circle cx="53" cy="35" r="7.5"/><circle cx="64" cy="34.5" r="7.5"/><circle cx="74" cy="39" r="7.5"/><circle cx="79" cy="47" r="5"/></g>`
      + `<g fill="none" stroke="${light(hair, 0.22)}" stroke-width="2" stroke-linecap="round"><path d="M41 37a5 5 0 0 1 6-3"/><path d="M51 31a5 5 0 0 1 6-2"/><path d="M42 22a5 5 0 0 1 6-2"/></g>`
      + brows({ y: 48.5, gap: 9.5, inner: 2.6, outer: 1.2, color: hair, len: 5 })
      + eyes({ y: 56.5, gap: 9.5, kind: 'happy', lash: '#2a1410' })
      + nose(skin, 63.5, 3.2)
      + cheeks(skin, 65, 13, 0.38)
      + mouth('laugh', { y: 70.5, w: 8.4, lip: '#4f1d1a' })
      + '</g>';
  },

  marco() { // Attacks early. Quiff swept up, brows down, shouting the charge.
    const skin = '#e2b07f', hair = '#231a17', top = '#d4452f';
    return torso(top, { top: 90 })
      + `<path d="M14 121c0-6 2-11 5-15l16 15zM106 121c0-6-2-11-5-15l-16 15z" fill="#fbf7f0" opacity=".9"/>`
      + `<path d="M50 90l10 9l10-9v-3h-20z" fill="${dark(top, 0.25)}"/><path d="M60 99v22" stroke="#fbf7f0" stroke-width="1.8"/>`
      + `<g transform="rotate(-3 60 86)">` + head(skin, { w: 20.5, top: 32, chin: 81, cheek: 55, jaw: 0.6 }) + ears(skin, 57, 20.5)
      + `<path d="M39.5 54C37 44 40 34 48 29C52 22 62 16 74 15C80 15 84 19 83 24C82 27 79 28 77 28C82 31 84 38 81 52C78 45 73 41 66 40C58 42 49 43 44 45C42 47 40 50 39.5 54Z" fill="${hair}"/>`
      + `<path d="M49 29C56 22 65 19 74 18.5" fill="none" stroke="${light(hair, 0.3)}" stroke-width="2.6" stroke-linecap="round"/>`
      + brows({ y: 49, gap: 9.5, inner: -1.8, outer: 1.6, color: hair, w: 3.2, len: 5.2 })
      + eyes({ y: 56, gap: 9.5, kind: 'open', iris: '#5a3a1e', look: 0.4 })
      + nose(skin, 63.5, 3.4)
      + `<path d="M47 73q13 9 26 0" fill="none" stroke="${dark(skin, 0.14)}" stroke-width="3" opacity=".6"/>`
      + mouth('shout', { y: 71.5, w: 8.4, lip: '#4f1d1a' })
      + '</g>';
  },

  priya() { // Punishes loose pieces. Long dark hair, one brow up, eyes on your weak square.
    const skin = '#b97a52', hair = '#1d1418', top = '#2f8f8a';
    return `<g transform="rotate(3 60 86)">` + `<path d="M36 52c-2-16 8-26 24-26s26 10 24 26l3 45c-8 4-15 4-20 0l-7-40l-7 40c-5 4-12 4-20 0z" fill="${hair}"/>` + '</g>'
      + torso(top, { top: 90 })
      + `<path d="M48 90q12 12 24 0" fill="${dark(skin, 0.12)}"/><circle cx="60" cy="98" r="2.4" fill="#e8b54a"/>`
      + `<path d="M34 97c4 6 10 8 16 6l-3-14zM86 97c-4 6-10 8-16 6l3-14z" fill="${hair}"/>`
      + `<g transform="rotate(3 60 86)">` + head(skin, { w: 20.5, top: 32, chin: 80, cheek: 55, jaw: 0.2 })
      + `<path d="M39.5 56c-1-16 7-25 20.5-25s21.5 9 20.5 25c-3-7-8-13-14-15c-3 4-10 7-17 8c-4 1-8 3-10 7z" fill="${hair}"/>`
      + `<path d="M62 32c7 1 12 5 15 11" fill="none" stroke="${light(hair, 0.3)}" stroke-width="2.4" stroke-linecap="round"/>`
      + `<rect x="68" y="35" width="9" height="3.2" rx="1.6" transform="rotate(28 72 36)" fill="#e8b54a"/>`
      + brows({ y: 48.5, gap: 9.2, color: hair, len: 4.8, w: 2.6, l: { inner: 0, outer: -0.4 }, r: { inner: 2.6, outer: 4.4 } })
      + eyes({ y: 56, gap: 9.2, kind: 'lidded', iris: '#3a2414', look: 1.6 })
      + nose(skin, 63, 3)
      + cheeks(skin, 65, 12.5, 0.22)
      + mouth('smirk', { y: 70.5, w: 6.4, lip: '#5a2420' })
      + '</g>';
  },

  tomasz() { // Patient and positional. Moustache, receding grey hair, cardigan, at ease.
    const skin = '#efc3a0', hair = '#8e8478', top = '#6d7f5a';
    return torso(top, { top: 89 })
      + `<path d="M48 89l12 10l12-10l-3 32h-18z" fill="#e7e1d4"/><path d="M48 89l12 10l-6 4zM72 89l-12 10l6 4z" fill="#d0c8b8"/>`
      + `<path d="M46 89l14 32l-8 0l-9-30zM74 89l-14 32l8 0l9-30z" fill="${dark(top, 0.12)}"/>`
      + `<circle cx="56" cy="108" r="1.4" fill="${dark(top, 0.4)}"/><circle cx="56" cy="116" r="1.4" fill="${dark(top, 0.4)}"/>`
      + `<g transform="rotate(-1.5 60 86)">` + head(skin, { w: 21.5, top: 30, chin: 82, cheek: 55, jaw: 0.7 }) + ears(skin, 57, 21.5)
      + `<path d="M38.5 58c-2-9 0-17 4-21c2 4 3 9 3 15zM81.5 58c2-9 0-17-4-21c-2 4-3 9-3 15z" fill="${hair}"/>`
      + `<path d="M43 36c3-4 7-6 11-6" fill="none" stroke="${hair}" stroke-width="2.4" stroke-linecap="round"/>`
      + `<path d="M50 33c5-2 13-2 18 0" fill="none" stroke="${light(skin, 0.45)}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`
      + brows({ y: 47.5, gap: 9.5, inner: 0.6, outer: -1, color: dark(hair, 0.15), w: 3.4, len: 5.4 })
      + eyes({ y: 55.5, gap: 9.5, kind: 'happy', lash: '#3a2a20', size: 0.9 })
      + `<path d="M44 59q3 1.4 6 0M70 59q3 1.4 6 0" fill="none" stroke="${dark(skin, 0.2)}" stroke-width="1.2" stroke-linecap="round"/>`
      + nose(skin, 63.5, 3.8)
      + cheeks(skin, 64, 13.5, 0.28)
      + mouth('smile', { y: 73, w: 6, lip: '#7a3a2c' })
      + `<path d="M60 66.6c-4-1.6-9.6-1.4-12.6 2.4c-1.4 1.8-.6 4.2 1.6 4.2c3.4-.2 7.4-2 11-3.2c3.6 1.2 7.6 3 11 3.2c2.2 0 3-2.4 1.6-4.2c-3-3.8-8.6-4-12.6-2.4z" fill="${hair}"/>`
      + `<path d="M50 69q4-2 9-1" fill="none" stroke="${light(hair, 0.3)}" stroke-width="1.4" stroke-linecap="round"/>`
      + '</g>';
  },

  aiko() { // Sharp tactician. Blunt bob, sideways look, arched brow, the smile of someone who's seen the fork.
    const skin = '#f1cfb0', hair = '#141218', top = '#b83a4b';
    return `<g transform="rotate(-4 60 86)">` + `<path d="M35 54c-2-17 8-28 25-28s27 11 25 28l1 22c-6 3-11 3-15 0l-11-6l-11 6c-4 3-9 3-15 0z" fill="${hair}"/>` + '</g>'
      + torso(top, { top: 90 })
      + `<path d="M46 88h28v6c-4 4-24 4-28 0z" fill="${dark(top, 0.2)}"/><path d="M50 88h20v3h-20z" fill="${dark(top, 0.35)}"/>`
      + `<g transform="rotate(-4 60 86)">` + head(skin, { w: 20, top: 33, chin: 80, cheek: 55, jaw: 0.1 })
      + `<path d="M38.5 54c-1-14 7-23 21.5-23s22.5 9 21.5 23c-1 1-2 1-3 0l-1-5h-35l-1 5c-1 1-2 1-3 0z" fill="${hair}"/>`
      + `<path d="M40 49.5h40" stroke="${light(hair, 0.18)}" stroke-width="1.2" opacity=".8"/>`
      + `<path d="M46 34c5-3 12-4 18-2" fill="none" stroke="${light(hair, 0.32)}" stroke-width="2.6" stroke-linecap="round"/>`
      + `<circle cx="39.5" cy="66" r="1.8" fill="#e8b54a"/><circle cx="80.5" cy="66" r="1.8" fill="#d49f39"/>`
      + brows({ y: 51, gap: 9, color: hair, len: 4.8, w: 2.4, l: { inner: -0.6, outer: 0.8 }, r: { inner: 0.6, outer: 3.2 } })
      + eyes({ y: 57.5, gap: 9, kind: 'narrow', iris: '#2a1a12', look: 1.7, lash: '#141018' })
      + nose(skin, 64.5, 2.6)
      + cheeks(skin, 66, 12.5, 0.26)
      + mouth('smirk', { y: 72, w: 5.6, lip: '#8a3a3e' })
      + '</g>';
  },

  ofori() { // A retired professor. Grey crop and short beard, round glasses, bow tie, tweed.
    const skin = '#8a5638', hair = '#cfc9be', tweed = '#6b6a4a', tie = '#b3362f';
    return torso(tweed, { top: 89 })
      + `<path d="M47 89l13 13l13-13l-4 32h-18z" fill="#efe9dc"/>`
      + `<path d="M46 89l14 13l-8 19h-10zM74 89l-14 13l8 19h10z" fill="${dark(tweed, 0.14)}"/>`
      + `<path d="M60 99.5l-8.5-4.5v9zM60 99.5l8.5-4.5v9z" fill="${tie}"/><rect x="57.6" y="97.3" width="4.8" height="4.4" rx="1.4" fill="${dark(tie, 0.2)}"/>`
      + `<g transform="rotate(2 60 86)">` + head(skin, { w: 21.5, top: 30, chin: 81, cheek: 54, jaw: 0.5 }) + ears(skin, 56, 21.5)
      + `<path d="M39 52c-1-13 7-23 21-23s22 10 21 23c-2-6-5-10-8-11.5c-5 2.5-21 2.5-26 0c-3 1.5-6 5.5-8 11.5z" fill="${hair}"/>`
      + `<path d="M46 37c4-4 9-5 14-5" fill="none" stroke="${light(hair, 0.5)}" stroke-width="2.6" stroke-linecap="round"/>`
      + `<path d="M40 61c2 12 9 21 20 21s18-9 20-21c-2 3-5 5-8 5.6c-3-2.6-7-3.6-12-3.6s-9 1-12 3.6c-3-.6-6-2.6-8-5.6z" fill="${hair}"/>`
      + `<path d="M49.6 68.6c3-2.4 6.4-3 10.4-3s7.4.6 10.4 3c-3 .8-6.6 1.2-10.4 1.2s-7.4-.4-10.4-1.2z" fill="${dark(hair, 0.14)}"/>`
      + `<path d="M48 78q12 6 24 0" fill="none" stroke="${dark(hair, 0.12)}" stroke-width="2" opacity=".7"/>`
      + brows({ y: 45, gap: 9.5, inner: 1.2, outer: -0.8, color: '#ebe6dc', w: 3.2, len: 5.4 })
      + eyes({ y: 53.5, gap: 9.5, kind: 'lidded', iris: '#3a2416', lash: '#24140c' })
      + `<g fill="none" stroke="#d1ad60" stroke-width="1.9"><circle cx="50.5" cy="54" r="6.8"/><circle cx="69.5" cy="54" r="6.8"/><path d="M57.3 53.4q2.7-2 5.4 0M43.7 53l-4.4-1.8M76.3 53l4.4-1.8"/></g>`
      + `<path d="M45.6 50.6a6 6 0 0 1 5-2.8M64.6 50.6a6 6 0 0 1 5-2.8" fill="none" stroke="#fff" stroke-width="1.2" opacity=".5" stroke-linecap="round"/>`
      + nose(skin, 62, 3.8)
      + mouth('grin', { y: 72.4, w: 6.2, lip: '#4a1c18' })
      + '</g>';
  },

  neutro() { // The house engine. A rounded screen for a face, brass antenna bead, eyes made of light.
    const shell = '#c9ced3', glow = '#9be7c4', id = `s${uid}`;
    return torso('#7d8791', { top: 92, w: 46 })
      + `<path d="M36 121c2-12 10-19 24-19s22 7 24 19z" fill="${dark('#7d8791', 0.2)}"/>`
      + `<circle cx="60" cy="110" r="5" fill="#f0b544"/><circle cx="58.6" cy="108.6" r="1.6" fill="#fff3c8"/>`
      + `<rect x="53" y="80" width="14" height="14" rx="2" fill="#5d666f"/><path d="M53 85h14M53 89.5h14" stroke="#454c53" stroke-width="1.6"/>`
      + `<g transform="rotate(5 60 86)">`
      + `<path d="M60 26v-9" stroke="#8b939b" stroke-width="2.4" stroke-linecap="round"/><circle cx="60" cy="15" r="4.4" fill="#f0b544"/><circle cx="58.5" cy="13.6" r="1.5" fill="#fff3c8"/>`
      + `<rect x="31" y="47" width="8" height="16" rx="3" fill="#8b939b"/><rect x="81" y="47" width="8" height="16" rx="3" fill="#737b83"/>`
      + `<clipPath id="${id}"><rect x="35" y="24" width="50" height="60" rx="18"/></clipPath>`
      + `<rect x="35" y="24" width="50" height="60" rx="18" fill="${shell}"/>`
      + `<g clip-path="url(#${id})"><ellipse cx="88" cy="60" rx="16" ry="40" fill="${dark(shell, 0.14)}"/><ellipse cx="48" cy="31" rx="13" ry="5" fill="#fff" opacity=".55"/></g>`
      + `<rect x="40" y="38" width="40" height="34" rx="11" fill="#1d2a2c"/>`
      + `<path d="M43 42q6-3 14-3" fill="none" stroke="#fff" stroke-width="1.6" opacity=".22" stroke-linecap="round"/>`
      + `<g fill="${glow}" opacity=".25"><rect x="45" y="47" width="12" height="14" rx="6"/><rect x="63" y="47" width="12" height="14" rx="6"/></g>`
      + `<g fill="${glow}"><rect x="47" y="49" width="8" height="10" rx="4"/><rect x="65" y="49" width="8" height="10" rx="4"/></g>`
      + `<path d="M53 65q7 4 14 0" fill="none" stroke="${glow}" stroke-width="2.2" stroke-linecap="round"/>`
      + '</g>';
  },
};

// Crops of the same drawing: the whole bust (large header), a tile (the grid), a face (small round avatars).
const CROP = { full: '0 0 120 120', tile: '10 12 100 100', face: '27 22 66 66' };

// The portrait of an opponent, as an <img> of its SVG. Unknown ids fall back to the engine. An image is one element
// to lay out instead of about 65 (Home shows a dozen portraits), and the same picture is decoded once and shared.
const made = new Map();
export function portrait(id, { crop = 'tile', label = '' } = {}) {
  const key = `${id} ${crop}`;
  if (!made.has(key)) {
    uid++;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${CROP[crop] || CROP.tile}">${(DRAW[id] || DRAW.neutro)()}</svg>`;
    made.set(key, `data:image/svg+xml,${encodeURIComponent(svg)}`);
  }
  return `<img src="${made.get(key)}" draggable="false" ${label ? `alt="${label}"` : 'alt="" aria-hidden="true"'}>`;
}
