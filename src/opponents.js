// The eight computer opponents: original characters drawn for this app (portraits.js).
import { portraitSvg } from './portraits.js';
// `level` indexes engine LEVELS; `rating` is the approximate strength label (see DECISIONS.md §12).

export const OPPONENTS = [
  {
    id: 'pip', name: 'Pip', level: 1, thinkMs: 700, rating: 200, blurb: 'Brand new to chess. Leaves pieces hanging.',
    lines: { hi: 'Hi! Is it my turn yet?', win: 'Wait… I won?!', lose: 'Good game! You’re really good.', draw: 'A tie! I’ll take it.' },
  },
  {
    id: 'rosa', name: 'Rosa', level: 2, thinkMs: 700, rating: 400, blurb: 'Plays for fun. Trades whenever possible.',
    lines: { hi: 'Let’s swap some pieces!', win: 'Yes! Rematch?', lose: 'You got me. Nice!', draw: 'Even-steven.' },
  },
  {
    id: 'marco', name: 'Marco', level: 3, thinkMs: 700, rating: 600, blurb: 'Attacks early. Forgets to defend.', style: { aggression: 1.7 },
    lines: { hi: 'Charge!', win: 'Attack always works!', lose: 'Too much attacking, not enough defending…', draw: 'Hmm. A draw.' },
  },
  {
    id: 'priya', name: 'Priya', level: 4, thinkMs: 650, rating: 800, blurb: 'Club newcomer. Punishes loose pieces.',
    lines: { hi: 'Watch your pieces.', win: 'Careful with those loose pieces.', lose: 'Well played. I missed that.', draw: 'Fair result.' },
  },
  {
    id: 'tomasz', name: 'Tomasz', level: 5, thinkMs: 600, rating: 1100, blurb: 'Patient and positional. Likes long games.', style: { aggression: 0.8 },
    lines: { hi: 'No rush. Let’s build.', win: 'Slow and steady.', lose: 'Impressive. You earned that.', draw: 'A balanced game.' },
  },
  {
    id: 'aiko', name: 'Aiko', level: 6, thinkMs: 500, rating: 1500, blurb: 'Sharp tactician. Sees forks you don’t.', style: { aggression: 1.3 },
    lines: { hi: 'Mind the forks.', win: 'Tactics decide games.', lose: 'Ooh, sharp play. Respect.', draw: 'Neither of us blinked.' },
  },
  {
    id: 'ofori', name: 'Dr. Ofori', level: 7, thinkMs: 400, rating: 2000, blurb: 'Endgame specialist. Converts small edges.',
    lines: { hi: 'Every pawn matters.', win: 'The endgame rarely forgives.', lose: 'Excellent technique. Congratulations.', draw: 'A well-fought draw.' },
  },
  {
    id: 'neutro', name: 'Neutro', level: 8, thinkMs: 300, rating: 2400, blurb: 'The house engine. Full strength, every move.',
    lines: { hi: 'Engine online.', win: 'Calculation complete.', lose: 'Unexpected. Well played, human.', draw: 'Equilibrium reached.' },
  },
];

export const opponentById = (id) => OPPONENTS.find((o) => o.id === id) || OPPONENTS[0];

// Portraits are hand-built SVG busts (portraits.js); the small round avatar is the face crop.
export const avatarSvg = (o) => portraitSvg(o.id, { crop: 'face' });
