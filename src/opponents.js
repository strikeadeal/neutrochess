import { Position, VALUE, WHITE } from './chess.js';

// The eleven computer opponents: original characters drawn for this app, in order of strength.
// `level` indexes engine LEVELS (or names a MID_LEVELS setting); `rating` is the strength on Chess.com rapid, converted
// from the measured Lichess rapid, to the nearest 50 (DECISIONS.md#labels). Neutro's was never measured: his only sorts him last, and the app says "Full strength".

export const OPPONENTS = [
  {
    id: 'pip', name: 'Pip', level: 1, rating: 200, blurb: 'Brand new to chess. Leaves pieces hanging.',
    look: { skin: '#f2c7a5', shirt: '#e35d4f', hair: 'cap', hairColor: '#3b6fd8' },
    lines: { hi: 'Hi! Is it my turn yet?', win: 'Wait… I won?!', lose: 'Good game! You’re really good.', draw: 'A tie! I’ll take it.' },
  },
  {
    id: 'rosa', name: 'Rosa', level: 2, rating: 400, blurb: 'Plays for fun. Trades whenever possible.', style: { even: 2.8 },
    look: { skin: '#c98e66', shirt: '#2f6f73', hair: 'bun', hairColor: '#3a2419' },
    lines: { hi: 'Let’s swap some pieces!', win: 'Yes! Rematch?', lose: 'You got me. Nice!', draw: 'Even-steven.' },
  },
  {
    id: 'marco', name: 'Marco', level: 3, rating: 550, blurb: 'Throws pawns at your king. Forgets to defend.', style: { king: 1.5, storm: 3 },
    look: { skin: '#e9b48e', shirt: '#f2a33a', hair: 'curly', hairColor: '#2c1d14' },
    lines: { hi: 'Charge!', win: 'Attack always works!', lose: 'Too much attacking, not enough defending…', draw: 'Hmm. A draw.' },
  },
  {
    id: 'priya', name: 'Priya', level: 4, rating: 850, blurb: 'Club newcomer. Punishes loose pieces.', resigns: 0.6,
    look: { skin: '#a86f4c', shirt: '#2d3a6b', hair: 'long', hairColor: '#1d1512', glasses: true },
    lines: { hi: 'Watch your pieces.', win: 'Every piece counts. Good game.', lose: 'Well played. I missed that.', draw: 'Fair result.' },
  },
  {
    id: 'tomasz', name: 'Tomasz', level: 5, rating: 1050, blurb: 'Patient. Keeps the pieces on the board.', style: { king: -0.7, even: -1 }, resigns: 0.75,
    look: { skin: '#efc3a0', shirt: '#7a4b8c', hair: 'short', hairColor: '#8a5a2b', beard: '#7a4e25' },
    lines: { hi: 'No rush. Let’s build.', win: 'No hurry. Same time tomorrow?', lose: 'Impressive. You earned that.', draw: 'A balanced game.' },
  },
  // Added later (DECISIONS.md#added), between Tomasz and Aiko. Saved games against them carry a newer envelope (store.js), so the release
  // before them, which doesn't know their ids, refuses those games instead of playing them as Pip.
  {
    id: 'femi', name: 'Femi', level: '5a', rating: 1250, blurb: 'Always attacking. Goes straight for your king.', style: { king: 2.5, storm: 1.5 }, resigns: 0.6,
    look: { skin: '#6b4430', shirt: '#3949ab', hair: 'twists', hairColor: '#1a1210' },
    lines: { hi: 'I hope your king is comfortable.', win: 'Fortune favours the bold!', lose: 'Fine. Next time I gamble twice as hard.', draw: 'Huh. Nobody got mated.' },
  },
  {
    id: 'margit', name: 'Margit', level: '5b', rating: 1450, blurb: 'Solid as a wall. Leaves the attacking to you.', style: { king: -1.5 }, resigns: 0.85,
    look: { skin: '#efd2bd', shirt: '#5b7d6a', hair: 'crop', hairColor: '#dcd8d2', earrings: '#f4efe4' },
    lines: { hi: 'Take your time. I have all evening.', win: 'The wall holds. Another game?', lose: 'You found the way in. Well done.', draw: 'Nobody broke through. Fair.' },
  },
  {
    id: 'joon', name: 'Joon', level: '5c', rating: 1700, blurb: 'Knows his openings. In no hurry to attack.', style: { king: -1.5 }, resigns: 0.9,
    look: { skin: '#eccaa6', shirt: '#c94c3f', hair: 'swoop', hairColor: '#15131a' },
    lines: { hi: 'I prepared for this.', win: 'Preparation pays. Good game.', lose: 'That wasn’t in my notes. Good game.', draw: 'Balanced, as theory predicts.' },
  },
  {
    id: 'aiko', name: 'Aiko', level: 6, rating: 1900, blurb: 'Sharp tactician. Keeps your king busy.', style: { king: 4 }, resigns: 0.9,
    look: { skin: '#f1cfb0', shirt: '#24252b', hair: 'bob', hairColor: '#17161a' },
    lines: { hi: 'Mind the forks.', win: 'Tactics decide games.', lose: 'Ooh, sharp play. Respect.', draw: 'Neither of us blinked.' },
  },
  {
    id: 'ofori', name: 'Dr. Ofori', level: 7, rating: 2200, blurb: 'Endgame specialist. Swaps pieces when ahead.', style: { trade: 5, ahead: 80 }, resigns: 0.95,
    look: { skin: '#6e4632', shirt: '#e9e2d0', hair: 'grey', hairColor: '#d8d6d0', glasses: true, beard: '#cfcdc6' },
    lines: { hi: 'Every pawn matters.', win: 'I’ll take the point. Another game?', lose: 'You earned that. Congratulations.', draw: 'A draw. I’ll accept that.' },
  },
  {
    id: 'neutro', name: 'Neutro', level: 8, rating: 2700, full: true, blurb: 'Deep openings, then full-strength Stockfish.',
    look: { robot: true },
    lines: { hi: 'Engine online.', win: 'Calculation complete.', lose: 'Unexpected. Well played, human.', draw: 'Equilibrium reached.' },
  },
];

// Story mode's two rungs that aren't in normal play (DECISIONS §24): the club captain, between Aiko and Dr. Ofori, and the
// club champion, between Dr. Ofori and Neutro. `level` names their engine setting (STORY_LEVELS in engine.js).
export const STORY_CAST = [
  {
    id: 'ines', name: 'Ines', level: 'captain', rating: 2050, blurb: 'The club captain. Keeps the ladder honest.', resigns: 0.95,
    look: { skin: '#d9a57c', shirt: '#9e3b3b', hair: 'pony', hairColor: '#2a1c17' },
    lines: { hi: 'Captain’s table. Good luck.', win: 'Defend first, then strike.', lose: 'Well played. You’ve earned it.', draw: 'Honours even.' },
  },
  {
    id: 'emil', name: 'Emil', level: 'champion', rating: 2450, blurb: 'Club champion, eleven years running.', resigns: 0.95,
    look: { skin: '#f0c9a8', shirt: '#26292f', hair: 'swept', hairColor: '#3b2d24', temples: '#bdb6ac' },
    lines: { hi: 'So you’re the one climbing.', win: 'Not this year.', lose: 'It’s been a long time since I lost.', draw: 'Even. For now.' },
  },
];

// The coach (DECISIONS.md#coach): she plays at one of the settings above, without its playing style. An older release
// doesn't know her id, so her games have their own save, at a schema it refuses (store.js).
export const COACH = {
  id: 'bea', name: 'Bea', blurb: 'Your coach. Plays a full game and tells you why.',
  look: { skin: '#d8a47f', shirt: '#27505a', hair: 'bun', hairColor: '#8d8a86', glasses: true },
  lines: { win: 'You made me work for it. Let’s see what to take from it.', lose: 'Well played. You earned that.', draw: 'Honours even. Let’s see what to take from it.' },
};
export const coachAs = (id) => { const o = opponentById(id); return { ...COACH, level: o.level, rating: o.rating, plays: o.name }; };

// Whether a character gives up a lost game (DECISIONS.md#resigns), asked with the move it was about to play (`r`, from the
// engine). `resigns` is the share of games in which it would. That choice, and how long it holds on, come from the game's
// id, and everything else from the moves, so a killed app and a reload change nothing and nothing more is saved.
const HOPE = -700; // its own search agrees, in centipawns
export function givesUp(o, game, r) {
  if (!o.resigns || game.from || r.score > HOPE) return false;
  let h = 0;
  for (const c of `${game.id}resigns`) h = Math.imul(h ^ c.charCodeAt(0), 0x5bd1e995) ^ (h >>> 13);
  h = (h ^ (h >>> 15)) >>> 0;
  if ((h % 1000) / 1000 >= o.resigns) return false;
  // Down this many pawns' worth of pieces for `hold` of its own turns in a row. A takeback asks for three more turns.
  const down = o.rating < 1700 ? 9 : 7; // a queen for the club players, a rook and two pawns from Joon up
  const pos = new Position(game.fen), hold = 3 + ((h >>> 10) % 4) + 3 * (game.undos || 0);
  let run = 0;
  const me = pos.side ^ (game.moves.length & 1), count = () => {
    let v = 0;
    for (let t = 1; t <= 5; t++) v += VALUE[t] * (pos.count[t] - pos.count[8 | t]);
    run = (me === WHITE ? -v : v) >= down ? run + 1 : 0;
  };
  for (const u of game.moves) { if (pos.side === me) count(); pos.make(pos.moveFromUci(u)); }
  count();
  if (run < hold) return false;
  pos.make(pos.moveFromUci(r.move));
  return !mates(pos, 2); // never with your mate in sight: you get to play it
}
// The side to move can force mate within n moves.
function mates(pos, n) {
  for (const m of pos.legalMoves()) {
    pos.make(m);
    const yes = (n > 1 || pos.inCheck()) && (pos.hasLegalMove() ? n > 1 && pos.legalMoves().every((x) => { pos.make(x); const y = mates(pos, n - 1); pos.unmake(); return y; }) : pos.inCheck());
    pos.unmake();
    if (yes) return true;
  }
  return false;
}

// How long a character takes to answer, from what the engine says about its move (REVIEW rank 4): half as long for a book
// move, the only move or taking back, longer when the best moves scored close. The spread within a game is a person's,
// the length isn't: 0.6 s on average, never over 2.5 s. The search's own time counts towards it.
const THINK = { quick: 250, close: 620, other: 530 };
export function thinkMs({ quick, close }, random = Math.random) {
  const bell = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  return Math.max(180, Math.min(2500, (quick ? THINK.quick : close ? THINK.close : THINK.other) * Math.exp(0.9 * bell - 0.3)));
}

// The label on screen: "Rated 1050", with `lead` in place of "Rated ".
export const ratingText = (o, lead = 'Rated ') => (o.full ? 'Full strength' : lead + o.rating);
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

const LINE = '#23211e';
const PAWN = '<path d="M39 58C39 68 31 74 28 81H72C69 74 61 68 61 58Z"/><rect x="22" y="80" width="56" height="11" rx="3.5"/><rect x="31" y="53" width="38" height="9" rx="4.5"/>';
const ROBOT = `<path d="M50 14V7" stroke-width="3"/><circle cx="50" cy="5.5" r="3.6" fill="#ffc436"/><rect x="26" y="14" width="48" height="40" rx="8" fill="#cbd2db"/>
    <rect x="33" y="26" width="34" height="14" rx="5" fill="${LINE}"/><g fill="#ffc436" stroke="none"><circle cx="42" cy="33" r="3.4"/><circle cx="58" cy="33" r="3.4"/></g><path d="M42 47.5H58" fill="none"/>`;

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
  const l = o.look, body = l.robot ? '#8b97a8' : l.shirt;
  const head = l.robot ? ROBOT : `<g transform="translate(-10 -20) scale(1.2)" stroke-width="2.3">
    ${hairBack(l)}
    <circle cx="33" cy="47" r="4" fill="${l.skin}"/><circle cx="67" cy="47" r="4" fill="${l.skin}"/>
    <ellipse cx="50" cy="45" rx="17.5" ry="19" fill="${l.skin}"/>
    ${l.beard ? `<path d="M33 48C34 60 42 65 50 65C58 65 66 60 67 48C63 55 58 57 50 57C42 57 37 55 33 48Z" fill="${l.beard}"/>` : ''}
    <g stroke="none"><ellipse cx="43.5" cy="46.5" rx="2.2" ry="2.7" fill="${LINE}"/><ellipse cx="56.5" cy="46.5" rx="2.2" ry="2.7" fill="${LINE}"/></g>
    ${expression(o)}
    ${hairFront(l)}
    ${l.earrings ? `<circle cx="32.5" cy="53" r="2" fill="${l.earrings}" stroke-width="1"/><circle cx="67.5" cy="53" r="2" fill="${l.earrings}" stroke-width="1"/>` : ''}
    ${l.glasses ? `<g fill="none" stroke="${LINE}" stroke-width="1.9"><circle cx="43.5" cy="46.5" r="5.6"/><circle cx="56.5" cy="46.5" r="5.6"/></g>` : ''}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -13 106 106" aria-hidden="true"><g stroke="${LINE}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"><g fill="${body}">${PAWN}</g>${head}</g></svg>`;
}
