// Dev-only level calibration (not shipped, not run in CI).
//   node tools/calibrate.mjs ladder <games> [from] [to]       adjacent levels play each other
//   node tools/calibrate.mjs pair <a> <b> <games>             any two levels (1-8, or a story rung: captain, champion)
//   node tools/calibrate.mjs sf <level> <elo> <games>         level vs Stockfish UCI_Elo (needs `stockfish` on PATH)
//   node tools/calibrate.mjs acpl <level> <games>             average centipawn loss of a level, judged by Stockfish
// Stockfish (GPL-3.0) is only used as an external measuring stick here; nothing from it is bundled.
import { spawn } from 'node:child_process';
import { Position, START_FEN } from '../src/chess.js';
import { think, levelOf, seedRandom, clearMemory } from '../src/engine.js';

const OPENINGS = [
  'e4 e5', 'd4 d5', 'e4 c5', 'e4 e6', 'e4 c6', 'd4 Nf6 c4 e6', 'c4 e5', 'Nf3 d5',
  'e4 e5 Nf3 Nc6', 'd4 Nf6 c4 g6', 'e4 d5', 'd4 d5 c4 c6',
];
const SF = process.env.STOCKFISH || 'stockfish';

function openingPosition(line) {
  const pos = new Position(START_FEN), moves = [];
  for (const san of line.split(' ')) { const m = pos.moveFromSan(san); moves.push(pos.uci(m)); pos.make(m); }
  return { pos, moves };
}

class Stockfish {
  constructor() {
    this.p = spawn(SF);
    this.buf = ''; this.waiters = [];
    this.p.stdout.on('data', (d) => {
      this.buf += d;
      let i;
      while ((i = this.buf.indexOf('\n')) >= 0) {
        const line = this.buf.slice(0, i).trim(); this.buf = this.buf.slice(i + 1);
        for (const w of [...this.waiters]) if (w.test(line)) { this.waiters.splice(this.waiters.indexOf(w), 1); w.resolve(line); }
        this.last = line.startsWith('info') && line.includes(' score ') ? line : this.last;
      }
    });
  }
  send(s) { this.p.stdin.write(s + '\n'); }
  wait(test) { return new Promise((resolve) => this.waiters.push({ test, resolve })); }
  async ready() { this.send('isready'); await this.wait((l) => l === 'readyok'); }
  async go(moves, cmd) {
    this.send(`position startpos moves ${moves.join(' ')}`);
    this.last = '';
    this.send(cmd);
    const line = await this.wait((l) => l.startsWith('bestmove'));
    const m = /score (cp|mate) (-?\d+)/.exec(this.last || '');
    let score = 0;
    if (m) score = m[1] === 'cp' ? +m[2] : (+m[2] > 0 ? 10000 : -10000);
    return { move: line.split(' ')[1], score };
  }
  quit() { this.send('quit'); }
}

// Bot-vs-bot only: a drawn-out game where one side is a rook or more up counts as that side's win,
// so weak levels that can't convert don't hide strength gaps. (Humans still have to mate them.)
function material(pos) {
  const v = [0, 1, 3, 3, 5, 9, 0];
  let s = 0;
  for (let sq = 0; sq < 120; sq++) { if (sq & 0x88) { sq += 7; continue; } const p = pos.board[sq]; if (p) s += (p >> 3 ? -1 : 1) * v[p & 7]; }
  return s;
}

async function playGame(white, black, line) {
  const { pos, moves } = openingPosition(line);
  clearMemory();
  for (let ply = 0; ply < 300; ply++) {
    const st = pos.status();
    if (st && st.reason !== 'fifty' && st.reason !== 'threefold') return { result: st.result, reason: st.reason, moves };
    if (st) {
      const m = material(pos);
      if (Math.abs(m) >= 5) return { result: m > 0 ? '1-0' : '0-1', reason: st.reason + '+adj', moves };
      return { result: st.result, reason: st.reason, moves };
    }
    const player = pos.side === 0 ? white : black;
    const uci = await player(pos, moves);
    const m = pos.moveFromUci(uci);
    if (!m) throw new Error(`illegal ${uci} in ${pos.fen()}`);
    pos.make(m); moves.push(uci);
  }
  const m = material(pos);
  return { result: Math.abs(m) >= 5 ? (m > 0 ? '1-0' : '0-1') : '1/2-1/2', reason: 'maxlen+adj', moves };
}

const lv = (x) => (/^\d+$/.test(String(x)) ? +x : x); // 1-8, or a story rung's name (DECISIONS §24)
const levelPlayer = (lvl, extra = {}) => async (pos) => pos.uci(think(pos, { ...levelOf(lv(lvl)), ...extra }).move);
const pts = (res, asWhite) => (res === '1/2-1/2' ? 0.5 : (res === '1-0') === asWhite ? 1 : 0);
const elo = (score) => (score <= 0 ? -999 : score >= 1 ? 999 : Math.round(-400 * Math.log10(1 / score - 1)));

async function match(nameA, a, nameB, b, games) {
  let score = 0, w = 0, d = 0, l = 0;
  const from = +(process.env.FROM || 1) - 1; // FROM=11: finish a stopped match from game 11 (add the earlier games by hand)
  for (let g = from; g < games; g++) {
    const line = OPENINGS[Math.floor(g / 2) % OPENINGS.length], aWhite = g % 2 === 0;
    const r = await playGame(aWhite ? a : b, aWhite ? b : a, line);
    const p = pts(r.result, aWhite);
    score += p; if (p === 1) w++; else if (p === 0.5) d++; else l++;
    process.stdout.write(`  g${g + 1} ${line.padEnd(14)} ${aWhite ? nameA + ' (W)' : nameB + ' (W)'} ${r.result} ${r.reason} ${r.moves.length} plies\n`);
  }
  console.log(`${nameA} vs ${nameB}: +${w} =${d} -${l}  score ${(100 * score / (games - from)).toFixed(0)}%  (≈ ${elo(score / (games - from))} Elo diff)`);
}

const [mode, ...args] = process.argv.slice(2);
seedRandom(Number(process.env.SEED || 7));
if (mode === 'ladder') {
  const games = +args[0] || 12, from = +args[1] || 1, to = +args[2] || from;
  for (let i = from; i <= to; i++) await match(`L${i + 1}`, levelPlayer(i + 1), `L${i}`, levelPlayer(i), games);
} else if (mode === 'pair') {
  await match(`L${args[0]}`, levelPlayer(args[0]), `L${args[1]}`, levelPlayer(args[1]), +args[2] || 16);
} else if (mode === 'sf') {
  const [lvl, eloSf, games] = [args[0], +args[1], +args[2]];
  const sf = new Stockfish();
  sf.send('uci'); sf.send('setoption name UCI_LimitStrength value true'); sf.send(`setoption name UCI_Elo value ${eloSf}`);
  sf.send('setoption name Threads value 1'); sf.send('setoption name Hash value 32');
  await sf.ready();
  const sfPlayer = async (pos, moves) => (await sf.go(moves, `go movetime ${process.env.SF_MS || 1000}`)).move;
  await match(`L${lvl}`, levelPlayer(lvl), `SF${eloSf}`, sfPlayer, games || 10);
  sf.quit();
} else if (mode === 'acpl') {
  const [lvl, games] = args.map(Number);
  const sf = new Stockfish();
  sf.send('uci'); sf.send('setoption name Threads value 1'); await sf.ready();
  let loss = 0, n = 0, blunders = 0, mistakes = 0;
  const judge = async (moves) => (await sf.go(moves, 'go depth 12')).score;
  const opp = levelPlayer(Math.min(8, lvl + 1));
  const me = async (pos, moves) => {
    const uci = await levelPlayer(lvl)(pos);
    const before = await judge(moves);                 // from mover's view
    const after = -(await judge([...moves, uci]));     // opponent to move; negate
    const cl = Math.max(0, Math.min(1000, Math.max(-1000, before) - Math.max(-1000, after)));
    loss += cl; n++; if (cl >= 300) blunders++; else if (cl >= 100) mistakes++;
    return uci;
  };
  for (let g = 0; g < (games || 6); g++) {
    const line = OPENINGS[Math.floor(g / 2) % OPENINGS.length], meWhite = g % 2 === 0;
    const r = await playGame(meWhite ? me : opp, meWhite ? opp : me, line);
    process.stdout.write(`  g${g + 1} ${r.result} ${r.reason} ${r.moves.length} plies\n`);
  }
  console.log(`L${lvl}: ${n} moves, ACPL ${(loss / n).toFixed(0)}, blunders(>=300cp) ${(100 * blunders / n).toFixed(1)}%, mistakes(100-299cp) ${(100 * mistakes / n).toFixed(1)}%`);
  sf.quit();
} else {
  console.log('usage: ladder <games> [from] [to] | pair <a> <b> <games> | sf <level> <elo> <games> | acpl <level> <games>');
}
