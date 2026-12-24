// The eleven computer opponents: original characters drawn for this app, in order of strength.
// `level` indexes engine LEVELS (or names a MID_LEVELS setting); `rating` is the approximate strength label (see
// DECISIONS.md §12; Neutro's, §33; Femi's, Margit's and Joon's, DECISIONS.md#added).

export const OPPONENTS = [
  {
    id: 'pip', name: 'Pip', level: 1, rating: 200, blurb: 'Brand new to chess. Leaves pieces hanging.',
    look: { bg: '#f4c64e', skin: '#f2c7a5', shirt: '#e35d4f', hair: 'cap', hairColor: '#3b6fd8' },
    lines: { hi: 'Hi! Is it my turn yet?', win: 'Wait… I won?!', lose: 'Good game! You’re really good.', draw: 'A tie! I’ll take it.' },
  },
  {
    id: 'rosa', name: 'Rosa', level: 2, rating: 400, blurb: 'Plays for fun. Trades whenever possible.',
    look: { bg: '#f08d6e', skin: '#c98e66', shirt: '#2f6f73', hair: 'bun', hairColor: '#3a2419' },
    lines: { hi: 'Let’s swap some pieces!', win: 'Yes! Rematch?', lose: 'You got me. Nice!', draw: 'Even-steven.' },
  },
  {
    id: 'marco', name: 'Marco', level: 3, rating: 600, blurb: 'Attacks early. Forgets to defend.', style: { aggression: 1.7 },
    look: { bg: '#79b8e8', skin: '#e9b48e', shirt: '#f2a33a', hair: 'curly', hairColor: '#2c1d14' },
    lines: { hi: 'Charge!', win: 'Attack always works!', lose: 'Too much attacking, not enough defending…', draw: 'Hmm. A draw.' },
  },
  {
    id: 'priya', name: 'Priya', level: 4, rating: 800, blurb: 'Club newcomer. Punishes loose pieces.',
    look: { bg: '#b39ddb', skin: '#a86f4c', shirt: '#2d3a6b', hair: 'long', hairColor: '#1d1512', glasses: true },
    lines: { hi: 'Watch your pieces.', win: 'Every piece counts. Good game.', lose: 'Well played. I missed that.', draw: 'Fair result.' },
  },
  {
    id: 'tomasz', name: 'Tomasz', level: 5, rating: 1100, blurb: 'Patient and positional. Likes long games.', style: { aggression: 0.8 },
    look: { bg: '#5fb3a1', skin: '#efc3a0', shirt: '#7a4b8c', hair: 'short', hairColor: '#8a5a2b', beard: '#7a4e25' },
    lines: { hi: 'No rush. Let’s build.', win: 'No hurry. Same time tomorrow?', lose: 'Impressive. You earned that.', draw: 'A balanced game.' },
  },
  // Added later (DECISIONS.md#added), between Tomasz and Aiko. Saved games against them carry a newer envelope (store.js), so the release
  // before them, which doesn't know their ids, refuses those games instead of playing them as Pip.
  {
    id: 'femi', name: 'Femi', level: '5a', rating: 1200, blurb: 'Gambit player. Gives a pawn to get at your king.', style: { aggression: 1.4 },
    look: { bg: '#9ccc65', skin: '#6b4430', shirt: '#3949ab', hair: 'twists', hairColor: '#1a1210' },
    lines: { hi: 'Free pawn. Take it if you dare.', win: 'Fortune favours the bold!', lose: 'Fine. Next time I gamble twice as hard.', draw: 'Huh. Nobody got mated.' },
  },
  {
    id: 'margit', name: 'Margit', level: '5b', rating: 1300, blurb: 'Solid as a wall. Waits for you to overreach.', style: { aggression: 0.7 },
    look: { bg: '#e6a65d', skin: '#efd2bd', shirt: '#5b7d6a', hair: 'crop', hairColor: '#dcd8d2', collar: true, earrings: '#f4efe4' },
    lines: { hi: 'Take your time. I have all evening.', win: 'The wall holds. Another game?', lose: 'You found the way in. Well done.', draw: 'Nobody broke through. Fair.' },
  },
  {
    id: 'joon', name: 'Joon', level: '5c', rating: 1400, blurb: 'Knows his openings. Careful from move one.',
    look: { bg: '#7e86d6', skin: '#eccaa6', shirt: '#c94c3f', hair: 'swoop', hairColor: '#15131a', hood: true },
    lines: { hi: 'I prepared for this.', win: 'Preparation pays. Good game.', lose: 'That wasn’t in my notes. Good game.', draw: 'Balanced, as theory predicts.' },
  },
  {
    id: 'aiko', name: 'Aiko', level: 6, rating: 1500, blurb: 'Sharp tactician. Sees forks you don’t.', style: { aggression: 1.3 },
    look: { bg: '#e57fa6', skin: '#f1cfb0', shirt: '#24252b', hair: 'bob', hairColor: '#17161a' },
    lines: { hi: 'Mind the forks.', win: 'Tactics decide games.', lose: 'Ooh, sharp play. Respect.', draw: 'Neither of us blinked.' },
  },
  {
    id: 'ofori', name: 'Dr. Ofori', level: 7, rating: 2000, blurb: 'Endgame specialist. Converts small edges.',
    look: { bg: '#a3a85a', skin: '#6e4632', shirt: '#e9e2d0', hair: 'grey', hairColor: '#d8d6d0', glasses: true, beard: '#cfcdc6' },
    lines: { hi: 'Every pawn matters.', win: 'I’ll take the point. Another game?', lose: 'You earned that. Congratulations.', draw: 'A draw. I’ll accept that.' },
  },
  {
    id: 'neutro', name: 'Neutro', level: 8, rating: 2700, blurb: 'Deep openings, then full-strength Stockfish.',
    look: { bg: '#2f3640', robot: true },
    lines: { hi: 'Engine online.', win: 'Calculation complete.', lose: 'Unexpected. Well played, human.', draw: 'Equilibrium reached.' },
  },
];

// Story mode's two rungs that aren't in normal play (DECISIONS §24): the club captain, between Aiko and Dr. Ofori, and the
// club champion, between Dr. Ofori and Neutro. `level` names their engine setting (STORY_LEVELS in engine.js).
export const STORY_CAST = [
  {
    id: 'ines', name: 'Ines', level: 'captain', rating: 1750, blurb: 'The club captain. Solid in defence, quick on the counter.',
    look: { bg: '#6f8fc4', skin: '#d9a57c', shirt: '#9e3b3b', hair: 'pony', hairColor: '#2a1c17' },
    lines: { hi: 'Captain’s table. Good luck.', win: 'Defend first, then strike.', lose: 'Well played. You’ve earned it.', draw: 'Honours even.' },
  },
  {
    id: 'emil', name: 'Emil', level: 'champion', rating: 2250, blurb: 'Club champion, eleven years running. Plays the whole board.',
    look: { bg: '#a65562', skin: '#f0c9a8', shirt: '#26292f', hair: 'swept', hairColor: '#3b2d24', temples: '#bdb6ac', collar: true },
    lines: { hi: 'So you’re the one climbing.', win: 'Not this year.', lose: 'It’s been a long time since I lost.', draw: 'Even. For now.' },
  },
];

// The coach (DECISIONS.md#coach): she plays at one of the settings above, without its playing style. An older release
// doesn't know her id, so her games have their own save, at a schema it refuses (store.js).
export const COACH = {
  id: 'bea', name: 'Bea', blurb: 'Your coach. Plays a full game and tells you why.',
  look: { bg: '#d9b45b', skin: '#d8a47f', shirt: '#27505a', hair: 'bun', hairColor: '#8d8a86', glasses: true, collar: true },
  lines: { win: 'You made me work for it. Let’s see what to take from it.', lose: 'Well played. You earned that.', draw: 'Honours even. Let’s see what to take from it.' },
};
export const coachAs = (id) => { const o = opponentById(id); return { ...COACH, level: o.level, rating: o.rating, plays: o.name }; };

// How long a character takes to answer, from what the engine says about its move (REVIEW rank 4): half as long for a book
// move, the only move or taking back, longer when the best moves scored close. The spread within a game is a person's,
// the length isn't: 0.6 s on average, never over 2.5 s. The search's own time counts towards it.
const THINK = { quick: 250, close: 620, other: 530 };
export function thinkMs({ quick, close }, random = Math.random) {
  const bell = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  return Math.max(180, Math.min(2500, (quick ? THINK.quick : close ? THINK.close : THINK.other) * Math.exp(0.9 * bell - 0.3)));
}

export const opponentById = (id) => OPPONENTS.find((o) => o.id === id) || (id === COACH.id && COACH) || STORY_CAST.find((o) => o.id === id) || OPPONENTS[0];
// The opponents added later (DECISIONS.md#added): a release from before them doesn't know these ids (store.js, app.js's settings.oppAdded).
export const ADDED = new Set(['femi', 'margit', 'joon']);

const shade = (hex, amt) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s) => Math.max(0, Math.min(255, ((n >> s) & 255) + amt));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

function hairBack(l) {
  if (l.hair === 'long') return `<path d="M29 44C27 24 38 17 50 17C63 17 73 24 71 44L74 78H26Z" fill="${l.hairColor}"/>`;
  if (l.hair === 'bob') return `<path d="M30 46C28 26 38 18 50 18C62 18 72 26 70 46L71 62C64 64 36 64 29 62Z" fill="${l.hairColor}"/>`;
  if (l.hair === 'pony') return `<path d="M58 23C74 18 84 32 80 52C78 62 72 70 66 70C71 58 72 42 62 33Z" fill="${l.hairColor}"/>`;
  return '';
}

function hairFront(l) {
  const c = l.hairColor;
  switch (l.hair) {
    case 'cap': return `<path d="M31 40C31 24 40 19 50 19C60 19 69 24 69 40Z" fill="${c}"/><path d="M48 36H80C80 41 74 43 66 42H48Z" fill="${shade(c, -30)}"/><circle cx="50" cy="20" r="2.5" fill="${shade(c, -30)}"/>`;
    case 'bun': return `<circle cx="50" cy="17" r="8" fill="${c}"/><path d="M32 44C30 28 39 23 50 23C61 23 70 28 68 44C64 35 58 31 50 31C42 31 36 35 32 44Z" fill="${c}"/>`;
    case 'curly': return [[36, 31], [43, 25], [51, 23], [59, 26], [65, 32], [33, 39], [67, 39]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${c}"/>`).join('');
    case 'long': return `<path d="M32 43C32 29 40 23 50 23C60 23 68 29 68 43C62 36 55 30 47 31C41 32 36 37 32 43Z" fill="${c}"/>`;
    case 'short': return `<path d="M32 42C31 27 40 22 50 22C61 22 70 27 68 42C66 34 60 30 50 30C42 30 35 33 32 42Z" fill="${c}"/>`;
    case 'bob': return `<path d="M32 44C33 30 41 24 50 24C60 24 68 31 68 44C60 41 52 35 48 29C45 36 38 41 32 44Z" fill="${c}"/>`;
    case 'pony': return `<path d="M32 44C30 29 39 22 51 22C62 22 70 29 68 43C64 34 57 29 49 30C41 31 35 36 32 44Z" fill="${c}"/><path d="M60 25L66 29" stroke="${shade(c, 50)}" stroke-width="1.6" stroke-linecap="round"/><circle cx="63.5" cy="27" r="2.6" fill="#d8a541"/>`;
    case 'swept': return `<path d="M33 41C31 27 40 20 50 20C61 20 70 27 67 41C65 33 60 28 52 28C44 28 38 31 33 41Z" fill="${c}"/><path d="M33 41C32 36 33 33 35 31L37 39ZM67 41C68 36 67 33 65 31L63 39Z" fill="${l.temples || c}"/>`;
    case 'twists': return `<path d="M32 42C31 28 40 21 50 21C60 21 69 28 68 42C64 35 58 31 50 31C42 31 36 35 32 42Z" fill="${c}"/>${[[34, 33, -25], [39, 26, -14], [46, 22, -5], [54, 22, 5], [61, 26, 14], [66, 33, 25]].map(([x, y, r]) => `<rect x="${x - 3.2}" y="${y - 6}" width="6.4" height="12" rx="3.2" transform="rotate(${r} ${x} ${y})" fill="${c}" stroke="${shade(c, 45)}" stroke-width=".8"/>`).join('')}`;
    case 'crop': return `<path d="M32 44C30 28 39 21 50 21C62 21 70 28 68 42C66 36 63 33 59 32C54 36 43 37 36 34C34 37 33 40 32 44Z" fill="${c}"/><path d="M37 33C45 35 53 34 58 30" stroke="${shade(c, -38)}" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
    case 'swoop': return `<path d="M32 44C29 28 39 20 51 20C62 20 71 27 68 40C66 34 62 31 57 30C52 36 43 40 33 41Z" fill="${c}"/><path d="M42 35C47 31 52 30 57 30" stroke="${shade(c, 40)}" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
    case 'grey': return `<path d="M32 42C31 35 33 31 36 30L37 38ZM68 42C69 35 67 31 64 30L63 38Z" fill="${c}"/><path d="M37 30C41 25 59 25 63 30C58 28 42 28 37 30Z" fill="${c}"/>`;
    default: return '';
  }
}

function robot(l) {
  return `<rect width="100" height="100" class="ground"/>
    <path d="M18 100C18 82 32 75 50 75C68 75 82 82 82 100Z" fill="#4b5563"/>
    <rect x="44" y="64" width="12" height="13" fill="#6b7280"/>
    <line x1="50" y1="12" x2="50" y2="22" stroke="#9ca3af" stroke-width="3"/><circle cx="50" cy="11" r="4" fill="#f5b84a"/>
    <rect x="27" y="22" width="46" height="44" rx="12" fill="#cbd2db"/>
    <rect x="23" y="38" width="6" height="14" rx="3" fill="#9ca3af"/><rect x="71" y="38" width="6" height="14" rx="3" fill="#9ca3af"/>
    <rect x="33" y="34" width="34" height="14" rx="7" fill="#1f2630"/>
    <circle cx="43" cy="41" r="3.5" fill="#f5b84a"/><circle cx="57" cy="41" r="3.5" fill="#f5b84a"/>
    <rect x="41" y="55" width="18" height="3.5" rx="1.75" fill="#7b8794"/>`;
}

// One ink: every colour becomes the ballpoint blue, as much of it as the colour is dark.
const INK = [24, 33, 106], tones = new Map();
function ink(c) {
  if (tones.has(c)) return tones.get(c);
  const v = c[0] === '#' ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c.match(/\d+/g).map(Number);
  const lum = (v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11) / 255, k = Math.min(1, Math.max(0, (lum - 0.16) / 0.66)) ** 1.15;
  const out = `rgb(${INK.map((x) => Math.round(x + (255 - x) * k)).join()})`;
  tones.set(c, out);
  return out;
}

let uid = 0;
// Keep the small silhouettes readable. Change the brow and mouth, where expression
// survives the reduction from Story's large portrait to a line-up disc.
function expression(o) {
  const l = o.look;
  const brow = ['marco', 'aiko', 'ines'].includes(o.id) ? 'M40 39l7 2M53 41l7-2'
    : ['pip', 'rosa', 'margit'].includes(o.id) ? 'M40 40q3-3 7-1M53 39q4-2 7 1'
    : 'M40 40h7M53 40h7';
  const mouth = ['pip', 'marco', 'rosa'].includes(o.id) ? 'M44 54h12q-6 10-12 0Z'
    : ['femi', 'aiko', 'emil'].includes(o.id) ? 'M45 55q6 3 11-2'
    : l.beard ? 'M45 55q5 3 10 0' : 'M45 54q5 4 10 0';
  return `<path d="${brow}" stroke="${shade(l.hairColor, -35)}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <path d="${mouth}" stroke="#632f28" stroke-width="1.8" fill="${mouth.endsWith('Z') ? '#fff6de' : 'none'}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

export function avatarSvg(o) {
  const l = o.look, id = `av-${o.id}-${++uid}`; // unique per instance: the same face can be on screen twice
  const inner = l.robot ? robot(l) : `<rect width="100" height="100" class="ground"/><g transform="translate(-9 -4) scale(1.18)">
    ${hairBack(l)}
    <path d="M16 100C16 82 31 74 50 74C69 74 84 82 84 100Z" fill="${l.shirt}"/>
    ${l.collar ? `<path d="M39 76C40 69 60 69 61 76C57 79 43 79 39 76Z" fill="${shade(l.shirt, 22)}"/>`
      : l.hood ? `<path d="M33 79C33 68 41 64 50 64C59 64 67 68 67 79C62 75 56 73 50 73C44 73 38 75 33 79Z" fill="${shade(l.shirt, -22)}"/><path d="M45 76L44 88M55 76L56 88" stroke="#f1ece2" stroke-width="1.4" stroke-linecap="round"/>`
      : `<path d="M42 74C44 79 56 79 58 74Z" fill="${shade(l.shirt, -25)}"/>`}
    <rect x="43" y="58" width="14" height="18" rx="6" fill="${shade(l.skin, -22)}"/>
    <circle cx="33" cy="47" r="4.5" fill="${shade(l.skin, -10)}"/><circle cx="67" cy="47" r="4.5" fill="${shade(l.skin, -10)}"/>
    ${l.earrings ? `<circle cx="32.5" cy="52.5" r="1.9" fill="${l.earrings}"/><circle cx="67.5" cy="52.5" r="1.9" fill="${l.earrings}"/>` : ''}
    <ellipse cx="50" cy="45" rx="17.5" ry="20" fill="${l.skin}"/>
    ${l.beard ? `<path d="M33 48C34 62 42 67 50 67C58 67 66 62 67 48C63 55 58 57 50 57C42 57 37 55 33 48Z" fill="${l.beard}"/>` : ''}
    <ellipse cx="43.5" cy="46" rx="2.1" ry="2.6" fill="#231c19"/><ellipse cx="56.5" cy="46" rx="2.1" ry="2.6" fill="#231c19"/>
    ${expression(o)}
    ${hairFront(l)}
    <circle cx="38.5" cy="52" r="3" fill="#e0685a" opacity=".18"/><circle cx="61.5" cy="52" r="3" fill="#e0685a" opacity=".18"/>
    ${l.glasses ? '<g fill="none" stroke="#1d1d1f" stroke-width="1.8"><circle cx="43.5" cy="46" r="5.5"/><circle cx="56.5" cy="46" r="5.5"/><path d="M49 46H51"/></g>' : ''}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true"><clipPath id="${id}"><rect width="100" height="100"/></clipPath><g clip-path="url(#${id})">${inner.replace(/#[0-9a-f]{6}\b|rgb\([^)]+\)/g, ink)}</g></svg>`;
}
