// NeutroChess UI. Main thread only does cheap work: legal moves for one position, DOM updates, and speaking UCI to
// Stockfish, which searches in its own worker (engine.js, DECISIONS §33).
import { spoken, sayNote } from './speech.js';
import { Position, START_FEN, WHITE, BLACK, FLAG_CASTLE, moveFrom, moveTo, movePromo, sqName } from './chess.js';
import { OPPONENTS, STORY_CAST, ADDED, COACH, coachAs, opponentById, avatarSvg, ratingText, thinkMs, givesUp } from './opponents.js';
import { RUNGS, BOSS, CHAPTERS, RULES, rungIndex, nextRung, isBeaten, isPassed, complete, canPlay, colourFor, settle, introScene, onwardScene, pendingScene, markSeen } from './story.js';
import { createStore, HISTORY } from './store.js';
import { makeBackup, readBackup, planRestore, applyRestore } from './backup.js';
import { readGame } from './pgn.js';
import { gameRating } from './rating.js';
import { evaluation, classify, moveInfo, accuracy, winChance, CATEGORIES, KEY, MATE, MATE_IN } from './review.js';
import { Engine } from './engine.js';
import {
  parseSet, pickPuzzle, dailyPuzzle, dateKey, progress as puzzleProgress, record, scoreOf, firstLook, judgeAlternative,
  goalOf, goalSpoken, nudgeOf, aboutOf, solverColour, PRACTICE, confirmed, asGood, mateAfter, inTheme,
} from './puzzle.js';
import {
  COURSES, courseById, lineById, lineSide, lineKey, readLine, moveText, markLearnt, markMissed, markClean, lineState, courseProgress, nextStep,
  dueText, findCourse, legacyPlans,
} from './course.js';
import { plans, principles, mixed } from './principles.js';
import { endings, advise, why, toGo, marksOf, stepsOf, kept, finished, attack, method, alone, standing, mirrored } from './endings.js';
import { startSession, unlocked, exercise, stageName, miss, choose, tryMove as tryPlanMove, advance, passed, recordSession } from './plan-session.js';
import { explain, neutral, HABITS } from './explain.js';
import { BAD, THEME, stepOf as coachStep, playsLike, settle as settleStep, greeting, stops, takeaway } from './coach.js';
import { GROUPS, WINDOW, RECENT, NEED, read, habits, opening, brief, groupOf, answers } from './habits.js';
import { sound, unlockAudio, resumeAudio, setSoundEnabled } from './sound.js';
import { LOOK } from './look.js';
import { pieceUrl } from './pieces.js';

const VERSION = '__VERSION__'; // stamped by tools/build.mjs
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const PIECE_NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const code = (p) => (p >> 3 ? 'b' : 'w') + ' pnbrqk'[p & 7];

// ---------------------------------------------------------------- viewport (installed-app dead band)
const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function fitViewport() {
  let h = window.innerHeight;
  if (standalone) {
    // iOS has reported innerHeight short of the screen in standalone mode with a translucent status bar.
    // The app owns the whole screen there, so trust the screen size when it is larger.
    const portrait = matchMedia('(orientation: portrait)').matches;
    const sh = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
    if (sh > h && sh - h < 140) h = sh;
  }
  document.documentElement.style.setProperty('--app-h', h + 'px');
  fitHead();
}
// Home's header is one line at 375 px with the iPhone's fonts, Story's button included (§24). Where the fonts are wider
// (or the text is larger) and it would wrap, the knight beside the name gives way first; if that isn't enough, it wraps.
let headStale = false; // resized while another module hid the header: fit it when Home's hub shows again
function fitHead() {
  const head = document.querySelector('.home-head'), top = (sel) => head.querySelector(sel).getBoundingClientRect().top;
  headStale = !!head.closest('[hidden]');
  if (headStale) return;
  const wraps = () => top('.tools') > top('.brand') + 8;
  head.classList.remove('tight');
  if (wraps()) { head.classList.add('tight'); if (wraps()) head.classList.remove('tight'); }
}
const safe = params.get('debugsafe'); // e.g. ?debugsafe=59,34 to preview notch/home-indicator insets off-device
if (safe) {
  const [t, b] = safe.split(',').map(Number);
  document.documentElement.style.setProperty('--sat', t + 'px');
  document.documentElement.style.setProperty('--sab', b + 'px');
}

// ---------------------------------------------------------------- state
const store = createStore();
// mode: what was started last ('solo', 'duo', 'puzzle', 'story' or 'course'): launch resumes it (§22, §24, §32). Choosing a
// module on Home doesn't change it (§37). names: two-player names (Player 1, Player 2); turn: the board turns to the player to move.
// Puzzles (§22): mode 'puzzle' is that Home tab (and what to resume at launch); pdiff and ptheme choose the next puzzle.
// Courses (§32): mode 'course' resumes the line in progress at launch (Home's Puzzles tab has Courses); course: the last one opened.
const settings = { sound: true, legal: true, theme: 'sage', flip: false, opp: 'pip', color: 'w', feedback: false, evalBar: false, takebacks: true, mode: 'solo', names: ['', ''], turn: true, pdiff: 'normal', ptheme: 'any', ...store.loadSettings() };
let game = null;          // persisted: { id, opp, color, chose, fen, moves[], result, hints, undos, startedAt, endedAt, feedback? }
                          // two-player (§21): { id, mode: 'duo', players: { w, b }, chose, fen, moves[], result, hints, undos, hintsBy, undosBy, ... }
                          // a puzzle (§22, saved in its own key): { id, mode: 'puzzle', color (the solver), fen, moves[], result, pz: {...} }
let pos = null;           // live Position
let sans = [];
let viewPly = null;       // null = live, else ply being reviewed
let selected = -1;
let legal = [];
let hint = null;
let hintBusy = false;
let thinking = false;
let engineToken = 0;
let readOnly = false;
let homeOpen = false;
let sheetOpen = null;
let lastFocus = null;
let promoPending = null;

// Pass-and-play (DECISIONS §21): two people on one phone. The computer never moves in a two-player game.
const duo = () => !!game && game.mode === 'duo';
const COLOUR = ['White', 'Black'];
const nameOf = (side) => (game.players && game.players['wb'[side]]) || COLOUR[side];
const cleanName = (t) => String(t || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 20);
// In a two-player game "the player" is whoever is to move.
const playerSide = () => (duo() ? pos.side : seatColour() === 'w' ? WHITE : BLACK);
const seatColour = () => (showing() ? endings.lines.find((l) => l.id === game.cs.line).fens[0].split(' ')[1] : game.color); // an example keeps its own colours, whichever you drill with
const startSide = () => (game.fen.split(' ')[1] === 'b' ? BLACK : WHITE);
const moverAt = (ply) => (startSide() + ply) & 1;
const moveNo = (i) => Math.floor((i + startSide()) / 2) + (parseInt(game.fen.split(' ')[5], 10) || 1); // ply index i's move number (a puzzle's FEN carries its own)
const isPlayerTurn = () => game && !game.result && pos.side === playerSide();
const opp = () => (coached() ? coachAs(game.plays) : opponentById(game.opp));
// Puzzles (DECISIONS §22) play on the game screen, but are saved in their own key: the game in progress stays saved.
// So do Story games (§24), played under club rules: no takebacks, no hints, no move feedback.
const puzzled = () => !!game && game.mode === 'puzzle';
const story = () => !!game && game.mode === 'story';
// A course's line (§32) plays the same way as a puzzle, in its own key: no engine, no undo, the opponent's moves from the line.
const coursed = () => !!game && game.mode === 'course';
const inPrinciple = () => coursed() && !!game.cs.plan;
const inEnding = () => coursed() && !!game.cs.ending;
const showing = () => inEnding() && game.cs.show !== undefined; // its plan or its example is on the board, over the game
const lesson = () => puzzled() || coursed();
// A game with the coach (DECISIONS.md#coach): normal rules, in its own key, with what she says about your moves.
const coached = () => !!game && game.mode === 'coach';
const saveKey = () => (puzzled() ? 'puzzle' : story() ? 'story-game' : coursed() ? 'course' : coached() ? 'coach-game' : 'game');
const historyKey = () => (coached() ? 'coach-history' : 'history');
// A game reopened from Records (DECISIONS.md#history): a copy from the 'history' key, flagged in memory, never saved.
const past = () => !!game?.past;
const aside = () => lesson() || story() || coached() || past(); // the normal game is in storage, not on screen

function persistSettings() { store.saveSettings(settings); }

function persist() {
  if (readOnly || !game || game.past) return false;
  if (coached()) game.s = coachScores();
  // A puzzle move still waiting for the engine's verdict isn't saved: after an interruption it's played again.
  const r = store.saveGame(judging ? { ...game, moves: game.moves.slice(0, -1) } : game, saveKey());
  if (r.reason === 'conflict') {
    const { game: current } = store.adoptGame(saveKey()); // adopt the newer state (and its revision)
    if (current) adoptFromTab(current);
    toast('Updated from another window');
  }
  else if (r.reason === 'newer-schema') goReadOnly();
  if (homeOpen) refreshResume(); // §25: a reply that lands while Home is open is on its card
  return !readOnly && r.reason !== 'conflict'; // false stops effects belonging to the rejected turn
}

function goReadOnly() {
  if (promoPending) cancelPromo();
  readOnly = true;
  cancelEngine();
  toast('A newer version is open elsewhere. Reload to continue.', 6000);
}

// ---------------------------------------------------------------- engine client
// One Stockfish worker and the requests it answers, one at a time (DECISIONS §33). A request no longer wanted is
// stopped with UCI's `stop`, not by killing the worker: a new one would fetch and compile its 1.8 MB again. Only a
// timeout or an error kills it, and the next request starts a fresh one.
class EngineClient {
  constructor() { this.worker = null; this.engine = null; this.seq = 0; this.pending = null; this.timer = 0; }
  start() {
    if (this.worker) return;
    const w = this.worker = new Worker(new URL('./stockfish/stockfish-19-lite-single.js', import.meta.url));
    const e = this.engine = new Engine((line) => w.postMessage(line));
    w.onmessage = (ev) => { if (typeof ev.data === 'string') e.line(ev.data); };
    w.onerror = (ev) => { ev.preventDefault?.(); this.fail('worker error'); };
  }
  search(payload, timeoutMs) {
    this.cancel();
    this.start();
    // The e2e tests read every request (window.__asks), can make judge requests go unanswered (window.__holdJudge) and
    // can start review searches late (window.__slowReview, ms), so a reply and a second move come before a verdict.
    let held = false, late = 0;
    if (navigator.webdriver) {
      (window.__asks ||= []).push({ game: payload.game, opts: payload.opts });
      held = !!(window.__holdJudge && payload.opts.judge); late = payload.opts.analyse ? window.__slowReview || 0 : 0;
    }
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      this.pending = { id, resolve, reject };
      this.timer = setTimeout(() => this.fail('timeout'), timeoutMs);
      const go = () => { if (this.pending?.id === id) this.engine.request(payload).then((r) => this.settle(id, r), (err) => this.settle(id, null, String(err && err.message || err))); };
      if (!held) { if (late) setTimeout(go, late); else go(); }
    });
  }
  settle(id, r, err) {
    if (!this.pending || this.pending.id !== id) return;
    clearTimeout(this.timer);
    const p = this.pending; this.pending = null;
    if (err) p.reject(err); else p.resolve(r);
  }
  kill() { if (this.worker) { this.worker.terminate(); this.worker = this.engine = null; } }
  cancel() {
    if (!this.pending) return;
    clearTimeout(this.timer);
    const p = this.pending; this.pending = null;
    this.engine.stop();
    p.reject('cancelled');
  }
  fail(msg) {
    if (!this.pending) return;
    clearTimeout(this.timer);
    const p = this.pending; this.pending = null;
    this.kill();
    p.reject(msg);
  }
}
const engine = new EngineClient();

function cancelEngine() {
  engineToken++;
  engine.cancel();
  reply = null;
  thinking = false;
  hintBusy = false;
}

let reply = null; // the coach's move, found and waiting for the verdict on yours
let engineHold = true; // released after the first paint, so launch work never competes with a search
function maybeEngineMove(retries = 2) {
  // Hidden tabs don't search; returning to the foreground (onVisible -> resync) restarts it.
  if (engineHold || readOnly || document.hidden || !game || duo() || lesson() || game.result || pos.side === playerSide() || stopped()) return;
  const token = ++engineToken, o = opp(), t0 = performance.now();
  const gid = game.id, ply = game.moves.length;
  thinking = true;
  renderStatus(); renderButtons();
  engine.search({ game: gid, fen: game.fen, moves: game.moves, opts: { level: o.level, style: o.style } }, 25000)
    .then((r) => {
      const up = token === engineToken && givesUp(o, game, r); // it resigns instead (DECISIONS.md#resigns), after a pause of its own
      const wait = Math.max(0, (up ? 1200 : thinkMs(r)) - (performance.now() - t0));
      setTimeout(function land(waited) {
        if (token !== engineToken || game.id !== gid || game.moves.length !== ply || game.result || duo() || lesson()) return;
        if (judgingFor(ply) && (waited !== true || homeOpen || document.hidden)) { // the coach speaks first, unless the verdict is very late; the analyst rests while the game is out of sight
          if (reply !== land) setTimeout(land, Math.max(0, LOOK.coach.patience - (performance.now() - t0)), true);
          reply = land;
          return;
        }
        reply = null;
        thinking = false;
        if (up) { resign(pos.side); return; }
        const m = r.move && pos.moveFromUci(r.move);
        if (m) applyMove(m);
      }, wait);
    })
    .catch((err) => {
      if (token !== engineToken) return;
      thinking = false;
      if (err !== 'cancelled' && retries > 0) setTimeout(() => maybeEngineMove(retries - 1), document.hidden ? 1000 : 200);
      else { renderStatus(); renderButtons(); }
    });
}

function requestHint() {
  if (puzzled()) { puzzleHint(); return; }
  if (coursed()) { courseHelp(); return; }
  if (story()) return; // club rules (§24)
  if (!isPlayerTurn() || viewPly !== null || hintBusy) return;
  if (hint) { announce(`Hint: ${hint.spoken}`); return; }
  const token = ++engineToken, gid = game.id, ply = game.moves.length;
  hintBusy = true;
  renderButtons();
  engine.search({ game: gid, fen: game.fen, moves: game.moves, opts: { hint: true } }, 20000)
    .then((r) => {
      if (token !== engineToken || game.id !== gid || game.moves.length !== ply) return;
      hintBusy = false;
      const m = r.move && pos.moveFromUci(r.move);
      if (m) {
        const san = pos.san(m);
        hint = { from: moveFrom(m), to: moveTo(m), spoken: spoken(san) };
        game.hints++;
        if (duo()) game.hintsBy[pos.side]++;
        if (!persist()) return;
        announce(`Hint: ${hint.spoken}`);
      }
      renderBoard(); renderButtons();
    })
    .catch(() => { if (token === engineToken) { hintBusy = false; renderButtons(); } });
}

// ---------------------------------------------------------------- move analysis: feedback and review (DECISIONS §18-20)
// A second worker (`analyst`, with its own engine memory) scores every position, one small search at a time, and each
// move gets its category as the scores arrive. With move feedback on it keeps up with the game as it's played;
// otherwise it starts when the game ends, and the review carries on from wherever feedback got to. It never touches
// the opponent's worker, so the opponent's strength and timing are unchanged. Undo drops the positions it took back;
// leaving the game pauses it.
// Per position i: evals (score for the side to move), best (the engine's move, UCI), better ({ san, from, to } of
// it), second (the next move's score), book; per move: info (moveInfo). With the game's moves, that's what classify() reads.
// lines: the engine's lines by position, for the coach; why: a review's reasons by move (seekWhy).
const analyst = new EngineClient();
let analysis = null, ratePly = 0; // ratePly: your move played this session, whose rating VoiceOver hears
let trying = null; // Try again (§28): { k, pos, best, played, bestSan, playedSan, sb, move, san, ok }, in memory only
const analysisOf = () => (analysis && game && analysis.gid === game.id ? analysis : null);
const reviewOf = () => (game && game.result ? analysisOf() : null);
const reviewDone = (a = reviewOf()) => !!a && a.evals.length > game.moves.length;
function stopAnalysis() {
  if (analysis) {
    if (analysis.early) engine.cancel();
    analysis.early = analysis.busy = false;
    analysis.seek = null;
    analysis.epoch++;
  }
  analyst.cancel();
}
function trimAnalysis() { // after undo: the scores for positions that no longer exist
  const a = analysisOf(), n = game.moves.length;
  stopAnalysis();
  if (a) { a.checked = {}; a.why = {}; a.ahead?.clear(); a.kept = false; } // Try again's checks: the game goes on, and may end differently
  if (!a) return;
  keepUpTo(a, coached() && !a.lines[n] ? n : n + 1); // the coach needs the engine's line for the move to come
}
function keepUpTo(a, k) { // scores for the first k positions
  if (a.evals.length <= k) return;
  for (const f of ['evals', 'best', 'better', 'second', 'book']) a[f].length = k;
  a.info.length = Math.min(a.info.length, game.moves.length);
}
const barGame = () => game?.evalBar === true && !story() && !duo() && !lesson();
function renderEvaluation() {
  const el = $('evaluation'), show = barGame() && !trying;
  const reviewing = !!game?.result && !lesson() && !trying && !demo;
  const ply = reviewing ? shownPly() : viewPly ?? game?.moves.length;
  const a = show || reviewing ? analysisOf() : null;
  const score = demo ? null : a?.evals[ply] ?? a?.ahead?.get(ply)?.score; // a line's positions have no score
  const e = score == null ? null : evaluation(score, moverAt(ply));
  const name = 'Evaluation: ' + (e?.description ?? (demo || a?.fails > 2 ? 'unavailable' : 'checking'));
  // In review the board already describes the position. Expose the score there only.
  const description = reviewing && e ? name : '';
  if ($('review-score').textContent !== description) $('review-score').textContent = description;
  if (!show && el.hidden) return;
  el.hidden = !show;
  document.documentElement.classList.toggle('with-eval', show);
  if (!show) return;
  el.dataset.ply = ply;
  el.dataset.label = e?.label ?? (demo || a?.fails > 2 ? '—' : '…');
  if (e) el.style.setProperty('--fill', e.fill * 100 + '%');
  else el.style.removeProperty('--fill');
  el.setAttribute('aria-label', name);
  el.setAttribute('aria-hidden', description ? 'true' : 'false');
}

function analyse() {
  if (engineHold || readOnly || document.hidden || homeOpen || !game || lesson() || !(game.result || ((game.feedback || barGame()) && !story()))) return;
  const a = analysisOf() || (analysis = { gid: game.id, evals: [], best: [], better: [], second: [], book: [], info: [], lines: {}, why: {}, busy: false, epoch: 0, fails: 0, checked: {} });
  const i = a.evals.length, n = game.moves.length;
  if (a.busy || a.fails > 2) return; // running, or given up
  if (game.result) verify(a);
  if (i > n) { seekWhy(); return; } // up to date
  // On resume or fast play, check the board first, then consume that answer in order.
  const jump = barGame() && !game.result && i < n && !a.ahead?.has(n);
  const target = jump ? n : i;
  const p = new Position(game.fen);
  for (let j = 0; j < i; j++) {
    const m = p.moveFromUci(game.moves[j]);
    if (j === i - 1) a.info[j] = moveInfo(p, m); // the move this score will label: the next one may not be played yet
    p.make(m);
  }
  const got = (r) => {
    const m = r.move && p.moveFromUci(r.move);
    a.evals.push(r.score); a.best.push(r.move); a.second.push(r.second ?? null); a.book.push(!!r.book);
    a.lines[i] = { pv: r.pv || [], alt: r.alt || null };
    a.better.push(m ? { san: p.san(m), from: moveFrom(m), to: moveTo(m) } : null);
    if (!i) { renderEvaluation(); if (sheetOpen === 'sheet-report') fillReport(); }
    if (i) { coachSays(i); showMark(i); reply?.(); }
    analyse();
  };
  if (!jump && a.ahead?.has(i)) {
    const result = a.ahead.get(i);
    a.ahead.delete(i);
    got(result);
    return;
  }
  // The final position needs no search: mate and the draws are exact.
  if (i === n && game.result && !['resign', 'agreed'].includes(game.result.reason)) { got({ score: game.result.reason === 'checkmate' ? -MATE : 0, move: null }); return; }
  const epoch = a.epoch, live = () => analysis === a && a.epoch === epoch;
  a.busy = true;
  // Its own memory: the game's searches were scored with the opponent's style.
  analyst.search({ game: a.gid + ':review', fen: game.fen, moves: game.moves.slice(0, target), opts: { analyse: true } }, 10000)
    .then((r) => {
      if (!live()) return;
      a.busy = false;
      if (!jump) return got(r);
      (a.ahead ??= new Map()).set(target, r);
      renderEvaluation();
      analyse();
    })
    .catch(() => {
      if (!live()) return;
      a.busy = false;
      a.fails++;
      renderEvaluation();
      if (a.fails > 2) { renderFeedback(); reply?.(); } // given up: no move is waiting any more (18 December rank 2)
      if (sheetOpen === 'sheet-report') fillReport();
      setTimeout(analyse, 1000);
    });
}
// The first confirmed retry should not wait for the last score. After play the opponent worker
// is free until a retry is offered. Keep the analyst's sequential scoring pass independent.
const ERRORS = ['mistake', 'miss', 'blunder'];
const ownMove = k => duo() || moverAt(k - 1) === playerSide();
const candidate = (a, k) => a.best[k - 1] && ownMove(k) && ERRORS.includes(markAt(k)?.kind);
function verify(a) {
  if (a.early || a.kept) return;
  const early = !reviewDone(a);
  if (early && (engine.pending || Object.values(a.checked).some(Boolean))) return;
  const k = 1 + sans.findIndex((_, j) => !(j + 1 in a.checked) && candidate(a, j + 1));
  if (!k) { if (!early) keepScores(a); return; }
  const best = a.best[k - 1], epoch = a.epoch;
  const done = (s) => {
    if (analysis !== a || a.epoch !== epoch) return;
    if (early) a.early = false;
    else a.busy = false;
    a.checked[k] = s && confirmed(s[0], s[1]) ? { best, sb: s[1] } : null;
    renderButtons();
    analyse();
  };
  if (early) a.early = true;
  else a.busy = true;
  const worker = early ? engine : analyst;
  worker.search({ game: a.gid + ':review', fen: game.fen, moves: game.moves.slice(0, k - 1), opts: { judge: [game.moves[k - 1], best] } }, 10000)
    .then((r) => done(r.scores), () => done(null));
}
const retryAt = (ply) => (!trying && ply && reviewOf()?.checked[ply]) || null;
// The finished check is kept with the game in 'history' (DECISIONS.md#history), so reopening it, here or after a
// relaunch, needs no second check. better and info aren't kept: scored() works them out again from the moves.
const sameMoves = (x, y) => x.length === y.length && x.every((u, i) => u === y[i]);
function keepScores(a) {
  if (a.kept) return;
  a.kept = true;
  const { id, moves } = game, key = historyKey(), e = store.loadRecords(key)[id], s = { evals: a.evals, best: a.best, second: a.second, book: a.book, checked: a.checked };
  if (!e || e.s || !sameMoves(e.g.moves, moves)) return; // not kept (finished before this release, or taken back), or already checked
  store.updateRecords((h) => { if (h[id] && sameMoves(h[id].g.moves, moves)) { h[id].s = s; if (coached()) h[id].g = keepable(game); } }, key, HISTORY);
}
function scored(s) {
  const a = { gid: game.id, evals: s.evals, best: s.best, second: s.second, book: s.book, better: [], info: [], lines: s.lines || {}, why: {}, busy: false, epoch: 0, fails: 0, checked: s.checked || {}, kept: true };
  const p = new Position(game.fen);
  s.best.forEach((b, i) => {
    const m = b && p.moveFromUci(b);
    a.better.push(m ? { san: p.san(m), from: moveFrom(m), to: moveTo(m) } : null);
    if (i < game.moves.length) { const mv = p.moveFromUci(game.moves[i]); a.info[i] = moveInfo(p, mv); p.make(mv); }
  });
  return a;
}

// Names and glyphs. Only the moves worth a second look get a glyph in the move list.
const KIND = {
  brilliant: ['Brilliant', '!!'], great: ['Great move', '!'], best: ['Best move', ''], excellent: ['Excellent', ''], good: ['Good', ''],
  book: ['Book move', ''], inaccuracy: ['Inaccuracy', '?!'], mistake: ['Mistake', '?'], miss: ['Missed chance', '×'], blunder: ['Blunder', '??'],
};
// Each category's icon: a symbol on the category's colour. Book, best, excellent and good are pictures (drawn here,
// on a 24-unit grid); the rest are their annotation glyphs. Decorative: the category's name is always beside it.
const PICTURE = {
  book: '<path d="M2.5 6.2c2.7-1.3 6.1-1.2 8.6.5v12.6c-2.5-1.5-5.9-1.6-8.6-.4zM21.5 6.2c-2.7-1.3-6.1-1.2-8.6.5v12.6c2.5-1.5 5.9-1.6 8.6-.4z"/>',
  best: '<path d="M12 2.8l2.6 6.1 6.6.5-5 4.3 1.6 6.5L12 16.7l-5.8 3.5 1.6-6.5-5-4.3 6.6-.5z"/>',
  excellent: '<path d="M3 10h3.6v10H3zM8.6 10l3.3-6.3c.4-.8 1.4-1.1 2.2-.7.9.5 1.3 1.6 1 2.6L14.3 9h4.9c1.3 0 2.2 1.2 2 2.4l-1.3 6.9c-.2 1-1 1.7-2 1.7H8.6z"/>',
  good: '<path d="M4.8 12.6l4.6 4.6 9.8-10" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
};
const kicon = (k) => `<i class="kdot k-${k}" aria-hidden="true"${PICTURE[k] ? `><svg viewBox="0 0 24 24">${PICTURE[k]}</svg>` : ` data-g="${KIND[k][1]}">`}</i>`;
const NAMES_BETTER = ['excellent', 'good', 'inaccuracy', 'mistake', 'miss', 'blunder']; // these show the engine's move
// The category of the move that reached `ply`: { kind, detail?, better? } (better: the engine's move, if it names one).
function markAt(ply) {
  const a = analysisOf();
  // During play only your own moves are rated, and only with move feedback on: the opponent's wait for the review.
  if (!a || ply < 1 || (!game.result && (!game.feedback || moverAt(ply - 1) !== playerSide()))) return null;
  a.moves = game.moves;
  const c = classify(a, ply);
  if (!c) return null;
  return { ...c, better: NAMES_BETTER.includes(c.kind) ? a.better[ply - 1] : null };
}
const keyMoments = () => sans.map((_, i) => i + 1).filter((k) => KEY.includes(markAt(k)?.kind));
const shownPly = () => viewPly ?? (game && game.result ? game.moves.length : 0); // the last move still shows its category
const bestOrBetter = (mk) => ['excellent', 'good'].includes(mk.kind) ? 'best' : 'better';
function plyText(ply) {
  const i = ply - 1, start = startSide(), mk = markAt(ply);
  return `Move ${moveNo(i)}, ${((i + start) & 1) === 0 ? 'white' : 'black'}: ${spoken(sans[i])}`
    + (mk ? `, ${KIND[mk.kind][0].toLowerCase()}${mk.detail ? `, ${mk.detail}` : ''}.${mk.better ? ` ${bestOrBetter(mk) === 'best' ? 'Best' : 'Better'} was ${spoken(mk.better.san)}.` : ''}` : '');
}
// The bubble is narrow on small phones, so an error with a detail shows just the detail: its glyph names the kind.
function caption(mk) {
  const [name] = KIND[mk.kind], d = mk.detail && (mk.kind === 'miss' ? `missed ${mk.detail}` : mk.detail);
  const head = !d ? name : NAMES_BETTER.includes(mk.kind) ? d[0].toUpperCase() + d.slice(1) : `${name}: ${d}`;
  return `${head}.${mk.better ? ` ${mk.better.san} was ${bestOrBetter(mk)}.` : ''}`;
}
const sanHtml = (ply) => { const mk = markAt(ply), g = mk && KIND[mk.kind][1]; return `<span>${sans[ply - 1]}${g ? `<b class="mk k-${mk.kind}">${g}</b>` : ''}</span>`; };
// Move feedback: a line of its own above the opponent rates your last move until you make the next one, and names
// the engine's move when yours wasn't it. Tapping the move shows the full caption and that move on the board.
let fbShown = '';
function renderFeedback() {
  if (puzzled()) { renderPuzzleLine(); return; }
  if (coursed()) { renderCourseLine(); return; }
  if (coached()) { renderCoach(); return; }
  let k = game.feedback && !story() && !game.result ? sans.length : 0;
  while (k && moverAt(k - 1) !== playerSide()) k--;
  const mk = k && markAt(k), i = k - 1, n = moveNo(i), white = ((i + startSide()) & 1) === 0, a = analysisOf();
  const num = `<i class="fb-n">${n}${white ? '.' : '…'} </i>`;
  // REVIEW.md 18 December rank 2: from the move until its verdict, the line names the move being checked, so a reply
  // that comes first never leaves it empty. A newer move takes the line; an earlier verdict then marks only its move
  // in the list. Nothing waits once the analyst has given up.
  const html = mk ? `<span class="k-${mk.kind}">${num}${sans[i]} ${kicon(mk.kind)}<b>${KIND[mk.kind][0]}</b></span>`
    + (mk.better ? `<span class="k-best">${mk.better.san} ${kicon('best')}<b>Best</b></span>` : '')
    : k && !(a && a.fails > 2) ? `<span class="fb-wait">${num}${sans[i]} · Checking…</span>` : '';
  if (html === fbShown) return;
  $('feedback').innerHTML = fbShown = html; // no fade-in: in WebKit it slowed the first tap after your move by ~100 ms
}
function showMark(ply) {
  const b = $('moves').querySelector(`[data-ply="${ply}"]`);
  if (b) { b.innerHTML = sanHtml(ply); b.setAttribute('aria-label', plyText(ply)); settleMoves(); } // in place: keeps focus; the mark is width, which would push the last move off the end
  // A score elsewhere on a finished line changes only the move list and key-moment shortcut.
  if (game.result && shownPly() !== ply) {
    if (KEY.includes(markAt(ply)?.kind)) $('next-mark').hidden = false;
  } else {
    renderButtons(); renderStatus();
    if (shownPly() === ply) renderArrow();
  }
  if (ply === ratePly && !game.result && !coached() && markAt(ply)) { ratePly = 0; announce(plyText(ply), true); } // the reply can land at the same moment
  if (sheetOpen === 'sheet-over') { fillMarks(); fillTakeaway(); }
  if (sheetOpen === 'sheet-report') fillReport();
}
// Why a flagged move was wrong (DECISIONS.md#review-why): Bea's proven reasons, for the move on screen in any finished
// game she didn't coach. { ply, uci, san, how, why, line }, or null while nothing is proven.
const whyPly = () => (trying ? trying.k : shownPly());
const whyAt = (k) => reviewOf()?.why[k] || null;
// Its two lines are always searched for on a cleared memory, even when the check has just had some: the same search gives
// the same reason the first time and whenever the game is opened again. A line counts only if it starts with the move on record.
let whySearch = 0;
function seekWhy() {
  const a = reviewOf(), k = whyPly();
  if (!a) return;
  if (a.seek && a.seek.k !== k) { a.seek = null; analyst.cancel(); } // stepped away
  if (a.seek || a.busy || !reviewDone(a) || engineHold || readOnly || document.hidden || homeOpen || coached() || k in a.why) return;
  const kind = markAt(k)?.kind;
  if (!BAD.includes(kind)) return;
  const seek = a.seek = { k }, live = () => analysis === a && a.seek === seek;
  const line = async (i) => {
    const b = a.best[i];
    if (!b || !live()) return [];
    const r = await analyst.search({ game: `${a.gid}:why${++whySearch}`, fen: game.fen, moves: game.moves.slice(0, i), opts: { analyse: true } }, 10000);
    return r.pv?.[0] === b ? r.pv : [b];
  };
  (async () => {
    const best = await line(k - 1), reply = await line(k);
    if (!live()) return;
    const p = gamePosition(k - 1), uci = game.moves[k - 1], n = explain(p, { move: uci, kind, before: a.evals[k - 1], now: a.evals[k], best, reply });
    a.why[k] = n?.sort === 'reason' ? { ply: k, uci, san: sans[k - 1], how: n.how, why: neutral(n.why, p.side), line: n.line } : null;
    renderStatus();
    if (a.why[k] && !trying && !demo) announce(saySans(a.why[k].why), true);
  })().catch(() => {}).finally(() => { if (a.seek === seek) a.seek = null; }); // cancelled, or no answer: asked again when it's next on screen
}
const accuracies = () => accuracy(reviewOf().evals, startSide() === WHITE); // [white, black]
const pct = (x) => (x == null ? '–' : `${x.toFixed(1)}%`);
function fillMarks() {
  const a = reviewOf();
  if (readOnly || (a && a.fails > 2)) { $('over-marks').textContent = ''; return; }
  if (!reviewDone(a)) {
    const percent = Math.floor(100 * (a?.evals.length ?? 0) / (sans.length + 1));
    $('over-marks').textContent = `Checking the game for key moments… ${percent}%`;
    return;
  }
  const acc = accuracies();
  $('over-marks').textContent = duo() ? `Accuracy: ${nameOf(WHITE)} ${pct(acc[WHITE])}, ${nameOf(BLACK)} ${pct(acc[BLACK])}.`
    : `Accuracy: you ${pct(acc[playerSide()])}, ${opp().name} ${pct(acc[playerSide() ^ 1])}.`;
}
// Keep the result card and the partial report free of estimates.
function fillGameRating(scores, me) {
  const section = $('game-rating');
  section.hidden = !scores;
  if (!scores) return;
  const list = section.querySelector('dl'), note = section.querySelector('p');
  list.replaceChildren();
  const { ranges, reason } = gameRating(game, scores);
  if (reason) { note.textContent = reason; return; }
  for (const side of [me, me ^ 1]) {
    const name = document.createElement('dt'), value = document.createElement('dd');
    name.textContent = $(side === me ? 'report-me' : 'report-opp').textContent;
    value.textContent = ranges[side]?.join(' to ') ?? 'Too few decisions';
    list.append(name, value);
  }
  note.textContent = 'In testing, 106 of 134 human ratings fell within their range. Results were less reliable at the extremes.' +
    (duo() ? '' : ' Computer play may differ.');
}

// The game report: accuracy and how many moves of each kind, per side. Fills in as the analysis runs.
function fillReport() {
  const a = reviewOf(), me = duo() ? WHITE : playerSide(), done = reviewDone(a), acc = done ? accuracies() : [null, null]; // two players: White, then Black
  const counts = [{}, {}];
  for (let k = 1; k <= sans.length; k++) {
    const kind = markAt(k)?.kind, side = counts[moverAt(k - 1)];
    if (kind) side[kind] = (side[kind] || 0) + 1;
  }
  // REVIEW.md 2026-12 design rank 6: a count is only a result for moves that have been checked. None checked: "not
  // checked", never 0. Some: the status says how far the counts reach.
  const n = sans.length, failed = readOnly || (a && a.fails > 2), checked = done ? n : a ? Math.max(0, Math.min(a.evals.length - 1, n)) : 0;
  const unknown = '<span aria-hidden="true">–</span><span class="sr-only">not checked</span>';
  const count = (kind, side) => (checked ? counts[side][kind] || 0 : unknown);
  const ys = (a?.evals ?? []).map((score, i) => 3 + 94 * evaluation(score, moverAt(i)).y);
  $('trace').setAttribute('points', ys.map((y, i) => (1000 * i / (n || 1)) + ',' + y).join(' '));
  const traced = ys.length > 1; // the plot's hint and baseline only once there's a line to read
  $('graph').classList.toggle('bare', !traced);
  $('graph-help').textContent = traced ? 'White above · Black below · Tap to review' : failed ? 'No evaluation for this game' : 'The evaluation draws here as moves are checked';
  $('report-me').textContent = duo() ? nameOf(WHITE) : 'You';
  $('report-opp').textContent = duo() ? nameOf(BLACK) : opp().name;
  fillGameRating(done && !failed ? a : null, me);
  const reach = `The counts cover moves 1–${checked}.`;
  $('report-status').textContent = failed ? (checked && checked < n ? `The game couldn't be fully checked. ${reach} Try again later.` : 'The game couldn\'t be checked. Try again later.')
    : !done ? `Checking move ${checked + 1} of ${n}…${checked ? ` ${reach}` : ''}`
      : 'Accuracy is how close each side\'s moves came to the engine\'s, out of 100.';
  const score = (side) => (done && !failed ? pct(acc[side]).replace('%', '') : failed ? unknown : '<span aria-hidden="true">…</span><span class="sr-only">checking</span>');
  $('report-rows').innerHTML = `<tr class="acc"><th scope="row">Accuracy</th><td>${score(me)}</td><td>${score(me ^ 1)}</td></tr>`
    + CATEGORIES.map((k) => `<tr><th scope="row">${kicon(k)}${KIND[k][0]}</th><td>${count(k, me)}</td><td>${count(k, me ^ 1)}</td></tr>`).join('');
  // The plot's biggest swing, named: the key moment where the line moves most (W62). Nothing new is analysed.
  let swing = 0, at = 0;
  if (done && !failed) for (const k of keyMoments()) { const d = Math.abs(ys[k] - ys[k - 1]); if (d > swing) { swing = d; at = k; } }
  const sw = $('graph-key'), mk = at && markAt(at), by = at && moverAt(at - 1), white = at && ((at - 1 + startSide()) & 1) === 0;
  sw.hidden = !mk;
  if (mk) { // the move stays in one piece ("2…Qg5"), whatever wraps
    const ref = document.createElement('span'); ref.className = 'nowrap'; ref.textContent = `${moveNo(at - 1)}${white ? '.' : '…'}${sans[at - 1]}`;
    sw.replaceChildren('Biggest swing: ', ref, `, ${duo() ? `${nameOf(by)}’s` : by === me ? 'your' : `${opp().name}’s`} ${KIND[mk.kind][0].toLowerCase()}`);
  }
  // Transpositions can reach a line taught in a course named for a different opening.
  const match = game.fen === START_FEN && findCourse(game.moves, 30, duo() ? null : game.color);
  const c = match && courseById(match.course), line = c && lineById(c, match.line);
  const link = $('report-course');
  link.hidden = !line;
  if (!line) return;
  const side = duo() || game.color !== lineSide(c, line) || line.side ? ` (for ${sideName(c, line)})` : '';
  const action = `Open the ${c.name} course${side}`;
  $('report-course-name').textContent = line.name;
  $('report-course-sub').textContent = action;
  link.dataset.course = c.id; link.dataset.line = line.id;
  link.setAttribute('aria-label', `Course line: ${line.name}. ${action}.`);
}
function startReview() { // your first key moment, else the game's first, else the first move
  closeSheet(false);
  const k = keyMoments(), first = (duo() ? undefined : k.find((x) => moverAt(x - 1) === playerSide())) ?? k[0] ?? (sans.length ? 1 : null);
  if (first) setView(first);
}
function nextKeyMoment() {
  const k = keyMoments();
  if (!k.length) return;
  const ply = k.find((x) => x > (viewPly ?? 0)) ?? k[0];
  setView(ply);
  if (viewPly === null) announce(plyText(ply)); // the last move: the live position
}

// Try again (DECISIONS §28): at one of your mistakes that stands, the board goes back to the position before it and you
// look for a better move. The engine's move is right and the move you played is wrong at once; any other is judged as a
// puzzle's alternative is (§22), against the engine's move. A wrong move is taken back; a right one stays. Nothing is
// saved: not the game, not the puzzle rating or history, not the records.
// REVIEW.md 18 December rank 1: the practice board is labelled apart from the game strip, a right move says what it
// stops when the rules can show it, and the recorded punishment replays only from the position the game reached.
const plyRef = (i, san) => `${moveNo(i)}${((i + startSide()) & 1) === 0 ? '.' : '…'}${san}`;
function tryLabel(t, say) { // say: spoken, for the announcement
  const ref = (i, san) => (say ? `move ${moveNo(i)}, ${say(san)}` : plyRef(i, san));
  if (t.shown) return `${say ? 'From the game' : 'Game'} · ${ref(t.k - 1, t.playedSan)}${say ? ', then' : ''} ${ref(t.k, t.pun.san)}`;
  if (!t.move && mine) return `Practice ${mine.at + 1} of ${mine.list.length} · unrated`;
  return `Practice · ${t.move ? ref(t.k - 1, t.san) : `${COLOUR[t.pos.side]} to move`}`;
}
function tryLine(t, say = (x) => x) {
  if (t.shown) {
    const n = mateAfter(t.pun.score);
    const by = COLOUR[t.pun.piece >> 3], san = say(t.pun.san);
    return `After ${say(t.playedSan)}, ${n === 1 ? `${by} mates with ${san}` : n ? `${san} starts mate in ${n}` : `${san} is ${by}'s best reply`}.`;
  }
  if (!t.move) { const n = mateAfter(t.sb); return n && n <= MATE_IN ? `Find mate in ${n}.` : `Find a better move than ${say(t.playedSan)}.`; }
  if (t.ok === undefined) return `Checking ${say(t.san)}…`;
  if (t.ok) {
    const n = mateAfter(t.sb);
    if (n && t.move === t.best) return `That's it: ${n === 1 ? 'checkmate' : `mate in ${n}`}.`;
    const why = t.why ? ` ${t.why.text(say)}` : '';
    return t.move === t.best ? `${why ? "That's it." : `${say(t.san)}: that's it.`}${why}` : `${say(t.san)} works too${why ? '.' : `, as good as ${say(t.bestSan)}.`}${why}`; // with a reason, the shorter form keeps the bubble in its panel
  }
  return t.move === t.played ? `${say(t.san)} is the move from the game. Try again.` : `Not ${say(t.san)}. Try again.`;
}
// The engine's reply to the played move, from the record: its best move and score at the next position. None at the
// game's last move or before that position was scored.
function punishment(k) {
  const a = reviewOf(), uci = a?.best[k], score = a?.evals[k];
  if (!uci || score == null) return null;
  const p = gamePosition(k), m = p.moveFromUci(uci);
  return m ? { uci, san: p.san(m), from: moveFrom(m), to: moveTo(m), piece: p.board[moveFrom(m)], score } : null;
}
const gamePosition = (ply) => { const p = new Position(game.fen); for (let i = 0; i < ply; i++) p.make(p.moveFromUci(game.moves[i])); return p; };
// What a right move stops, only as far as the rules show it: the punishment must no longer be legal. A slider's path
// through the square just played is a block; taking the punishing piece removes it. Otherwise say nothing.
function whyNot(t, m) {
  const P = t.pun, p = t.pos;
  if (!P || p.legalMoves().some((x) => moveFrom(x) === P.from && moveTo(x) === P.to)) return null;
  const to = moveTo(m), name = PIECE_NAMES[P.piece & 7], bare = P.san.replace(/[+#]$/, '');
  if (to === P.from) return { text: () => `It takes the ${name} on ${sqName(P.from)}.` };
  const dx = (P.to & 7) - (P.from & 7), dy = (P.to >> 4) - (P.from >> 4), step = Math.sign(dy) * 16 + Math.sign(dx);
  if ([3, 4, 5].includes(P.piece & 7) && (!dx || !dy || Math.abs(dx) === Math.abs(dy))) {
    for (let s = P.from + step; s !== P.to; s += step) {
      if (s === to) return { ray: true, text: () => `It blocks the ${name}'s path to ${sqName(P.to)}.` };
    }
  }
  return { text: (say) => `${say(bare)} is no longer possible.` };
}
// The mate, once you've found its first move: what Show mate plays then.
const foundMate = () => { const n = trying?.ok && trying.move === trying.best && (coached() ? game.said[trying.k] : whyAt(trying.k)); return n && n.how === 'missed-mate' && n.line.moves.length > 1 ? n : null; };
function startTry() { // during a try, it starts that one over (and the key keeps its focus)
  const k = trying ? trying.k : viewPly;
  if (!trying && !retryAt(k)) return;
  setView(k - 1); // ends a try in progress
  const v = retryAt(k);
  trying = { k, pos: displayPosition(), best: v.best, played: game.moves[k - 1], bestSan: reviewOf().better[k - 1].san, playedSan: sans[k - 1], sb: v.sb, move: null, pun: punishment(k) };
  computeLegal(); renderArrow(); renderStatus(); renderButtons(); seekWhy();
  if (mine) renderMoves(); // the set keeps the game's continuation out of sight until you leave the try
  announce(`${mine ? `Practice, unrated, ${mine.at + 1} of ${mine.list.length}.` : 'Try again.'} ${COLOUR[trying.pos.side]} to move. ${tryLine(trying, spoken)}`);
}
// From your games (REVIEW.md 18 December rank 3): up to three recent mistakes of your own that Try again's deeper check
// confirmed, one per game (its biggest drop), from finished computer and Story games whose check is complete. Worked
// out from 'history' each time, kept in memory only, and practised with Try again on a reopened copy: unrated, unsaved.
const MINE = 3;
let mine = null; // { list: [{ id, k, g }], at } while practising the set
function ownMistakes() {
  const out = [], h = store.loadRecords('history');
  for (const [id, e] of Object.entries(h).sort((x, y) => y[1].at - x[1].at)) {
    if (out.length === MINE) break;
    const g = e.g, s = e.s;
    if (!s?.checked || g.mode === 'duo') continue; // no complete check yet; two players: whose mistake isn't known
    const start = g.fen?.split(' ')[1] === 'b' ? 1 : 0, me = g.color === 'b' ? 1 : 0;
    let at = 0, drop = -Infinity;
    for (const [key, v] of Object.entries(s.checked)) {
      const k = +key;
      if (!v || ((start + k - 1) & 1) !== me) continue;
      const d = winChance(s.evals[k - 1]) + winChance(s.evals[k]);
      if (d > drop) { drop = d; at = k; }
    }
    if (at) out.push({ id, k: at, g });
  }
  return out;
}
function openMine(i) {
  const list = mine?.list ?? ownMistakes(), e = list[i], h = e && store.loadRecords('history')[e.id];
  if (!h?.s) { mine = null; if (homeOpen) renderPuzzleHome(); else openHome(true, 'puzzle'); return; } // gone since the list was drawn (another tab's games pushed it out): back to Puzzles, the row redrawn
  const go = () => {
    mine = { list, at: i };
    adopt({ ...h.g, past: true });
    setView(e.k);
    startTry();
  };
  closeSub(false);
  if (homeOpen) closeHome(go); else go();
}
// Show mate: the board goes to the position the game reached, then the recorded reply plays. Nothing is saved.
function showPunishment() {
  const t = trying, P = t?.pun;
  if (!P || t.shown) return;
  Object.assign(t, { shown: true, ok: undefined, why: null, move: t.played, pos: gamePosition(t.k) });
  ptint = null; selected = -1;
  computeLegal(); renderBoard(); renderArrow(); renderStatus(); renderButtons();
  setTimeout(() => {
    if (trying !== t) return; // left, or started over
    const m = t.pos.moveFromUci(P.uci);
    t.pos.make(m); t.move = P.uci;
    const land = renderBoard({ animate: true, move: m });
    renderStatus();
    later(land, () => { if (trying === t) sound.move(P.san); });
    announce(`${tryLabel(t, spoken)}. ${tryLine(t, spoken)}`);
  }, PZ.takeback / 2);
}
function attempt(m, dropped) {
  const t = trying, p = t.pos, san = p.san(m), uci = p.uci(m), to = moveTo(m), t0 = performance.now();
  p.make(m);
  Object.assign(t, { move: uci, san, ok: undefined, why: null });
  selected = -1; hint = null;
  computeLegal();
  const land = renderBoard({ animate: !dropped, move: m, dropped });
  renderStatus(); renderButtons();
  later(land, () => { if (trying === t) sound.move(san); });
  const verdict = (ok) => {
    if (trying !== t || t.move !== uci) return; // left, or stale
    t.ok = ok; ptint = { sq: to, ok };
    t.why = ok && !mateAfter(t.sb) ? whyNot(t, m) : null; // a mate is its own reason
    renderBoard(); renderStatus(); renderButtons();
    const wait = Math.max(0, land - (performance.now() - t0));
    later(wait, () => { if (trying !== t) return; if (!ok) sound.error(true); });
    announce(tryLine(t, spoken));
    if (!ok) setTimeout(() => { if (trying === t && t.move === uci) { p.unmake(); t.move = null; ptint = null; computeLegal(); renderBoard({ animate: true }); renderStatus(); renderButtons(); } }, wait + PZ.takeback);
  };
  if (uci === t.best || uci === t.played) { verdict(uci === t.best); return; }
  engine.search({ game: game.id + ':judge', fen: game.fen, moves: game.moves.slice(0, t.k - 1), opts: { judge: [uci, t.best] } }, 6000)
    .then((r) => verdict(asGood(r.scores[0], r.scores[1])), (e) => { if (e !== 'cancelled') verdict(false); }); // no verdict in time: not accepted, as in puzzles
}

// ---------------------------------------------------------------- the coach (DECISIONS.md#coach)
// A coached game is a game with mode 'coach': plays (the opponent whose setting she uses), hi (her first words), said (by
// ply: what she made of your move, words and all), slips (notes on moves you took back), stop (the ply she is waiting at)
// and s (the scores so far). A note: { ply, fen (before the move), uci, san, kind, before, now, sort, how, why, hint,
// better, habit, line, arrows, open }, open: the full reason has been shown. The analyst scores; explain.js words.
let demo = null;      // Show me: { n, pos, sans, last, timer }, in memory only
let coachWords = '';  // what VoiceOver hears of her verdict, joined to the announcement of her reply
const stopped = () => coached() && !game.result && !!game.stop && game.stop === game.moves.length;
// Her reply waits while your move has no verdict yet, unless the analyst has given up.
const judgingFor = (ply) => coached() && ply > 0 && ownMove(ply) && !game.said[ply] && !(analysisOf()?.fails > 2);
const keepable = (g) => ({ ...g, s: undefined }); // in 'coach-history' the scores sit beside the game
function coachScores() { // saved with the game: every score, and the engine's lines for the last two positions
  const a = analysisOf(), n = a?.evals.length;
  return a ? { evals: a.evals, best: a.best, second: a.second, book: a.book, checked: a.checked, lines: Object.fromEntries([n - 2, n - 1].filter((i) => a.lines[i]).map((i) => [i, a.lines[i]])) } : game.s;
}
function coachSays(k) { // position k has just been scored, so the move that reached it has a verdict
  if (!coached() || past() || !ownMove(k) || game.said[k]) return;
  const a = analysisOf(), mk = markAt(k);
  if (!mk) return;
  const p = gamePosition(k - 1), fen = p.fen(), move = game.moves[k - 1], before = a.evals[k - 1], now = a.evals[k];
  const n = { ply: k, fen, uci: move, san: sans[k - 1], kind: mk.kind, before, now,
    ...explain(p, { move, kind: mk.kind, before, now, best: a.lines[k - 1]?.pv, reply: a.lines[k]?.pv, alt: a.lines[k - 1]?.alt }) };
  const slip = slipAt(fen), live = !game.result && game.moves.length === k, after = gamePosition(k);
  if (game.focus && answers(n, game.focus.group)) n.why += ' That’s what we’re working on.';
  if (slip && !BAD.includes(n.kind) && n.now < slip.now) n.why = `Better than ${slip.san}.${n.why ? ` ${n.why}` : ''}`;
  game.said[k] = n;
  if (live && stops(n, !!slip, workingOn(n))) { game.stop = k; cancelEngine(); }
  else if (live) { // a win that stands still (DECISIONS.md#endings), each level once since the last capture or pawn move
    const told = Object.values(game.said).filter((x) => x.still && x.ply > k - after.half).map((x) => x.still.level);
    const still = standing(after, playerSide(), -now, Math.max(0, ...told));
    if (still) n.still = still;
  }
  if (!persist()) return;
  const words = `${KIND[n.kind][0]}. ${stopped() ? `${hintsOf(n)[0]} Bea is waiting. Take back, show me, or play on.` : saySans(wordsOf(n)[0] || '')}`.trim();
  if (live && !stopped()) coachWords = words; else announce(words, true);
}
const saySans = (t) => t.replace(/(?<![\w-])(?:O-O(?:-O)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?)[+#]?(?![\w-])/g, (m) => (/^[a-h][1-8]$/.test(m) ? m : spoken(m)));
// The words for the panel, longest first; it shows the first that fits.
const sentences = (t) => t.split(/(?<=\.) (?=[A-Z])/).map((_, i, all) => all.slice(0, all.length - i).join(' ')); // the whole, then without its last sentence, and so on
const wordsOf = (n) => (n.still ? [n.why && `${n.still.text} ${n.why}`, ...sentences(n.still.text)] : n.why ? [n.better && `${n.why} ${n.better}`, ...sentences(n.why), n.hint] : []).filter(Boolean); // whole sentences only
const workingOn = (n) => !!game.focus && groupOf(n) === game.focus.group; // the habit this game is for (DECISIONS.md#habits)
const hintsOf = (n) => [workingOn(n) && `This is what we’re working on. ${n.hint}`, n.hint].filter(Boolean);
function helloOf(g) { // what the games show is never cut to half of it: 'not once' stays with what it was
  const claim = g.eased ? 'not once.' : g.focus && GROUPS[g.focus.group].did, all = sentences(g.hi || '');
  return claim ? [...all.filter((t) => t.includes(claim)), brief(g)] : all;
}
const yourPly = () => { let k = viewPly ?? game.moves.length; if (viewPly === null) while (k && !ownMove(k)) k--; return k; };
const shownNote = () => game.said[yourPly()] || null;
const slipAt = (fen, uci) => game.slips.findLast((s) => s.fen === fen && (!uci || s.uci === uci));
const retrying = () => (!game.result && viewPly === null && game.slips.length && isPlayerTurn() && slipAt(pos.fen())) || null;
// The last thing she told you to practise in this game, or else what you're working on, for a move that needs no words.
function inMind(k) {
  const me = playerSide();
  if (alone(pos, me)) return method(pos, me); // she has only a king: how to finish, not what else to take
  for (let i = k; i > 0; i--) { const n = game.said[i]; if (n && BAD.includes(n.kind) && n.sort !== 'none') return HABITS[n.habit]; }
  return HABITS[game.slips.at(-1)?.habit] || HABITS[game.focus?.habit] || '';
}
let coachShown = '';
function renderCoach() {
  const k = yourPly(), n = shownNote(), hold = stopped() && viewPly === null, again = !hold && !trying && retrying(), a = analysisOf();
  const verdict = (san, kind) => `<span class="k-${kind}">${san} ${kicon(kind)}<b>${KIND[kind][0]}</b></span>`;
  let head = '', text = [], dim = false;
  if (trying && !demo) { head = esc(tryLabel(trying)); text = [tryLine(trying)]; }
  else if (demo) { head = `${demo.n.line.after ? 'After' : 'Instead of'} ${demo.n.san}: ${demo.sans.join(' ')}`; text = wordsOf(demo.n); }
  else if (again) { head = 'Have another look'; text = [again.hint]; }
  else if (viewPly !== null && viewPly > 0 && !ownMove(viewPly)) { const mk = markAt(viewPly); head = mk ? verdict(sans[viewPly - 1], mk.kind) : `Bea played ${sans[viewPly - 1]}`; text = mk ? [caption(mk)] : []; }
  else if (n) {
    head = verdict(n.san, n.kind);
    text = hold && !n.open ? hintsOf(n) : wordsOf(n);
    if (!text.length && viewPly === null && !game.result) { const m = inMind(k); if (m) { text = [`Keep in mind: ${m[0].toLowerCase()}${m.slice(1)}`]; dim = true; } }
  }
  else if (viewPly === null && k && !game.result && !(a && a.fails > 2)) { head = `${sans[k - 1]} · Looking…`; dim = true; }
  else if (viewPly === null && !game.result) text = k ? ['I couldn’t check that one, so I’ll play on.'] : helloOf(game);
  const line = !!(demo || (!trying && !again && n?.why && n.line?.moves.length));
  const keys = { back: hold, show: line, go: hold || (!!demo && !trying), games: !k && viewPly === null && !game.result && !!(game.focus || game.eased), more: !!(n?.still || n?.why && (BAD.includes(n.kind) || line)) && !(hold && !n.open) && !trying && !again };
  const key = JSON.stringify([head, text, dim, keys]);
  if (key === coachShown) return;
  coachShown = key;
  for (const [id, on] of Object.entries(keys)) $(`coach-${id}`).hidden = !on;
  $('coach-show').textContent = demo ? 'Again' : 'Show me';
  $('coach-go').textContent = hold ? 'Play on' : 'Back to game';
  $('coach-head').innerHTML = head;
  const el = $('coach-text');
  el.classList.toggle('dim', dim);
  for (const t of text.length ? text : ['']) { el.textContent = t; if (el.scrollHeight <= el.clientHeight + 1) break; } // the first that fits; the last is cut short, and More has it whole
}
const coachArrow = () => { // her answer to the move she is waiting at, once its reason has been shown
  const n = stopped() && viewPly === null && !demo && game.said[game.stop];
  return n && n.open && n.line?.after && n.arrows?.[0] ? { from: n.arrows[0][0], to: n.arrows[0][1] } : null;
};
function openUp() { const n = stopped() && game.said[game.stop]; if (n && !n.open) { n.open = true; persist(); } }
function coachBack() {
  if (!stopped()) return;
  const from = moveFrom(gamePosition(game.stop - 1).moveFromUci(game.moves[game.stop - 1]));
  undo();
  sqEls[visIndex(from)].focus({ preventScroll: true });
}
function playOn() {
  if (!stopped()) return;
  endDemo(false);
  openUp();
  game.stop = null;
  if (!persist()) return;
  coachWords = saySans(wordsOf(shownNote())[0] || '');
  renderBoard({ animate: true }); renderCaptures(); renderStatus(); renderButtons();
  $('coach-more').focus({ preventScroll: true });
  maybeEngineMove();
}
function keepSlip() { // the move about to be taken back, if it was a slip: what was wrong with it stays
  game.stop = null;
  coachWords = '';
  let k = game.moves.length;
  while (k && !ownMove(k)) k--;
  const n = game.said[k];
  if (!n || !BAD.includes(n.kind)) return null;
  if (!slipAt(n.fen, n.uci)) game.slips.push({ ...n, back: true });
  return n;
}
// Show me: the moves that show the reason, on the board, from the position they start in. The game is untouched.
function showLine() {
  const n = demo ? demo.n : trying ? foundMate() : coached() ? shownNote() : whyAt(whyPly());
  if (!n?.line?.moves.length) return;
  openUp();
  endDemo(false);
  const d = demo = { n, pos: gamePosition(n.line.after ? n.ply : n.ply - 1), sans: [], last: n.line.after ? n.uci : null, timer: 0 };
  selected = -1; hint = null;
  const draw = (opts) => { computeLegal(); const land = renderBoard(opts); renderCaptures(); renderStatus(); renderButtons(); return land; };
  draw({ animate: true });
  if (trying || !coached()) $('return-live').focus({ preventScroll: true }); // the key that was tapped has gone
  const step = () => {
    if (demo !== d) return;
    const uci = n.line.moves[d.sans.length], m = d.pos.moveFromUci(uci), san = d.pos.san(m);
    d.pos.make(m); d.sans.push(san); d.last = uci;
    later(draw({ animate: true, move: m }), () => { if (demo === d) sound.move(san); });
    if (d.sans.length < n.line.moves.length) d.timer = setTimeout(step, LOOK.coach.step);
    else announce(`${n.line.after ? 'After' : 'Instead of'} ${spoken(n.san)}: ${d.sans.map(spoken).join(', ')}. ${saySans(wordsOf(n)[0])}`);
  };
  d.timer = setTimeout(step, LOOK.coach.step);
}
function endDemo(draw = true) {
  if (!demo) return;
  clearTimeout(demo.timer);
  demo = null;
  if (!draw) return;
  computeLegal(); renderBoard({ animate: true }); renderCaptures(); renderStatus(); renderButtons();
}
function fillCoachSheet() {
  const n = demo ? demo.n : shownNote();
  if (!n) return;
  const p = gamePosition(n.line?.after ? n.ply : n.ply - 1), line = [];
  for (const u of n.line?.moves || []) { const m = p.moveFromUci(u); line.push(p.san(m)); p.make(m); }
  $('coach-title').innerHTML = `${n.san} ${kicon(n.kind)}${KIND[n.kind][0]}`;
  $('coach-body').innerHTML = [n.still?.text, n.why, n.better, line.length > 1 && `${n.line.after ? 'After' : 'Instead of'} ${n.san}: ${line.join(' ')}`, HABITS[n.habit] && `To practise: ${HABITS[n.habit]}`,
    workingOn(n) && `In ${game.focus.in} of the ${game.focus.of} games before this one, ${GROUPS[game.focus.group].did}.`]
    .filter(Boolean).map((t) => `<p>${esc(t)}</p>`).join('');
  $('coach-sheet-show').hidden = !line.length;
}
// The result card: one thing to work on, one done well, one next step (coach.js). Filled again as the last moves are scored.
let nextGo = null;
function nextStepGo() { nextGo?.(); }
function fillTakeaway() {
  if (!coached()) return;
  const notes = [...game.slips, ...Object.values(game.said)], { slips, work, well } = takeaway(notes), a = analysisOf();
  const ref = (n) => `${plyRef(n.ply - 1, n.san)}${n.back ? ' (taken back)' : ''}`, own = sans.filter((_, i) => ownMove(i + 1)).length;
  const all = Object.keys(game.said).length >= own;
  $('over-work').innerHTML = work ? `<b>Work on:</b> ${esc(HABITS[work.habit])} <small>${esc(work.notes.slice(0, 3).map(ref).join(', '))}</small>`
    : slips ? 'The slips in this game weren’t clear-cut, so there’s no one thing to point to.'
      : all && own ? 'Nothing to fix in this one: no inaccuracies, mistakes or blunders.' : a && a.fails > 2 ? 'I couldn’t check this game.' : 'Still looking at your last moves…';
  const f = game.focus, again = f && notes.filter((n) => groupOf(n) === f.group).length;
  $('over-focus').innerHTML = f && (again || all) ? `<b>Our focus:</b> ${GROUPS[f.group].name.toLowerCase()}, ${again ? ['', 'once', 'twice'][again] || `${again} times` : 'not once'} this game.` : '';
  $('over-focus').hidden = !$('over-focus').innerHTML;
  $('over-well').innerHTML = well ? `<b>Done well:</b> ${esc(well.why.replace(/^(?:Good|Well spotted): (.)/, (_, c) => c.toUpperCase()))} <small>${esc(ref(well))}</small>` : '';
  $('over-well').hidden = !well;
  const theme = work && THEME[work.habit], on = work && work.notes.find((n) => !n.back);
  $('over-next').hidden = !theme && !on;
  if (theme) {
    $('over-next-name').textContent = `Practise it: ${PRACTICE[theme][0]} puzzles`; $('over-next-sub').textContent = 'Opens Puzzles with that theme';
    nextGo = () => { settings.ptheme = theme; persistSettings(); openHome(true, 'puzzle'); };
  } else if (on) {
    $('over-next-name').textContent = `Look at ${ref(on)} again`; $('over-next-sub').textContent = 'Then use Try again to find a better move';
    nextGo = () => { closeSheet(false); setView(on.ply); };
  }
}
// What keeps coming up (DECISIONS.md#habits): worked out from the finished games kept for Recent games, newest first, as many
// as habits.js looks at. A look is kept in memory: a finished game doesn't change, bar its scores arriving.
const looked = new Map(); // a look, or one still being read
function seenGames(ms) { // null if there's still some to read after this long
  const until = performance.now() + ms;
  const all = Object.entries({ ...store.loadRecords('history'), ...store.loadRecords('coach-history') }).sort(([, x], [, y]) => (y.at || 0) - (x.at || 0)), out = [];
  for (const [id, e] of all) {
    if (e.g.mode === 'coach' ? out.filter((g) => g.coached).length >= RECENT + WINDOW : out.length >= WINDOW) continue;
    const key = `${id} ${!!e.s}`;
    if (!looked.has(key)) looked.set(key, read(id, e));
    let l = looked.get(key);
    try { while (l?.next) { if (performance.now() >= until) return null; const x = l.next(); if (x.done) l = x.value; } } catch { l = null; } // a damaged save says nothing
    looked.set(key, l);
    if (l) out.push(l);
  }
  return out;
}
// Once the screen is drawn, then 6 ms after each frame, so a tap meanwhile is still answered at once.
const readOn = (f, ms) => setTimeout(() => requestAnimationFrame(() => setTimeout(f, 0, 6)), ms ? 0 : 150);
function fillHabits(ms = 0) {
  const seen = seenGames(ms);
  if (!seen) { $('habits-body').innerHTML = '<p>Looking through your games…</p>'; readOn(fillHabits, ms); return; }
  const h = habits(seen), last = seen.slice(0, WINDOW), withMe = last.filter((g) => g.coached).length, others = last.length - withMe;
  const row = ({ game: g, case: c }) => {
    const start = store.loadRecords(g.coached ? 'coach-history' : 'history')[g.id]?.g.fen.split(' ')[1] === 'b' ? 1 : 0, ply = c.ply - 1 + start, move = `${(ply >> 1) + 1}${ply & 1 ? '…' : '.'}${c.san}`;
    const what = `${move} · ${KIND[c.kind][0]}${c.back ? ', taken back' : ''}`, when = new Date(g.at || 0).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    return `<li><button class="past" data-game="${esc(g.id)}" data-ply="${c.back ? c.ply - 1 : c.ply}"><span class="past-text"><b>${esc(what)}</b><small>${esc(c.why ? `${c.why} ` : '')}<span class="when">${esc(`${g.coached ? 'With me' : `Against ${opponentById(g.opp).name}`}, ${when}`)}</span></small></span>${CHEV}</button></li>`;
  };
  const part = (x, count, advice) => `<h3>${GROUPS[x.group].name}</h3><p>${count}${advice ? ` ${esc(advice)}` : ''}</p><ul class="past-list">${x.in.map(row).join('')}</ul>`;
  const say = (x) => `In ${x.in.length} of ${x.of === WINDOW ? 'your last' : 'the last'} ${x.of} games, ${GROUPS[x.group].did}.`;
  const from = !last.length ? 'I haven’t seen a finished game of yours yet.' : `From your last ${plural(last.length, 'game')} of ten moves or more${others ? `: ${withMe} with me, ${others} against others` : `, ${last.length === 1 ? 'played' : 'all'} with me`}.`;
  $('habits-body').innerHTML = `<p>${from} I call it a habit once the same thing comes up in ${NEED} different games.${last.length && !h.focus ? ' Nothing does at the moment.' : ''}</p>`
    + [h.focus, ...h.active.filter((x) => x !== h.focus)].filter(Boolean).slice(0, 3).map((x) => part(x, say(x), HABITS[x.habit])).join('')
    + (h.eased ? part(h.eased, `Not once in our last ${RECENT} games. In ${h.eased.in.length} of the ${h.eased.of} before them, ${GROUPS[h.eased.group].did}.`) : '')
    + (others ? '<p class="note">Only games that were checked count. In the ones I didn’t coach I go by what a single move proves, so there may be more.</p>' : '');
}
function openCase(id, ply) { // the game a claim rests on, at the move
  const h = store.loadRecords('history')[id] || store.loadRecords('coach-history')[id];
  if (!h) { fillHabits(); return; } // gone since the list was drawn
  const go = () => { mine = null; adopt({ ...h.g, past: true }); setView(ply); };
  closeSheet(false);
  if (homeOpen) closeHome(go); else go();
}
function settleCoach() {
  const g = game, moves = g.moves.filter((_, i) => ownMove(i + 1)).length;
  store.update('coach', (d) => settleStep(d, coachStep(d, store.loadRecords('history'), store.loadRecords()), { id: g.id, plays: g.plays, res: outcome(), moves }));
}

// ---------------------------------------------------------------- game lifecycle
function adopt(g) {
  if (promoPending) closePromo();
  cancelEngine();
  endDemo(false);
  stopAnalysis(); analysis = null;
  if (spinning) spinning.finish();
  clearTimeout(turnTimer); turnTimer = 0;
  clearTimeout(ptimer); ptimer = 0; judging = null; ptint = null; pnote = ''; phint = { ply: -1, level: 0 }; trying = null;
  if (!g.past) mine = null;
  game = g;
  if (duo()) { game.players ||= { w: '', b: '' }; game.hintsBy ||= [0, 0]; game.undosBy ||= [0, 0]; }
  if (puzzled()) settlePuzzle();
  if (coursed()) settleCourse();
  if (story()) { game.feedback = false; if (game.result && !past()) settleStory(); } // club rules whatever the save says; progress from a game that ended elsewhere
  if (coached()) { game.feedback = true; game.said ||= {}; game.slips ||= []; if (game.result) game.stop = null; }
  // The feedback line takes its room for the whole game (DECISIONS §20), every puzzle (§22) and every course line (§32).
  const root = document.documentElement, fb = (!!game.feedback && !coached()) || lesson(); // the coach has her panel
  root.classList.toggle('fb', fb);
  pos = new Position(game.fen);
  sans = [];
  const ok = [];
  for (const u of game.moves) {
    const m = pos.moveFromUci(u);
    if (!m) break; // corrupted tail: keep the valid prefix
    sans.push(pos.san(m)); pos.make(m); ok.push(u);
  }
  game.moves = ok;
  if (showing()) pos = new Position(showStep().fen);
  if (puzzled() && game.pz.done) game.result = endOfPuzzle();
  const h = game.result && !lesson() && store.loadRecords(historyKey())[game.id]; // a finished game checked before: its scores
  if (h?.s && h.s.evals.length === ok.length + 1 && sameMoves(h.g.moves, ok)) analysis = scored(h.s);
  else if (coached() && game.s && game.s.evals.length <= ok.length + 1) { // one in progress keeps its scores too
    analysis = Object.assign(scored(game.s), { kept: false });
    if (!analysis.lines[ok.length]) keepUpTo(analysis, ok.length);
  }
  if (coached() && game.result && !past() && !h) recordResult(); // closed between the two saves
  seat = game.result ? pos.side ^ 1 : pos.side; // two players: facing the player to move (a finished game: the last mover)
  viewPly = null; selected = -1; hint = null;
  document.body.classList.remove('reviewing');
  computeLegal();
  if (coursed()) hint = courseHint();
  renderAll();
  maybeEngineMove();
  analyse();
  if (puzzled()) puzzleStep();
  if (coursed()) courseStep();
  if (coached() && !game.hi) greet(game);
}

// start (DECISIONS §26): a game from a set position, { by: 'review' | 'fen' | 'pgn', fen, moves }. The moves that led to it
// stay in the game (castling rights, en passant, the fifty-move count and repetitions come with them), and `from.ply`
// says where it starts: Undo stops there, Rematch starts there again, and the game isn't recorded.
const fromOf = (start) => (start ? { fen: start.fen, moves: [...start.moves], from: { by: start.by, ply: start.moves.length } } : { fen: START_FEN, moves: [] });
const startOf = (g) => (g.from ? { by: g.from.by, fen: g.fen, moves: g.moves.slice(0, g.from.ply) } : null);
const fromText = () => (game.from ? ` from move ${pos.full}, ${COLOUR[pos.side].toLowerCase()} to move` : '');

// Random draws once per fresh start. Rematches keep the preference but swap the actual side.
const rematchColor = g => g.chose === 'r' ? (g.color === 'w' ? 'b' : 'w') : g.color;
function newGame(oppId, chose, start = null, color = chose === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : chose) {
  cancelEngine();
  const g = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    opp: oppId, color, chose, ...fromOf(start), result: null, hints: 0, undos: 0, startedAt: Date.now(), endedAt: null,
    feedback: !!settings.feedback, evalBar: settings.evalBar === true, takebacks: settings.takebacks !== false,
  };
  rememberOpp(oppId);
  settings.color = chose; settings.flip = false; settings.mode = 'solo';
  persistSettings();
  store.adoptGame(); // re-sync revision: starting fresh deliberately replaces whatever is stored
  game = g;
  if (!persist()) return;
  if (planning) setPlanning(false, true);
  adopt(g);
  sound.start();
  say(opp().lines.hi);
  announce(`New game against ${opp().name}${fromText()}. You play ${color === 'w' ? 'white' : 'black'}.`);
  applyUpdateIfWaiting();
}

// A two-player game. players: { w, b } names ('' = the colour). Rematch swaps them; Home places Player 1 by `chose`.
function newDuo(players, chose, start = null) {
  cancelEngine();
  const g = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    mode: 'duo', players, chose, ...fromOf(start), result: null, hints: 0, undos: 0, hintsBy: [0, 0], undosBy: [0, 0],
    startedAt: Date.now(), endedAt: null,
  };
  settings.mode = 'duo'; settings.color = chose; settings.flip = false;
  persistSettings();
  store.adoptGame(); // re-sync revision: starting fresh deliberately replaces whatever is stored
  game = g;
  if (!persist()) return;
  if (planning) setPlanning(false, true);
  bubbleText = ''; // no opponent's lines
  adopt(g);
  sound.start();
  announce(`New game${fromText()}. ${nameOf(WHITE)} plays white, ${nameOf(BLACK)} plays black. ${nameOf(pos.side)} to move.`);
  applyUpdateIfWaiting();
}
// A Story game (§24) against the opponent on rung `id`: in its own save, under club rules, colours alternating.
const storyData = () => store.load('story');
const rungOf = (id) => `Rung ${rungIndex(id) + 1} of ${RUNGS.length}`;
function settleStory() { // the finished Story game moves the ladder (only a first win on the rung you're climbing to)
  const g = game, oc = outcome();
  store.update('story', (p) => settle(p, { id: g.opp, gid: g.id, outcome: oc, at: g.endedAt || Date.now() }));
}
function newStory(id) {
  cancelEngine();
  let color = colourFor(storyData());
  store.update('story', (p) => { color = colourFor(p); p.last = color; });
  const g = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    mode: 'story', opp: id, color, chose: color, fen: START_FEN, moves: [], result: null, hints: 0, undos: 0, startedAt: Date.now(), endedAt: null,
    feedback: false,
  };
  settings.mode = 'story'; settings.flip = false; // Home's choices (opponent, colour, feedback) are left as they were
  persistSettings();
  store.adoptGame('story-game'); // re-sync revision: starting fresh deliberately replaces a finished (or abandoned) Story game
  game = g;
  if (!persist()) return;
  // An update waiting installs now, as the saved game starts, before it loads: once the board and its images are loading,
  // Chromium held the old service worker and the update never switched over (found by offline.spec.js). The game survives the reload.
  applyUpdateIfWaiting();
  if (planning) setPlanning(false, true);
  adopt(g);
  sound.start();
  say(opp().lines.hi);
  announce(`${rungOf(id)}: ${opp().name}. You play ${color === 'w' ? 'white' : 'black'}. Club rules: no takebacks, no hints.`);
}
// Her first words, from what your games show, and what you're working on. The board opens first if there are games she
// hasn't read: a dozen in the tap took 160 ms. Closed or left before she's done, she starts again when it's back.
function greet(g, ms = 0) {
  if (game !== g || g.result) return;
  const seen = seenGames(ms);
  if (!seen) { readOn((n) => greet(g, n), ms); return; }
  const d = store.load('coach'), h = habits(seen), f = h.focus, says = opening(h);
  Object.assign(g, { hi: says ? `${d?.last ? '' : 'Hi, I’m Bea. '}${says}` : greeting(d, g.plays), focus: f && { group: f.group, habit: f.habit, in: f.in.length, of: f.of }, eased: h.eased?.group ?? null });
  if (!persist()) return;
  renderCoach();
  announce(`New game with Bea, your coach. You play ${g.color === 'w' ? 'white' : 'black'}. ${says ? `I’ll play like ${opponentById(g.plays).name}. ` : ''}${g.hi}`);
  applyUpdateIfWaiting();
}
// A game with the coach (DECISIONS.md#coach): in its own save, at a strength fixed for the whole game.
const coachPlays = () => playsLike(coachStep(store.load('coach'), store.loadRecords('history'), store.loadRecords()), settings.coachPick || 0);
function newCoach(chose, color = chose === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : chose) {
  cancelEngine();
  const plays = coachPlays();
  const g = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    mode: 'coach', opp: COACH.id, plays, color, chose, fen: START_FEN, moves: [], result: null, hints: 0, undos: 0, startedAt: Date.now(), endedAt: null,
    feedback: true, hi: '', said: {}, slips: [], stop: null,
    focus: null, eased: null,
  };
  rememberOpp(COACH.id);
  settings.color = chose; settings.flip = false; settings.mode = 'coach';
  persistSettings();
  store.adoptGame('coach-game'); // re-sync revision: starting fresh deliberately replaces whatever is stored
  game = g;
  if (!persist()) return;
  if (planning) setPlanning(false, true);
  adopt(g);
  sound.start();
}
function startFromHome(mode = homeMode, start = null) {
  if (mode !== 'duo' && homeOpp === COACH.id) { newCoach(homeColor); return; }
  if (mode !== 'duo') { newGame(homeOpp, homeColor, start); return; }
  const [p1, p2] = settings.names.map(cleanName), first = homeColor === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : homeColor;
  newDuo(first === 'w' ? { w: p1, b: p2 } : { w: p2, b: p1 }, homeColor, start);
}

function computeLegal() {
  legal = showing() ? (!showMid && showStep().san ? [pos.moveFromUci(showStep().uci)] : []) : trying ? (trying.move ? [] : trying.pos.legalMoves()) : isPlayerTurn() && viewPly === null && !demo ? pos.legalMoves() : [];
}

// Keep the live position, saved UCI line and displayed SAN line on the same ply.
function appendMove(m) {
  const san = pos.san(m), uci = pos.uci(m);
  pos.make(m);
  game.moves.push(uci);
  sans.push(san);
  return { san, uci };
}

function rewindMove() {
  game.moves.pop();
  sans.pop();
  pos.unmake();
}

function applyMove(m, { dropped = false } = {}) {
  if (puzzled()) { puzzleMove(m, { dropped }); return; } // puzzles: judged against the line (DECISIONS §22)
  if (coursed()) { courseMove(m, { dropped }); return; } // courses: the line's move, or it's taken back (§32)
  if (trying) { attempt(m, dropped); return; } // Try again (§28): judged against the engine's move, and never saved
  const byPlayer = pos.side === playerSide(), mover = pos.side, g = game;
  const { san } = appendMove(m);
  if (byPlayer) ratePly = game.moves.length;
  hint = null; selected = -1;
  if (byPlayer && hintBusy) cancelEngine();
  const st = pos.status();
  if (st) { game.result = st; game.endedAt = Date.now(); }
  if (!persist()) return;
  if (st) recordResult();
  computeLegal();
  const land = viewPly === null && !demo ? renderBoard({ animate: !dropped, move: m, dropped }) : 0;
  renderMoves(); renderCaptures(); renderStatus(); renderButtons();
  if (byPlayer) quiet();
  later(land, () => { // sounds and effects land with the piece
    sound.move(san);
    if (st) sound.end(true); // the end of the game follows the move's own sound
  });
  const who = duo() ? nameOf(mover) + ' played' : byPlayer ? 'You played' : opp().name + ' played';
  const first = byPlayer ? '' : coachWords; // what the coach made of your move, then her own
  coachWords = '';
  announce(`${first ? first + ' ' : ''}${who} ${spoken(san)}.${st ? ' ' + resultText().title + ', ' + resultText().reason + '.' : duo() ? ` ${nameOf(pos.side)} to move.` : ''}`, !duo() && !byPlayer);
  if (st) { if (!duo()) say(opp().lines[outcome() === 'win' ? 'lose' : outcome() === 'loss' ? 'win' : 'draw']); setTimeout(() => { if (game.result && !sheetOpen && !homeOpen) openSheet('sheet-over'); analyse(); }, 750); }
  else {
    maybeEngineMove();
    // Give the slide and the opponent first use of the CPU. A fast reply may supersede this board.
    if (barGame() && land) {
      const ply = game.moves.length;
      later(land, () => { if (game === g && game.moves.length === ply) analyse(); });
    } else analyse();
    turnSoon(land);
  }
}

function outcome() {
  if (!game.result) return null;
  if (game.result.result === '1/2-1/2') return 'draw';
  return (game.result.result === '1-0') === (game.color === 'w') ? 'win' : 'loss';
}

function recordResult() {
  const g = game;
  store.updateRecords((h) => { h[g.id] = { at: g.endedAt, g: coached() ? keepable(g) : g }; }, historyKey(), HISTORY); // every finished game, to reopen from Records
  if (coached()) { settleCoach(); return; } // she helps, so it doesn't count in Records
  if (g.from) return; // a game from a set position is practice: Records and Home's records count games from the start (§26)
  if (story()) { // a game against the computer like any other, marked as Story (§24); then the ladder moves
    store.updateRecords((recs) => { recs[g.id] = { opp: g.opp, res: outcome(), color: g.color, plies: g.moves.length, at: g.endedAt, story: true }; });
    settleStory();
    return;
  }
  if (duo()) store.updateRecords((recs) => { recs[g.id] = { w: g.players.w, b: g.players.b, res: g.result.result, reason: g.result.reason, plies: g.moves.length, at: g.endedAt }; }, 'duo-records');
  else store.updateRecords((recs) => { recs[g.id] = { opp: g.opp, res: outcome(), color: g.color, plies: g.moves.length, at: g.endedAt }; });
}

const takebacksOff = () => game?.takebacks === false && !game.mode;
function canUndo() {
  if (!game || readOnly || lesson() || story() || past() || takebacksOff() || (coached() && game.result)) return false; // a Story game: club rules (§24); a reopened game is history
  const floor = game.from ? game.from.ply : 0; // a game from a set position starts there (§26)
  if (duo()) return game.moves.length > floor; // two players: the last move, whoever made it
  for (let i = floor; i < game.moves.length; i++) if (moverAt(i) === playerSide()) return true;
  return false;
}

function undo() {
  if (!canUndo()) return;
  cancelEngine();
  closeAllSheets();
  endDemo(false);
  const finished = game.result, slip = coached() && keepSlip();
  if (finished) { game.result = null; game.endedAt = null; }
  if (duo()) { game.undosBy[moverAt(game.moves.length - 1)]++; rewindMove(); } // one move; the turn goes back to whoever made it
  else {
    const floor = game.from ? game.from.ply : 0; // canUndo found one of your moves above it
    while (game.moves.length > floor && moverAt(game.moves.length - 1) !== playerSide()) rewindMove();
    if (game.moves.length > floor) rewindMove();
  }
  if (coached()) for (const k in game.said) if (k > game.moves.length) delete game.said[k];
  trimAnalysis();
  game.undos++;
  viewPly = null; selected = -1; hint = null; trying = ptint = null;
  if (!persist()) return;
  if (finished) { // A rejected Undo must leave the other tab's result and history intact.
    const id = game.id;
    store.updateRecords((recs) => { delete recs[id]; }, duo() ? 'duo-records' : 'records');
    store.updateRecords((h) => { delete h[id]; }, 'history', HISTORY);
  }
  computeLegal();
  const land = renderBoard({ animate: true }); renderMoves(); renderCaptures(); renderStatus(); renderButtons();
  quiet();
  announce(duo() ? `Move taken back. ${nameOf(pos.side)} to move.` : `Move taken back. ${slip ? `${slip.hint} ` : ''}Your move.`);
  maybeEngineMove();
  analyse();
  turnSoon(land);
}

// side: who resigns: you, either of two players, or an opponent giving up. A two-player game can also end in a draw by agreement.
function resign(side = playerSide()) { endGame({ result: side === WHITE ? '0-1' : '1-0', reason: 'resign' }, duo() ? `${nameOf(side)} resigned. ${nameOf(side ^ 1)} won.` : side === playerSide() ? 'You resigned.' : `${opp().name} resigned. You won.`); }
const gaveUp = () => !duo() && game.result?.reason === 'resign' && outcome() === 'win'; // the opponent resigned
function agreeDraw() { endGame({ result: '1/2-1/2', reason: 'agreed' }, 'Draw agreed.'); }
function endGame(result, said) {
  if (!game || game.result) return;
  cancelEngine();
  if (spinning) spinning.finish();
  clearTimeout(turnTimer); turnTimer = 0;
  endDemo(false);
  if (coached()) game.stop = null;
  game.result = result;
  game.endedAt = Date.now();
  if (!persist()) return;
  recordResult();
  computeLegal();
  renderOpponent(); renderBoard({ animate: true }); renderMoves(); renderCaptures(); renderStatus(); renderButtons();
  if (!duo()) say(opp().lines[gaveUp() ? 'lose' : 'win']);
  sound.end();
  announce(said);
  if (!gaveUp()) openSheet('sheet-over');
  else setTimeout(() => { if (game?.result && !sheetOpen && !homeOpen) openSheet('sheet-over'); }, 750); // as after its mate: the board first, and never over something else
  analyse();
}

// "Play here" (DECISIONS §26): once a game is over, a new game of the same kind from the position on the board, wherever
// the review has stepped to. A Story game's position becomes a casual game against the same opponent; the Story game and
// the ladder stay as they are. The finished game keeps its result and its record.
function canPlayHere() {
  if (coursed()) return !readOnly && !(game.cs.ending && pos.status()) && (game.cs.done || game.cs.plan?.phase === 'result') && viewPly === null; // the end of the line (§32)
  return !!game && !!game.result && !readOnly && !puzzled() && !trying && !demo && !displayPosition().status();
}
function playHere() {
  if (!canPlayHere()) return;
  if (coursed()) { coursePlayHere(); return; }
  const g = game, start = { by: 'review', fen: g.fen, moves: g.moves.slice(0, viewPly ?? g.moves.length) };
  whenFree(duo() ? () => newDuo({ ...g.players }, g.chose, start) : () => newGame(g.plays || g.opp, g.color, start)); // from a coached game: the opponent she played like
}
// A new game replaces the one in storage. While a Story or reopened game is on screen, that one may be unfinished: ask first.
function whenFree(go) {
  const kept = aside() && store.loadGame().game;
  if (kept && !kept.result && kept.moves.length) { abandoned = go; openSheet('sheet-abandon'); return; }
  go();
}

// ---------------------------------------------------------------- puzzles (DECISIONS §22)
// A puzzle plays on the game screen as a game with mode 'puzzle', saved in its own key. game.pz holds the puzzle and how
// it's going: { id, line (UCI: the opponent's move, then the solution), rating, themes, open, daily (the date, for the
// puzzle of the day), rated, help (0 none, 1 the nudge, 2 the piece, 3 the move), failed, done (null, 'solved' or
// 'failed'), shown (the solution was played), delta (the rating change it made), streak, fb (the last verdict:
// { san, kind, ok, back })}. The opponent's moves come from the line. The engine is asked only about a move the line
// doesn't have: in the worker, as an ordinary request with the usual stale-reply checks and watchdog.
let puzzleSet = null, setLoading = null; // src/puzzles.txt, parsed; fetched when the Puzzles tab is first shown
let pzFail = false;            // the set couldn't be fetched for a new puzzle: Home stays up and its puzzle controls say so
let ptimer = 0;                // the puzzle's next step (a move from the line, or taking a move back)
let judging = null;            // a move waiting for the engine's verdict
let ptint = null;              // { sq, ok }: your last move's square, tinted right or wrong
let pnote = '';                // a word in the bubble ("That works too…")
let phint = { ply: -1, level: 0 }; // the hints shown for the current move
let pflip = false;             // a puzzle's Flip: a look from the other side until the next puzzle
let nextToken = 0, pendingSkip = null;
const PZ = LOOK.puzzle;

function loadPuzzles() {
  return (setLoading ||= fetch('puzzles.txt')
    .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
    .then((t) => { pzFail = false; return (puzzleSet = parseSet(t)); })
    .catch(() => { setLoading = null; return null; }));
}
const puzzleData = () => store.load('puzzles');
const puzzleOf = (g = game) => ({ ...g.pz, fen: g.fen }); // the puzzle itself, for Retry and the words
function puzzleSaved() { // the unfinished puzzle, on screen or saved; Continue opens it whatever the next puzzle's settings
  const s = puzzled() ? game : store.loadGame('puzzle').game;
  return s && s.pz && !s.pz.done ? s : null;
}
const puzzleInProgress = () => !!puzzleSaved();
const puzzleIntro = () => `Puzzle, rated ${game.pz.rating}. ${goalSpoken(puzzleOf())}${isPlayerTurn() ? ' Your move.' : ''}`;

// When a puzzle is adopted (launch, another tab, a new puzzle): a move that isn't the line's goes (it was wrong, or
// still waiting for its verdict), and a solution cut short is completed.
function settlePuzzle() {
  const P = game.pz;
  if (P.shown) game.moves = P.line.slice();
  else if (!P.done) { let k = 0; while (k < game.moves.length && game.moves[k] === P.line[k]) k++; game.moves = game.moves.slice(0, k); }
}
// A finished puzzle's result: checkmate (the mated king lies down, as in games), or simply over.
const endOfPuzzle = () => (pos.inCheck() && !pos.hasLegalMove() ? { result: pos.side === WHITE ? '0-1' : '1-0', reason: 'checkmate' } : { result: '*', reason: 'puzzle' });

// Start, Continue or the puzzle of the day on Home: Home stays up until the set is there (it's normally fetched while
// the tab is shown), so the board never shows an empty position first.
// Without the set a new puzzle can't start (REVIEW.md 2026-12 design rank 5): Home stays as it was, Start becomes Try
// again and the puzzle rows say why, until a tap fetches it. Continue needs only its save.
function fromHome(src = null, trigger = null) {
  const tab = homeMode;
  (puzzleSet ? Promise.resolve(puzzleSet) : loadPuzzles()).then((set) => {
    if (!homeOpen || tab !== homeMode || sheetOpen || subOpen) return;
    const saved = puzzleSaved();
    if (saved && (!src || saved.pz.daily === dateKey())) { resumePuzzle(); return; }
    if (set) { nextPuzzle(src, trigger); return; }
    pzFail = true;
    renderStart();
    if (homeMode === 'puzzle') renderPuzzleHome(); else if (homeMode === 'home') refreshResume();
    announce('Puzzles couldn’t be loaded. Try again.');
  });
}

// REVIEW.md 18 December rank 4: first tries in the chosen theme, joined from the saved attempts' ids to the set's themes.
// retry: the theme's most recent miss, played again unrated (it's been seen, so it can't be rated). Nothing new is saved.
function themeTries(set, data = puzzleData()) { // retry: the latest miss, after the puzzle last played if that was it
  const att = data.att || {}, theme = PRACTICE[settings.ptheme] ? settings.ptheme : 'any', out = { clean: 0, helped: 0, missed: 0, retry: null };
  const misses = [], last = (puzzled() ? game : store.loadGame('puzzle').game)?.pz?.id;
  for (const p of set) {
    const a = att[p.id];
    if (!a || !inTheme(p, theme)) continue;
    if (a[1] === 1) out.clean++; else if (a[1] > 0) out.helped++; else { out.missed++; misses.push([a[0], p]); }
  }
  misses.sort((x, y) => y[0] - x[0]);
  out.retry = (misses.find(([, p]) => p.id !== last) || misses[0] || [])[1] || null;
  return out;
}
function renderThemeTries() {
  const t = puzzleSet && themeTries(puzzleSet), any = t && t.clean + t.helped + t.missed;
  $('pz-tries').hidden = !t;
  if (!t) return;
  $('pz-tries-text').textContent = any ? `First tries here: ${t.clean} clean · ${t.helped} helped · ${t.missed} missed` : 'No first tries in this theme yet';
  $('pz-retry').hidden = !t.retry;
}
// The next puzzle (Next, Start): near your rating plus the difficulty, in the theme, unseen first; or today's.
// Leaving one you've started (a move or a hint) counts as a miss.
async function nextPuzzle(src = null, trigger = $('btn-next')) {
  const token = ++nextToken, current = game, atHome = homeOpen;
  const set = puzzleSet || (await loadPuzzles());
  if (token !== nextToken || game !== current || homeOpen !== atHome || sheetOpen || readOnly || judging) return;
  const data = puzzleData(), att = data.att || {};
  const p = set && (src === 'daily' ? dailyPuzzle(set) : src === 'retry' ? themeTries(set, data).retry
    : pickPuzzle(set, { rating: puzzleProgress(data).rating, difficulty: settings.pdiff, theme: settings.ptheme, seen: (id) => id in att, not: puzzled() ? game.pz.id : null }));
  if (!p) { toast('Puzzles couldn’t be loaded. Try again.'); return; } // this puzzle stays, and isn't counted as left
  const saved = puzzleSaved(), P = saved?.pz;
  const day = src === 'daily' ? dateKey() : null;
  const start = (seen) => {
    const go = () => startPuzzle(p, { daily: day, rated: !(p.id in seen) });
    if (homeOpen) closeHome(go); else go();
  };
  // A good alternative awaiting takeback isn't progress along the line.
  const attempted = P && !P.failed && (P.help || saved.moves[1] === P.line[1]);
  const rated = P && P.rated && !(P.id in att);
  const daily = P?.daily && !(P.daily in (data.daily || {}));
  if (!attempted || (!rated && !daily)) { start(att); return; }

  clearTimeout(ptimer); ptimer = 0;
  $('skip-detail').textContent = rated ? 'Skipping counts as a loss for your puzzle rating and resets your solving streak.'
    : 'This daily puzzle will count as missed. Your rating won’t change.';
  pendingSkip = () => {
    if (readOnly || puzzleSaved()?.id !== saved.id) return;
    recordAttempt(0, P);
    start(puzzleData().att || {});
  };
  openSheet('sheet-skip');
  lastFocus = trigger; // tapping a button in Safari needn't focus it
}

function startPuzzle(p, { daily = null, rated = true } = {}) {
  cancelEngine();
  pflip = false;
  const g = {
    id: 'pz-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), mode: 'puzzle', color: solverColour(p) === 'White' ? 'w' : 'b',
    fen: p.fen, moves: [], result: null, hints: 0, undos: 0, startedAt: Date.now(), endedAt: null,
    pz: { id: p.id, line: p.line, rating: p.rating, themes: p.themes, open: p.open || null, daily, rated, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null },
  };
  settings.mode = 'puzzle'; persistSettings();
  store.adoptGame('puzzle'); // re-sync revision: starting fresh deliberately replaces the stored puzzle
  if (planning) setPlanning(false, true);
  game = g;
  if (!persist()) return;
  adopt(g); // the position before the opponent's move; puzzleStep plays it
  if (motion()) animateScene([{ opacity: 0.3 }, { opacity: 1 }], { duration: M.enter, easing: 'ease-out' });
  applyUpdateIfWaiting(); // between puzzles: an update reloads straight onto this one
}

// What happens next, by itself: the opponent's move that sets the puzzle, a reply from the line, taking back a move
// that isn't the line's, or (after Solution) the line's next move. Nothing while it's your move, while Home is open or
// while the engine is judging. delay: when the last move lands.
function puzzleStep(delay = 0) {
  clearTimeout(ptimer); ptimer = 0;
  if (!puzzled() || homeOpen || sheetOpen === 'sheet-skip' || judging || readOnly) return;
  const P = game.pz, n = game.moves.length, gid = game.id;
  const go = (ms, fn) => { ptimer = setTimeout(() => { ptimer = 0; if (puzzled() && game.id === gid && game.moves.length === n && !homeOpen) fn(); }, ms); };
  if (!P.done && n && game.moves[n - 1] !== P.line[n - 1]) { go(delay + PZ.takeback, takeBack); return; }
  if (n >= P.line.length || (P.done ? !P.shown : n % 2)) return; // over, or your move
  go(delay + (P.done ? PZ.solution : n ? PZ.reply : PZ.firstMove), () => playLine(pos.moveFromUci(P.line[n])));
}

// A move from the line: the opponent's, or either side's while the solution plays.
function playLine(m) {
  const P = game.pz, n = game.moves.length, mover = pos.side;
  const { san } = appendMove(m);
  hint = null; selected = -1; ptint = null;
  const end = P.done && n + 1 === P.line.length;
  if (end) game.result = endOfPuzzle(); // the solution's last move: a mate lies the king down
  if (!persist()) return;
  computeLegal();
  const land = viewPly === null ? renderBoard({ animate: true, move: m }) : 0;
  renderMoves(); renderCaptures(); renderStatus(); renderButtons();
  later(land, () => {
    sound.move(san);
  });
  const who = `${COLOUR[mover]} played ${spoken(san)}.`;
  announce(n === 0 ? `Puzzle, rated ${P.rating}. ${who} ${goalSpoken(puzzleOf())}` : P.done ? `${who}${end ? ` That was the solution. ${spokenScore(P)}` : ''}` : `${who} Your move.`);
  puzzleStep(land);
}

// Your move. The line's move or a checkmate is right at once (the rules core); anything else waits for the engine.
function puzzleMove(m, { dropped = false } = {}) {
  const P = game.pz, i = game.moves.length, look = firstLook(pos, m, P.line, i), to = moveTo(m);
  const gid = game.id;
  const { san, uci } = appendMove(m);
  hint = null; selected = -1; pnote = '';
  const right = look !== 'judge', final = look === 'mate' || i === P.line.length - 1, v = { ok: true, kind: 'best' };
  if (right) { if (!setVerdict(i, to, v, final)) return; }
  else { judging = { gid, ply: i + 1 }; ptint = null; }
  computeLegal();
  const land = viewPly === null ? renderBoard({ animate: !dropped, move: m, dropped }) : 0;
  renderMoves(); renderCaptures(); renderStatus(); renderButtons();
  later(land, () => { if (puzzled() && game.id === gid) sound.move(san); }); // on landing, even while the engine judges it
  if (right) { afterVerdict(i, to, v, final, land); return; }
  // The engine: this move and the line's, each scored by a search of the position after it (DECISIONS §22).
  const token = ++engineToken, t0 = performance.now();
  const done = (scores) => {
    if (token !== engineToken || !judging || !puzzled() || game.id !== gid || game.moves.length !== i + 1) return; // stale
    judging = null;
    const w = scores ? judgeAlternative({ alt: scores[0], stored: scores[1], mateLine: P.themes.includes('mate'), movesLeft: (P.line.length - i + 1) >> 1 })
      : { ok: false, kind: 'mistake' }; // no verdict in time: the database's only-move rule says it's wrong
    if (!setVerdict(i, to, w, i === P.line.length - 1)) return;
    renderTint(); renderStatus(); renderButtons();
    afterVerdict(i, to, w, i === P.line.length - 1, Math.max(0, land - (performance.now() - t0)));
  };
  engine.search({ game: gid + ':judge', fen: game.fen, moves: game.moves.slice(0, i), opts: { judge: [uci, P.line[i]] } }, 6000)
    .then((r) => done(r.scores), (e) => { if (e !== 'cancelled') done(null); });
}

// The verdict's state: the line above the board, the tint, and the result (recorded at once, so quitting can't undo it).
function setVerdict(i, to, v, final) {
  const P = game.pz;
  P.fb = { san: sans[i], kind: v.kind, ok: v.ok, back: !v.ok || (!final && v.kind !== 'best') };
  ptint = { sq: to, ok: v.ok };
  if (v.ok && final) { P.done = 'solved'; game.result = endOfPuzzle(); game.endedAt = Date.now(); recordAttempt(scoreOf(P)); }
  else if (!v.ok && !P.failed) { P.failed = true; recordAttempt(0); }
  if (v.ok && P.fb.back) pnote = 'That works too, but the puzzle has another line.';
  return persist();
}
// Its sound, motion and words, when the piece lands; then the reply, or the move is taken back.
function afterVerdict(i, to, v, final, land) {
  const P = game.pz, gid = game.id;
  later(land, () => {
    if (!puzzled() || game.id !== gid) return;
    if (v.ok && final) sound.end(true); else if (!v.ok) sound.error(true); // after the move's sound
  });
  const said = `You played ${spoken(sans[i])}. ${v.ok && P.fb.back ? 'That works too, but the puzzle has another line.' : KIND[v.kind][0] + '.'}`;
  if (v.ok && final) {
    announce(`${said} ${puzzleFinish(P)}! ${spokenScore(P)}${P.streak > 1 ? ` ${P.streak} in a row.` : ''}`);
  } else announce(`${said}${P.fb.back ? ' Try again.' : ''}`);
  puzzleStep(land);
}
function takeBack() {
  rewindMove();
  ptint = null; selected = -1;
  if (!persist()) return;
  computeLegal();
  renderBoard({ animate: true }); renderMoves(); renderCaptures(); renderStatus(); renderButtons();
}
const renderTint = () => { for (let v = 0; v < 64; v++) { const sq = sqAt(v); sqEls[v].classList.toggle('pz-ok', !!ptint && ptint.ok && sq === ptint.sq); sqEls[v].classList.toggle('pz-no', !!ptint && !ptint.ok && sq === ptint.sq); } };

// A first attempt changes the rating (and a daily result the day's tick); later ones change nothing (DECISIONS §22).
function recordAttempt(score, P = game.pz) {
  let before = 0, after = 0, first = false, streak = 0;
  store.update('puzzles', (d) => {
    first = !(P.id in (d.att || {}));
    before = puzzleProgress(d).rating;
    record(d, P.id, score, P.rating, Date.now(), P.daily);
    ({ rating: after, streak } = puzzleProgress(d));
  });
  if (first) { P.delta = after - before; P.streak = streak; }
}

// Hint: the nudge (the puzzle's idea), then the piece, then the move. The nudge is for the whole puzzle; the piece and
// the move are for the current move.
function puzzleHint() {
  const P = game.pz, i = game.moves.length;
  if (P.done || !isPlayerTurn() || viewPly !== null || judging) return;
  const m = pos.moveFromUci(P.line[i]);
  if (!m) return;
  const level = Math.min(3, (phint.ply === i ? phint.level : Math.min(P.help, 1)) + 1), from = moveFrom(m);
  phint = { ply: i, level };
  P.help = Math.max(P.help, level);
  game.hints++;
  if (!persist()) return;
  pnote = '';
  if (level === 1) announce(`Hint: ${nudgeOf(P)}`);
  else if (level === 2) { hint = { from, to: -1 }; announce(`Hint: the ${PIECE_NAMES[pos.board[from] & 7]} on ${sqName(from)}.`); }
  else { hint = { from, to: moveTo(m), spoken: spoken(pos.san(m)) }; announce(`Hint: ${hint.spoken}.`); }
  renderBoard(); renderStatus(); renderButtons();
}

// Solution: back to the line, then the rest of it plays. A miss.
function showSolution() {
  if (!puzzled() || game.pz.done) return;
  const P = game.pz;
  cancelEngine(); clearTimeout(ptimer); ptimer = 0; judging = null; hint = null; ptint = null; pnote = '';
  let back = false;
  while (game.moves.length && game.moves.at(-1) !== P.line[game.moves.length - 1]) { rewindMove(); back = true; }
  if (!P.failed) { P.failed = true; recordAttempt(0); }
  P.done = 'failed'; P.shown = true; game.result = { result: '*', reason: 'puzzle' }; game.endedAt = Date.now();
  if (!persist()) return;
  computeLegal();
  renderBoard({ animate: back }); renderMoves(); renderCaptures(); renderStatus(); renderButtons();
  announce('The solution.');
  puzzleStep(back ? 200 : 0);
}
function retryPuzzle() { if (puzzled()) startPuzzle(puzzleOf(), { rated: false }); }

// The finish describes the line. Only the first attempt explains the rating change.
const puzzleFinish = P => P.shown ? 'Solution' : P.help ? 'Solved with help' : 'Solved';
function puzzleCredit(P) {
  if (P.delta == null) return 'Practice · unrated';
  if (P.shown) return 'Missed';
  if (P.failed || P.help >= 2) return 'First try missed';
  return P.help ? 'Half credit' : 'Solved';
}
function spokenScore(P) {
  if (P.delta == null) return 'Practice. Unrated.';
  const credit = puzzleCredit(P);
  const reason = credit === 'Solved' ? '' : `${credit}. `;
  return `${reason}Rating ${puzzleProgress(puzzleData()).rating}, ${P.delta >= 0 ? 'up' : 'down'} ${Math.abs(P.delta)}.`;
}
function puzzleStatus() {
  const P = game.pz;
  if (P.done) {
    const credit = puzzleCredit(P);
    if (P.delta == null) return [credit, false];
    const delta = `${P.delta < 0 ? '−' : '+'}${Math.abs(P.delta)}`;
    return [`${credit}${P.shown || (!P.help && !P.failed) ? ' ' : ' · '}${delta}`, false];
  }
  if (judging) return ['Checking…', false];
  if (P.fb && P.fb.back) return ['Try again', true];
  return [isPlayerTurn() ? 'Your move' : `${COLOUR[pos.side]} to move`, false];
}
function puzzleBubble() {
  const P = game.pz;
  if (P.done) return [P.done === 'solved' && P.streak > 1 ? `${P.streak} in a row` : '', aboutOf(P)].filter(Boolean).join(' · ');
  return pnote || (P.help ? nudgeOf(P) : '');
}
function renderPuzzleLine() {
  const P = game.pz, f = P.fb;
  const left = f ? `<span class="k-${f.kind}">${f.san} ${kicon(f.kind)}<b>${f.ok && f.back ? 'Also good' : KIND[f.kind][0]}</b></span>`
    : `<span>${COLOUR[game.color === 'w' ? WHITE : BLACK]} to play</span>`;
  const right = P.done ? `<span class="${P.done === 'solved' ? 'k-best' : 'k-blunder'}"><b>${puzzleFinish(P)}</b></span>`
    : `<span class="pz-goal">${goalOf(P)}</span>`;
  if (left + right !== fbShown) $('feedback').innerHTML = fbShown = left + right;
}

// Home's Puzzles tab: your rating and streaks, the puzzle of the day, the theme and the difficulty.
function renderPuzzleHome() {
  const pr = puzzleProgress(puzzleData());
  $('pz-rating').textContent = pr.rating.toLocaleString('en') + (pr.provisional ? '?' : '');
  $('pz-streak').textContent = pr.streak; $('pz-best').textContent = pr.best; $('pz-solved').textContent = pr.solved;
  $('pz-daily-sub').textContent = pr.dailyDone ? `Done today${pr.dailyRun > 1 ? ` · ${pr.dailyRun} days in a row` : ''}`
    : pzFail ? 'Couldn’t load. Tap to try again.' : pr.dailyRun === 1 ? 'Keep yesterday’s streak going' : pr.dailyRun ? `${pr.dailyRun} days in a row` : 'A new one every day';
  $('pz-daily').classList.toggle('done', pr.dailyDone);
  $('pz-daily-board').hidden = !dailyKey; // today's puzzle on the board, once the set is here
  $('pz-daily').setAttribute('aria-label', `Puzzle of the day. ${$('pz-daily-sub').textContent}.`);
  const own = ownMistakes(), names = [...new Set(own.map((e) => opponentById(e.g.opp)?.name).filter(Boolean))];
  $('pz-mine').hidden = !own.length;
  $('pz-mine-sub').textContent = own.length ? `${own.length} to practise · unrated · from games vs ${names.join(', ')}` : '';
  $('pz-mine').setAttribute('aria-label', `From your games. ${$('pz-mine-sub').textContent}.`);
  const sel = $('pz-theme');
  if (!sel.options.length) sel.innerHTML = '<option value="any">Any theme</option>' + Object.entries(PRACTICE).map(([k, [name]]) => `<option value="${k}">${name}</option>`).join('');
  sel.value = PRACTICE[settings.ptheme] ? settings.ptheme : 'any';
  for (const b of $('diff-pick').querySelectorAll('button')) b.setAttribute('aria-checked', String(b.dataset.diff === settings.pdiff));
  renderThemeTries();
  if (!pzFail) setTimeout(() => loadPuzzles().then(() => { dailyBoards(); if (homeOpen && homeMode === 'puzzle') { $('pz-daily-board').hidden = !dailyKey; renderThemeTries(); } }), 300); // in the background, so Start has it (after a failure, only a tap retries)
}

// ---------------------------------------------------------------- courses (DECISIONS §32)
// A line plays on the game screen as a game with mode 'course', saved in its own key ('course'), as a puzzle is. game.cs:
// { course, line, kind ('learn' or 'drill'), uci (the line's moves, so a later edit to the course can't break a line in
// progress), queue (the drill's lines still to come), help (0; 1: the piece is lit; 2: the move is drawn), missed (a wrong
// move or a hint in this drill, recorded the moment it happens), done, fb (your last move: { san, ok }) }. The opponent's
// moves come from the line, with the puzzles' timing; nothing asks the engine. Progress is the 'courses' key (store.update).
let cview = null, cmatch = null, coursesFrom = 'Home', coursesGo = null; // the Courses screen: the course open on it, and what its button starts
const courseData = () => store.load('courses');
const mineAt = (n) => moverAt(n) === playerSide();
const wrongOn = () => { const n = game.moves.length; if (inEnding()) return !!game.cs.back; return n > 0 && game.moves[n - 1] !== game.cs.uci[n - 1]; }; // a wrong move, waiting to go back
// The course and line of a save, with the line read (moves, SAN, notes). A line this release doesn't have, or has
// changed since the save, still plays: its saved moves, without notes.
function lineOf(g = game) {
  if (g.cs.plan) return { c: plans, l: lineById(plans, g.cs.line) };
  if (g.cs.ending) return { c: endings, l: lineById(endings, g.cs.line) };
  const c = g.cs.course === plans.id ? legacyPlans : courseById(g.cs.course), l = lineById(c, g.cs.line), r = l && readLine(c, l);
  if (r && r.uci.join() === g.cs.uci.join()) return { c, l, r };
  const p = new Position(g.fen), sans = g.cs.uci.map((u) => { const m = p.moveFromUci(u); if (!m) return u; const t = p.san(m); p.make(m); return t; });
  return { c: c || { id: g.cs.course, name: 'Course', side: g.color }, l: { id: g.cs.line, name: l ? l.name : 'Line', end: '' }, r: { fen: g.fen, sans, uci: g.cs.uci, notes: [] } };
}
// [your moves played, your moves in the line] for a save, after its first n plies.
function courseCount(g, n = g.moves.length) {
  const w = g.fen.split(' ')[1] === 'b' ? 1 : 0, me = g.color === 'b' ? 1 : 0;
  let k = 0, all = 0;
  g.cs.uci.forEach((_, i) => { if (((w + i) & 1) === me) { all++; if (i < n) k++; } });
  return [k, all];
}
// A move as the notes write it: Black's with an ellipsis.
const noteSan = (r, i) => (((r.fen.split(' ')[1] === 'b' ? 1 : 0) + i) & 1 ? '…' : '') + r.sans[i];
// The note box: n right moves on the board. Before your move in Learn: the opponent's last move and its note (dim), then
// your move and why. In a drill your move's note shows once you've played it, or when help draws the move; the
// opponent's notes stay hidden (they'd give the answer away). After a line, what to remember.
function noteHtml(c, l, r, n, { kind, help = 0, wrong = '', done = false, colour = lineSide(c, l), branch = '' }) {
  const start = r.fen.split(' ')[1] === 'b' ? 1 : 0, mine = (i) => ((start + i) & 1) === (colour === 'b' ? 1 : 0);
  if (done) return `<b>Remember</b> ${l.end}`;
  if (wrong && kind === 'learn') return `${offLine(wrong, branch)} In this line, play <b>${noteSan(r, n)}</b>.`;
  if (wrong) return `Not ${wrong}. Try again.`;
  if (n < r.sans.length && mine(n)) {
    const them = kind === 'learn' && n > 0 && r.notes[n - 1] ? `<span class="them">${noteSan(r, n - 1)} ${r.notes[n - 1]}</span> ` : '';
    const level = kind === 'learn' ? 2 : help;
    if (level === 2) return `${them}${r.notes[n] ? `<b>${noteSan(r, n)}</b> ${r.notes[n]}` : `Play <b>${noteSan(r, n)}</b>.`}`;
    return level === 1 ? 'The piece to move is lit.' : 'Your move: play the line from memory.';
  }
  if (n > 0 && mine(n - 1) && r.notes[n - 1]) return `<b>${noteSan(r, n - 1)}</b> ${r.notes[n - 1]}`;
  return n ? '' : `<span class="them">${c.name}: ${l.name}.</span>`;
}
// One lesson spans independent boards. Save even the feedback between boards.
function renderPrinciple() {
  const C = game.cs, P = C.plan, b = exercise(C), stage = stageName(C);
  const l = lineById(plans, C.line), note = $('course-note');
  const count = P.order.length > 1 ? ` · ${P.index + 1}/${P.order.length}` : '';
  $('feedback').innerHTML = fbShown = `<span>${l.name}</span><span class="pz-goal">${stage}${count}</span>`;
  const text = P.feedback || (stage === 'Discover' ? b.clue : 'What should you prioritise?');
  let html = stage === 'Discover' && !P.feedback ? `<p>${l.takeaway}</p>` : '';
  html += `<p>${esc(text)}</p>`;
  if (P.phase === 'choose') {
    html += P.choices.map(i => `<button data-option="${i}" ${i === P.selected ? 'disabled' : ''}>${b.choices[i][0]}</button>`).join('');
  } else if (P.phase === 'move') {
    html += `<b>${b.choices[0][0]}</b><p>Try a move as ${game.color === 'w' ? 'White' : 'Black'}.</p>`;
  } else if (C.done && l === mixed) {
    const topics = P.missed.map(i => principles[i].name);
    html += `<b>${6 - topics.length}/6 · ${passed(C) ? 'Challenge passed' : 'Try again · 5 needed'}</b><p>${topics.length ? 'Review ' + topics.join(' · ') : 'All six plans found without help.'}</p>`;
  } else if (C.done) {
    html += `<b>Remember this</b><p>${l.takeaway}</p><small>${passed(C) ? 'Lesson mastered' : 'Review due · solve without help'}</small>`;
  } else {
    html += `<b>${P.missed.includes(P.order[P.index]) ? 'Solved with help' : 'Well spotted'}</b><p>Tap Next for another position.</p>`;
  }
  if (html !== noteShown) {
    note.innerHTML = noteShown = html;
    note.scrollTop = 0;
  }
}

// Separate prompts, answer buttons and examples when announcing the panel.
function spokenPrinciple() {
  const parts = Array.from($('course-note').children, el => el.textContent);
  if (hint && game.cs.plan.phase === 'move' && hint.to >= 0) parts.push(hint.spoken);
  return parts.join(' ');
}

function refreshPrinciple() {
  const C = game.cs, P = C.plan;
  if (P.phase === 'result') {
    game.result = { result: '*', reason: 'course' };
    C.done = P.index + 1 === P.order.length;
    if (C.done) game.endedAt = Date.now();
  }
  if (!persist()) return;
  if (C.done) store.update('courses', d => recordSession(d, C, game.endedAt));
  selected = -1;
  hint = courseHint();
  computeLegal();
  renderAll();
  announce(spokenPrinciple());
}

function principleMove(m) {
  const C = game.cs;
  if (C.plan.phase !== 'move') return;
  const san = pos.san(m);
  if (tryPlanMove(C, pos.uci(m))) {
    appendMove(m);
    sound.move(san);
  }
  C.plan.feedback = san + ' · ' + C.plan.feedback;
  refreshPrinciple();
}

function principleHint(C) {
  const level = stageName(C) === 'Discover' ? 3 : C.help;
  if (level < 2) return null;
  const m = pos.moveFromUci(Object.keys(exercise(C).moves)[0]);
  return { from: moveFrom(m), to: level === 3 ? moveTo(m) : -1, spoken: spoken(pos.san(m)) };
}

function principleRow(l, i, data, now) {
  const st = lineState(data, lineKey(plans.id, l.id), now);
  const locked = l === mixed && !unlocked(data);
  const detail = locked ? 'Locked · master the six lessons first'
    : st.state === 'due' ? 'Review due' : st.done ? 'Mastered · review ' + dueText(st.due, now)
    : l === mixed ? 'Six positions · solve five without help' : 'Four positions · learn and practise';
  return `<li class="line-item"><button class="rung${st.done ? ' climbed' : ''}" data-line="${l.id}" ${locked ? 'disabled' : ''}>
    <span class="rung-no">${i + 1}</span><span class="rung-text"><span class="rung-name">${l.name}</span><small>${detail}</small></span>
    ${st.done ? '<i class="rung-won" aria-hidden="true"></i>' : ''}</button>
    ${st.state !== 'new' && l !== mixed ? `<button class="relearn" data-learn="${l.id}">Learn again</button>` : ''}</li>`;
}

function endingRow(l, i, data, now) {
  const st = lineState(data, lineKey(endings.id, l.id), now), small = st.state === 'new' ? ENDING_WORDS[l.goal][2] : !st.done ? 'Played through · drill it to learn it' : st.state === 'due' ? 'Learnt · due for a drill' : `Learnt · next drill ${dueText(st.due, now)}`;
  return `<li class="line-item"><button class="rung${st.done ? ' climbed' : ''}" data-line="${l.id}" aria-label="${l.name}. ${small}. ${st.state === 'new' ? 'Learn it' : 'Drill it'}.">`
    + `<span class="rung-no" aria-hidden="true">${i + 1}</span><span class="rung-text"><span class="rung-name">${l.name}</span><small>${small}</small></span>`
    + (st.state === 'due' ? '<b class="rung-next" aria-hidden="true">Due</b>' : st.done ? '<i class="rung-won" aria-hidden="true"></i>' : '') + '</button>'
    + (st.state === 'new' ? '' : `<button class="relearn" data-learn="${l.id}" aria-label="Learn ${l.name} again">Learn again</button>`) + '</li>';
}

// REVIEW.md 18 December rank 5: in Learn a move off the line is a different line, not a mistake. Where the course
// branches there, the move starts another of its lines, named from the course itself.
function branchOf(c, l, moves) { // the course's other lines (same start, same side) that play `moves`: { name, note }
  if (!c?.lines) return null;
  const at = moves.join(), other = c.lines.filter((x) => x !== l && x.fen === l.fen && lineSide(c, x) === lineSide(c, l) && readLine(c, x).uci.slice(0, moves.length).join() === at);
  if (!other.length) return null;
  // One line: its own note on that move says what it's for (the contrast, as authored). Several: just their names.
  return { name: other.map((x) => x.name).join(' or '), note: other.length === 1 ? readLine(c, other[0]).notes[moves.length - 1] || '' : '' };
}
const offLine = (wrong, b) => (b ? `${wrong} leads to ${b.name}, also in this course${b.note ? `: ${b.note}` : '.'}` : `${wrong} is a different line.`);
// ---- an ending (DECISIONS.md#endings): played out against the engine, from a position, until it's won, held or lost.
// game.cs: { course, line, kind, ending (its goal), queue, help (0; 1: the method; 2: the move, in play), play, missed, done,
// lost (fifty moves went by), fb (your last move: { san, ok, why }), back (moves waiting to go back) }. Learn says the
// method all along; a drill only when you ask. One search judges your move and finds the reply.
const ENDING_WORDS = { mate: ['Still winning', 'Only a draw', 'Give checkmate'], queen: ['Still winning', 'Only a draw', 'Queen the pawn'], hold: ['Holds', 'Loses', 'Hold the draw'] };
function endingNote() {
  if (showing()) return showNote();
  const C = game.cs, { l } = lineOf(), f = C.fb, side = playerSide();
  if (C.lost) return '<b>A draw.</b> Fifty moves went by with nothing taken and no pawn moved. Tap Retry to start again.';
  if (C.done) return `<b>Remember</b> ${l.id === 'bridge' && !pos.count[side << 3 | 5] ? 'Their rook is gone, and king and rook is a win. ' : ''}${l.end}`;
  const { p, now } = adviceNow(), play = C.play && isPlayerTurn() && pos.moveFromUci(C.play), tip = why(l, p, side, play ? now.find((m) => m.uci === C.play) : now[0]);
  if (f?.ok === false) return `${esc(f.why).replace(/…\S+/, '<span class="nw">$&</span>')}${C.back || C.kind === 'drill' && !C.help ? ' Try again.' : ` ${tip}`}`;
  if (play) return `Play <b>${pos.san(play)}</b>. ${tip}`;
  if (C.kind === 'drill' && !C.help) return `<b>${l.ask}</b> Every move is checked. Hint gives you the method, then the move.`;
  const most = adviceNow().left; // said once; then it is the number at the right of the line above
  return `${game.moves.length > 1 ? '' : `<b>${l.ask}</b> ${most && !game.moves.length ? `This plan takes ${plural(most, 'move')} at most. ` : ''}`}${f?.idle ? `<b>${f.idle}</b> keeps the win, but the plan is no closer to its end. ` : ''}${tip}`;
}
// The method's moves for your move: the one to make, or the one just made. { p (the position it is for), now (advise()), left }
let adviceKey = '', adviceWas = null;
function adviceNow() {
  const n = game.moves.length, k = isPlayerTurn() || !n ? n : n - 1, key = `${game.id}:${game.moves.slice(0, k)}`;
  if (key !== adviceKey) {
    const { l } = lineOf(), p = gamePosition(k), side = playerSide();
    adviceWas = { p, now: advise(l, p, side, seenBoards(k)), left: toGo(l, p, side) };
    adviceKey = key;
  }
  return adviceWas;
}
function renderEnding() {
  const C = game.cs, f = C.fb, words = ENDING_WORDS[C.ending], left = (100 - pos.half) >> 1;
  const mark = f && (f.ok ? f.idle ? 'book' : 'good' : f.ok === false ? 'mistake' : 'book');
  const go = !C.done && (C.kind === 'learn' || C.help) && !C.back && adviceNow().left;
  const head = showing() ? `<span>${showStep().t}</span><span class="pz-goal">${C.show + 1}/${stepsOf(lineOf().l).length}</span>`
    : (f ? `<span class="k-${mark}">${f.san}${f.ok === undefined ? '' : ` ${kicon(mark)}<b>${f.ok && f.idle ? 'No closer' : words[f.ok ? 0 : 1]}</b>`}</span>` : `<span>${words[2]}</span>`)
    + (C.lost ? '<span class="k-inaccuracy"><b>Drawn</b></span>' : C.done ? (C.missed ? '<span class="k-inaccuracy"><b>Missed</b></span>' : `<span class="k-best"><b>${C.kind === 'learn' ? 'Done' : 'Clean'}</b></span>`)
      : left <= 20 ? `<span class="pz-goal">${plural(left, 'move')} left</span>` : go ? `<span class="pz-goal">${go} to go</span>` : '');
  if (head !== fbShown) $('feedback').innerHTML = fbShown = head;
  const note = endingNote();
  if (note !== noteShown) { $('course-note').innerHTML = noteShown = note; $('course-note').scrollTop = 0; $('read-note').disabled = false; }
}

// ---- the plan and the example, over the ending (DECISIONS.md#endings). cs.show is the step on the board; the game itself
// stays as it was, so a release that doesn't know the field just goes on with it. Looking is never a miss in Learn.
const showStep = () => stepsOf(lineOf().l)[game.cs.show];
let showMid = 0; // the timer, while your move has been played and the reply is to come
const themHtml = (s) => (s.them ? `<span class="them">${new Position(s.fen).side === WHITE ? '…' : ''}${s.them}</span> ` : '');
const showNote = (s = showStep()) => `${themHtml(s)}${s.san ? `<b>${s.san}.</b> ` : ''}${s.text}`;
function showSpeech() {
  const s = showStep(), said = s.marks.map((m) => m.say).join('; ');
  return `${s.t}, ${game.cs.show + 1} of ${stepsOf(lineOf().l).length}. ${s.them ? `They play ${spoken(s.them)}. ` : ''}${s.san ? `You play ${spoken(s.san)}. ` : ''}${sayNote(s.text)}${!s.san && hint ? ` The arrow shows ${hint.spoken}.` : ''}${said ? ` On the board: ${said}.` : ''}`;
}
function openShow() {
  if (planning) setPlanning(false, true);
  game.cs.show = 0;
  adopt(game); // whatever was going on stops, and a move waiting to go back goes
  persist();
  announce(showSpeech());
}
function closeShow() {
  delete game.cs.show;
  adopt(game);
  persist();
  announce(courseIntro());
}
function showAt(i, opts) {
  clearTimeout(showMid); showMid = 0;
  game.cs.show = i;
  if (!persist()) return;
  pos = new Position(showStep().fen);
  selected = -1;
  hint = courseHint();
  computeLegal();
  renderBoard(opts); renderMoves(); renderStatus(); renderButtons();
  announce(showSpeech());
}
// Next: your move is played, then the reply, and the words move on with it. A second tap doesn't wait for the reply.
function showNext(dropped = false) {
  const s = showStep(), i = game.cs.show + 1, gid = game.id;
  if (s.end) return closeShow();
  if (showMid) return showAt(i);
  if (!s.san) return showAt(i);
  const m = pos.moveFromUci(s.uci);
  const on = (fn) => () => { if (showing() && game.id === gid && game.cs.show === i - 1) fn(); };
  pos.make(m);
  selected = -1; hint = null;
  showMid = -1;
  computeLegal();
  const land = renderBoard({ animate: !dropped, move: m, dropped });
  renderButtons();
  later(land, on(() => sound.move(s.san)));
  showMid = setTimeout(on(() => {
    if (!s.reply) { showAt(i); return; }
    const r = pos.moveFromUci(s.reply), san = pos.san(r);
    showAt(i, { animate: true, move: r });
    later(motion() ? M.move : 0, () => sound.move(san));
  }), land + (s.reply ? PZ.reply : 0));
}
function showBack() { showAt(showMid ? game.cs.show : Math.max(0, game.cs.show - 1)); }
function showAgain() { const at = stepsOf(lineOf().l).findIndex((s) => s.demo); showAt(game.cs.show > at ? at : 0); } // the example again, then the plan
const endingSpeech = () => (showing() ? showSpeech() : sayNote($('course-note').textContent));
function endingMove(m, dropped) {
  const C = game.cs, me = playerSide(), { san } = appendMove(m), end = finished(C.ending, pos, me);
  selected = -1; hint = null; ptint = null;
  C.help = 0; C.play = null;
  C.fb = { san, ok: undefined };
  if (end) { C.fb.ok = true; finishLine(); } else if (end === false) endingLost(1);
  endingShow(m, san, { dropped, mine: true });
}
// The move, on the board and out loud, then whatever comes next.
function endingShow(m, san, { dropped = false, mine = false } = {}) {
  const C = game.cs, gid = game.id;
  if (mine && C.fb.ok !== undefined) ptint = { sq: moveTo(m), ok: C.fb.ok };
  hint = courseHint();
  if (!persist()) return;
  computeLegal();
  const land = viewPly === null ? renderBoard({ animate: !dropped, move: m, dropped }) : 0;
  renderMoves(); renderCaptures(); renderStatus(); renderButtons();
  later(land, () => { if (!coursed() || game.id !== gid) return; sound.move(san); if (C.back) sound.error(true); else if (C.done && !C.lost) sound.end(true); });
  announce(C.done || C.back ? `${mine ? '' : `${COLOUR[pos.side ^ 1]} played `}${spoken(san)}. ${endingSpeech()}` : mine ? spoken(san) : `${COLOUR[pos.side ^ 1]} played ${spoken(san)}. Your move.${C.kind === 'learn' ? ` ${endingSpeech()}${adviceNow().left ? ` At most ${plural(adviceNow().left, 'move')} to go.` : ''}` : ''}`);
  courseStep(land);
}
// The draw came on the board: your move, or yours and the reply, go back. After fifty moves there's nothing to go back to.
function endingLost(back) {
  const C = game.cs, why = pos.status().reason, f = C.fb;
  f.ok = false;
  if (C.kind === 'drill') missLine();
  if (why === 'fifty') { C.lost = true; finishLine(); return; }
  f.why = why === 'stalemate' ? `${f.san} is stalemate: they aren’t in check and have no move, so it’s a draw.`
    : why === 'threefold' ? `${f.san} brings the same position back a third time, so it’s a draw.` : `${f.san} leaves too little to win with.`;
  C.back = back;
}
let endingSeen = 0; // failed searches for this move
function endingJudge() { // your move is on the board: did it keep the result? And the reply
  const C = game.cs, gid = game.id, n = game.moves.length, me = playerSide(), token = ++engineToken, t0 = performance.now();
  const on = () => token === engineToken && inEnding() && game.id === gid && game.moves.length === n && !homeOpen;
  const f = pos.fen().split(' '); f[4] = '0'; // the position by itself: the count and repeats are the board's to call
  engine.search({ game: `${gid}-judge`, fen: f.join(' '), moves: [], opts: { analyse: true } }, 10000).then((res) => setTimeout(() => {
    if (!on()) return;
    endingSeen = 0;
    const m = pos.moveFromUci(res.move), last = moveTo(gamePosition(n - 1).moveFromUci(game.moves[n - 1]));
    if (!kept(C.ending, res.score)) {
      const mover = pos.side ? '…' : '';
      C.fb.ok = false; C.back = 1;
      C.fb.why = C.ending === 'hold' ? `${C.fb.san} loses: after ${mover}${pos.san(m)} the pawn gets through.` : `${C.fb.san} lets the win go: after ${mover}${pos.san(m)} it’s a draw.`;
      if (C.kind === 'drill') missLine();
      ptint = { sq: last, ok: false };
      if (!persist()) return;
      renderBoard(); renderStatus(); renderButtons();
      sound.error(true);
      announce(endingSpeech());
      courseStep();
      return;
    }
    C.fb.ok = true;
    const was = adviceNow().left, reply = C.ending === 'hold' ? attack(pos, seenBoards()) : m, { san } = appendMove(reply), end = finished(C.ending, pos, me);
    if (end) finishLine(); else if (end === false) endingLost(2); else if (was && adviceNow().left >= was) C.fb.idle = C.fb.san;
    selected = -1; ptint = null;
    endingShow(reply, san);
  }, Math.max(0, PZ.reply - (performance.now() - t0)))).catch((err) => {
    if (!on() || err === 'cancelled') return;
    if (++endingSeen < 3) { endingJudge(); return; }
    endingSeen = 0; // no answer: your move goes back, and it isn't a miss
    C.fb = { san: C.fb.san, ok: false, why: 'The engine didn’t answer, so that move couldn’t be checked.' }; C.back = 1;
    if (!persist()) return;
    renderStatus(); announce(endingSpeech()); courseStep();
  });
}
function seenBoards(n = game.moves.length) { const p = new Position(game.fen), out = [p.fen().split(' ')[0]]; for (const u of game.moves.slice(0, n)) { p.make(p.moveFromUci(u)); out.push(p.fen().split(' ')[0]); } return out; }
function endingBack() {
  for (let i = game.cs.back; i > 0; i--) rewindMove();
  game.cs.back = 0;
  ptint = null; selected = -1; hint = null;
  if (!persist()) return;
  computeLegal();
  renderBoard({ animate: true }); renderMoves(); renderCaptures(); renderStatus(); renderButtons();
  announce(endingSpeech());
}
// Hint: the method first in a drill (Learn says it already), then the method's own move, with its reason. Either is a miss in a
// drill. Rook and pawn has no table, so the engine tries its moves in order and the first that keeps the win is shown. If
// none does, the engine's own move is, and the words say so.
async function endingHelp() {
  const C = game.cs, say = () => { hint = courseHint(); renderBoard(); renderStatus(); renderButtons(); announce(`Hint: ${endingSpeech()}`); };
  if (hintBusy) return;
  C.fb = null;
  if (C.kind === 'drill') missLine();
  if (C.play || C.kind === 'drill' && !C.help) { if (!C.play) game.hints++; C.help ||= 1; if (persist()) say(); return; }
  const { l } = lineOf(), { now } = adviceNow(), show = (uci) => { hintBusy = false; C.help = 2; C.play = uci; game.hints++; if (persist()) say(); };
  if (l.kind !== 'bridge' && now.length) { show(now[0].uci); return; }
  const token = ++engineToken, gid = game.id, n = game.moves.length, on = () => token === engineToken && inEnding() && game.id === gid && game.moves.length === n;
  hintBusy = true; renderButtons();
  try {
    for (const { uci } of now) {
      const p = new Position(pos.fen());
      p.make(p.moveFromUci(uci));
      if (finished(C.ending, p, playerSide())) { show(uci); return; }
      const f = p.fen().split(' '); f[4] = '0';
      const { score } = await engine.search({ game: `${gid}-judge`, fen: f.join(' '), moves: [], opts: { analyse: true } }, 10000);
      if (!on()) return;
      if (kept(C.ending, score)) { show(uci); return; }
    }
    const res = await engine.search({ game: gid, fen: game.fen, moves: game.moves, opts: { analyse: true } }, 10000);
    if (on()) show(res.move);
  } catch { if (token === engineToken) { hintBusy = false; renderStatus(); renderButtons(); } }
}
let noteShown = '';
function renderCourseLine() {
  if (inPrinciple()) return renderPrinciple();
  if (inEnding()) return renderEnding();
  const C = game.cs, { c, l, r } = lineOf(), wrong = wrongOn(), n = game.moves.length - (wrong ? 1 : 0), [k, all] = courseCount(game, n), f = C.fb;
  const off = f && !f.ok && C.kind === 'learn', mark = f && (f.ok ? 'good' : off ? 'book' : 'mistake');
  const left = f ? `<span class="k-${mark}">${f.san} ${kicon(mark)}<b>${f.ok ? 'Right' : off ? 'Different line' : 'Not the line'}</b></span>`
    : `<span>${C.kind === 'learn' ? 'Learn' : 'Drill'} · ${l.name}</span>`;
  const right = !C.done ? `<span class="pz-goal">Move ${Math.min(k + 1, all)} of ${all}</span>`
    : C.kind === 'learn' ? '<span class="pz-goal">Line played</span>' : C.missed ? '<span class="k-inaccuracy"><b>Missed</b></span>' : '<span class="k-best"><b>Clean</b></span>';
  if (left + right !== fbShown) $('feedback').innerHTML = fbShown = left + right;
  const note = noteHtml(c, l, r, n, { colour: game.color, kind: C.kind, help: C.help, wrong: wrong ? sans[n] : '', done: C.done, branch: wrong && C.kind === 'learn' && branchOf(c, l, game.moves) });
  if (note !== noteShown) {
    $('course-note').innerHTML = noteShown = note;
    $('read-note').disabled = !note;
  }
}
// Keep the current instruction first. Learn can also revisit explanations already
// played. A drill must never reveal an opponent note or the next answer.
function readLesson() {
  if (!coursed() || inPrinciple() || !noteShown) return;
  clearTimeout(ptimer); ptimer = 0;
  const C = game.cs, { r } = lineOf(), body = $('lesson-body');
  const paragraph = (html, speech) => `<p><span aria-hidden="true">${html}</span><span class="sr-only">${esc(speech)}</span></p>`;
  if (inEnding()) {
    const { l } = lineOf(), steps = stepsOf(l), part = (s) => paragraph(s.demo ? showNote(s) : `<b>${s.t}.</b> ${s.text}`, sayNote(`${s.demo ? `${s.them ? `They play ${spoken(s.them)}. ` : ''}${s.san ? `You play ${spoken(s.san)}. ` : ''}` : `${s.t}. `}${s.text}`));
    body.innerHTML = paragraph(noteShown, endingSpeech()) + (C.kind === 'drill' && !C.help && !C.missed && !C.done ? '' // a drill from memory: only the words on screen
      : `<h3 class="rec-head">The plan</h3>${steps.filter((s) => !s.demo).map(part).join('')}<h3 class="rec-head">The example</h3>${steps.filter((s) => s.demo).map(part).join('')}`);
    body.scrollTop = 0; openSheet('sheet-lesson'); lastFocus = $('read-note'); return; }
  const wrong = wrongOn(), n = game.moves.length - (wrong ? 1 : 0);
  const offset = r.fen.split(' ')[1] === 'b' ? 1 : 0;
  const annotated = i => {
    const label = moveText([r.sans[i]], i + offset);
    return paragraph(`<b>${label}</b> ${esc(r.notes[i])}`, sayNote(`${label}. ${r.notes[i]}`));
  };
  let html = paragraph(noteShown, sayNote($('course-note').textContent));
  if (C.kind === 'learn') {
    let end = n;
    if (!C.done && !wrong) {
      // Before our turn, separate their reply from the suggested move.
      end = Math.max(0, n - 1);
      if (mineAt(n)) {
        html = n && r.notes[n - 1] ? annotated(n - 1) : '';
        html += r.notes[n] ? annotated(n) : paragraph(`Play <b>${noteSan(r, n)}</b>.`, `Play ${spoken(r.sans[n])}.`);
      } else if (n && r.notes[n - 1]) html = annotated(n - 1);
    }
    let earlier = '';
    for (let i = 0; i < end; i++) if (r.notes[i]) earlier += annotated(i);
    if (earlier) html += `<h3 class="rec-head">Earlier moves</h3>${earlier}`;
  }
  body.innerHTML = html;
  body.scrollTop = 0;
  openSheet('sheet-lesson');
  lastFocus = $('read-note');
}
function courseStatus() {
  const C = game.cs;
  if (showing()) return [showStep().end ? 'Your turn next' : showStep().demo ? 'Example' : 'The plan', false];
  if (C.plan) return [{ choose: 'Choose a plan', move: 'Your move', result: C.done ? 'Finished' : 'Tap Next' }[C.plan.phase], false];
  if (C.lost) return ['Try again', true];
  if (C.done) return [C.kind === 'learn' ? 'Next: drill it' : C.queue.length ? `${C.queue.length} more to drill` : C.ending ? 'Finished' : 'Line complete', false];
  if (wrongOn()) return ['Try again', true];
  return [isPlayerTurn() ? 'Your move' : `${COLOUR[pos.side]} to move`, false];
}
// The help on the board for your move: always the arrow in Learn; in a drill, the piece, then the move, after a mistake or Hint.
function courseHint() {
  if (!coursed() || !isPlayerTurn()) return null;
  if (inPrinciple()) return principleHint(game.cs);
  if (showing()) { const { uci, san } = showStep(), m = uci && !showMid && pos.moveFromUci(uci); return m ? { from: moveFrom(m), to: moveTo(m), spoken: spoken(san || pos.san(m)) } : null; }
  if (inEnding()) { const m = game.cs.play && pos.moveFromUci(game.cs.play); return m ? { from: moveFrom(m), to: moveTo(m), spoken: spoken(pos.san(m)) } : null; }
  const C = game.cs, level = C.kind === 'learn' ? 2 : C.help, m = level ? pos.moveFromUci(C.uci[game.moves.length]) : 0;
  return m ? { from: moveFrom(m), to: level > 1 ? moveTo(m) : -1, spoken: spoken(pos.san(m)) } : null;
}
function helpText() { // what VoiceOver hears at your move
  const C = game.cs, n = game.moves.length, { r } = lineOf(), m = pos.moveFromUci(C.uci[n]);
  if (!m) return '';
  const level = C.kind === 'learn' ? 2 : C.help, from = moveFrom(m);
  if (level === 2) return `Play ${spoken(r.sans[n])}.${r.notes[n] ? ' ' + sayNote(r.notes[n]) : ''}`;
  return level === 1 ? `The piece to move is lit: the ${PIECE_NAMES[pos.board[from] & 7]} on ${sqName(from)}.` : 'Your move.';
}
function lineEndText() {
  const C = game.cs, { l } = lineOf();
  return C.kind === 'learn' ? `Line complete. ${sayNote(l.end)} Next: drill it from memory.`
    : `Line complete${C.missed ? '' : ' with no mistakes'}. ${sayNote(l.end)}${C.queue.length ? ` ${plural(C.queue.length, 'more line')} to drill.` : ''}`;
}
function courseIntro() {
  if (inPrinciple()) return `${stageName(game.cs)}. You play ${game.color === 'w' ? 'White' : 'Black'}. ${spokenPrinciple()}`;
  const C = game.cs, { c, l } = lineOf();
  if (C.ending) return `${C.kind === 'learn' ? 'Learn' : 'Drill'}: ${c.name}, ${l.name}. ${showing() ? '' : `You play ${colourName(game.color)}. `}${endingSpeech()}`;
  return `${C.kind === 'learn' ? 'Learn' : 'Drill'}: ${c.name}, ${sayNote(l.name)}. You play ${game.color === 'w' ? 'white' : 'black'}.${C.done ? ' ' + lineEndText() : isPlayerTurn() ? ' ' + helpText() : ''}`;
}

// A line, from the start: Learn, or a drill with the lines still to come.
function startLine(courseId, lineId, kind, queue = [], session = null, own = false) { // own: an ending, straight to your own turn
  const c = courseById(courseId), l = lineById(c, lineId);
  if (!l || (l === mixed && !unlocked(courseData()))) return;
  const plan = c === plans ? session || startSession(lineId, kind, courseData()) : null;
  const ending = c === endings && l.goal; // Learn's position, then the drill's, either way round
  const r = plan ? exercise({ plan, line: lineId }) : ending ? { fen: kind === 'learn' ? l.fens[0] : Math.random() < 0.5 ? l.fens[1] : mirrored(l.fens[1]) } : readLine(c, l);
  cancelEngine();
  pflip = false;
  const g = {
    id: 'cs-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), mode: 'course', color: plan || ending ? r.fen.split(' ')[1] : lineSide(c, l),
    fen: r.fen, moves: [], result: null, hints: 0, undos: 0, startedAt: Date.now(), endedAt: null,
    cs: { course: c.id, line: l.id, kind, ...(plan ? { plan } : ending ? { ending, ...(kind === 'learn' && !own && { show: 0 }) } : { uci: r.uci.slice() }), queue, help: 0, missed: false, done: false, fb: null },
  };
  settings.mode = 'course'; settings.course = c.id; persistSettings();
  store.adoptGame('course'); // re-sync revision: starting a line deliberately replaces the one stored
  if (planning) setPlanning(false, true);
  game = g;
  if (!persist()) return;
  adopt(g); // the opponent's first move, if it's theirs, plays by itself
  if (motion()) animateScene([{ opacity: 0.3 }, { opacity: 1 }], { duration: M.enter, easing: 'ease-out' });
  announce(courseIntro());
  applyUpdateIfWaiting(); // between lines: an update reloads straight onto this one
}
// When a line is adopted (launch, another tab): a wrong move still on the board goes (its takeback was due).
function settleCourse() {
  if (inPrinciple()) return;
  const C = game.cs;
  if (C.ending) {
    showMid = 0;
    if (C.back) { game.moves = game.moves.slice(0, -C.back); C.back = 0; }
    if (C.show !== undefined && !stepsOf(lineOf().l)[C.show]) delete C.show; // a plan this release tells differently
    return;
  }
  let k = 0;
  while (k < game.moves.length && game.moves[k] === C.uci[k]) k++;
  game.moves = game.moves.slice(0, k);
}
// What happens next, by itself: the opponent's move from the line, or taking back a wrong move. delay: when the last move lands.
function courseStep(delay = 0) {
  clearTimeout(ptimer); ptimer = 0;
  if (!coursed() || inPrinciple() || showing() || homeOpen || readOnly || sheetOpen === 'sheet-lesson') return;
  const C = game.cs, n = game.moves.length, gid = game.id;
  const go = (ms, fn) => { ptimer = setTimeout(() => { ptimer = 0; if (coursed() && game.id === gid && game.moves.length === n && !homeOpen) fn(); }, ms); };
  if (C.ending) {
    if (C.back) go(delay + PZ.takeback * 2, endingBack); // twice as long: there's a reason to read
    else if (!C.done && !isPlayerTurn()) go(delay, endingJudge);
    return;
  }
  if (wrongOn()) { go(delay + PZ.takeback, courseBack); return; }
  if (C.done || n >= C.uci.length || mineAt(n)) return;
  go(delay + (n ? PZ.reply : PZ.firstMove), () => courseReply(pos.moveFromUci(C.uci[n])));
}
function courseReply(m) { // the opponent's move
  const C = game.cs, n = game.moves.length, mover = pos.side, { r } = lineOf();
  const { san } = appendMove(m);
  selected = -1; ptint = null;
  const end = n + 1 === C.uci.length;
  if (end) finishLine();
  hint = courseHint();
  if (!persist()) return;
  computeLegal();
  const land = viewPly === null ? renderBoard({ animate: true, move: m }) : 0;
  renderMoves(); renderCaptures(); renderStatus(); renderButtons();
  later(land, () => { sound.move(san); if (end) sound.end(true); });
  const note = C.kind === 'learn' && r.notes[n] ? ` ${sayNote(r.notes[n])}` : '';
  announce(`${COLOUR[mover]} played ${spoken(san)}.${note} ${end ? lineEndText() : helpText()}`);
  courseStep(land);
}
// Your move: the line's, or it's taken back. In Learn that's all; in a drill it's a miss, and the help goes up a step.
function courseMove(m, { dropped = false } = {}) {
  if (inPrinciple()) return principleMove(m);
  if (showing()) return showNext(dropped);
  if (inEnding()) return endingMove(m, dropped);
  const C = game.cs, i = game.moves.length, gid = game.id, to = moveTo(m), { r } = lineOf();
  const { san, uci } = appendMove(m);
  const ok = uci === C.uci[i], end = ok && i + 1 === C.uci.length;
  selected = -1; hint = null;
  ptint = { sq: to, ok };
  C.fb = { san, ok };
  if (ok) C.help = 0;
  else if (C.kind === 'drill') { C.help = Math.min(2, C.help + 1); missLine(); }
  if (end) finishLine();
  if (!persist()) return;
  computeLegal();
  const land = viewPly === null ? renderBoard({ animate: !dropped, move: m, dropped }) : 0;
  renderMoves(); renderCaptures(); renderStatus(); renderButtons();
  later(land, () => { if (!coursed() || game.id !== gid) return; sound.move(san); if (!ok) sound.error(true); else if (end) sound.end(true); });
  const note = ok && C.kind === 'drill' && r.notes[i] ? ` ${sayNote(r.notes[i])}` : '';
  const { c, l } = lineOf(), branch = !ok && C.kind === 'learn' && branchOf(c, l, game.moves);
  announce(ok ? `${spoken(san)}: right.${note}${end ? ' ' + lineEndText() : ''}`
    : C.kind === 'learn' ? `${offLine(spoken(san), branch)} In this line, play ${spoken(r.sans[i])}.` : `Not ${spoken(san)}.`);
  courseStep(land);
}
function courseBack() { // the wrong move goes back; then the help it earned shows
  rewindMove();
  ptint = null; selected = -1;
  hint = courseHint();
  if (!persist()) return;
  computeLegal();
  renderBoard({ animate: true }); renderMoves(); renderCaptures(); renderStatus(); renderButtons();
  announce(helpText());
}
function missLine() { // recorded at once, so leaving the line can't undo it
  const C = game.cs;
  if (C.missed) return;
  C.missed = true;
  store.update('courses', (d) => markMissed(d, lineKey(C.course, C.line), Date.now()));
}
function finishLine() {
  const C = game.cs, key = lineKey(C.course, C.line), at = Date.now();
  C.done = true; game.result = { result: '*', reason: 'course' }; game.endedAt = at;
  if (C.lost) return; // a drill's miss is recorded already
  if (C.kind === 'learn') store.update('courses', (d) => markLearnt(d, key, at));
  else if (!C.missed) store.update('courses', (d) => markClean(d, key, at));
  else if (!C.queue.includes(C.line)) C.queue.push(C.line); // missed: once more, at the end of this drill
}
// Hint: in Learn it says the move again; in a drill, the piece, then the move (a miss, as a wrong move is).
function courseHelp() {
  const C = game.cs;
  if (game.result || !isPlayerTurn() || viewPly !== null) return;
  if (C.plan) {
    if (stageName(C) === 'Discover') return;
    if (C.help < 3) {
      C.help++; game.hints++; miss(C);
      C.plan.feedback = exercise(C).clue;
      if (C.help === 2) C.plan.feedback += ' Look at ' + Object.keys(exercise(C).moves)[0].slice(0, 2) + '.';
      if (C.help === 3) C.plan.feedback = exercise(C).choices[0][0] + '. Try ' + principleHint(C).spoken + '.';
      refreshPrinciple();
    }
    return;
  }
  if (C.ending) { endingHelp(); return; }
  if (C.kind === 'drill' && C.help < 2) { C.help++; game.hints++; missLine(); if (!persist()) return; }
  hint = courseHint();
  renderBoard(); renderStatus(); renderButtons();
  announce(`Hint: ${helpText()}`);
}
function retryLine() { const C = game.cs; startLine(C.course, C.line, C.kind, C.queue.filter((x) => x !== C.line), null, true); }
// Next, after a line: drill it (after Learn), the drill's next line, or back to the course.
function nextLine() {
  const C = game.cs;
  if (showing()) return showNext();
  if (C.plan) {
    if (C.plan.phase !== 'result') return;
    if (!C.done) return startLine(C.course, C.line, C.kind, C.queue, advance(C.plan));
    if (C.queue.length) return startLine(C.course, C.queue[0], 'drill', C.queue.slice(1));
    return openCourses(C.course);
  }
  if (!C.done || C.lost) return;
  if (C.course === plans.id) return openCourses(C.course);
  if (C.kind === 'learn') startLine(C.course, C.line, 'drill');
  else if (C.queue.length) startLine(C.course, C.queue[0], 'drill', C.queue.slice(1));
  else openCourses(C.course);
}
const unit = (id) => (id === endings.id ? 'ending' : 'line');
const nextLabel = (C) => C.course === plans.id ? 'Back to the course' : (C.kind === 'learn' ? `Next: drill this ${unit(C.course)}` : C.queue.length ? `Next ${unit(C.course)}` : 'Back to the course');
// Play here (§26) from the end of the line: a game against Home's opponent, with your colour, not recorded.
function coursePlayHere() {
  const g = game, go = () => newGame(lastOpp(), g.color, { by: 'course', fen: g.fen, moves: g.moves.slice() });
  const kept = store.loadGame().game; // the game in progress is in storage while a line is on screen
  if (kept && !kept.result && kept.moves.length) { abandoned = go; openSheet('sheet-abandon'); return; }
  go();
}

// ---- the Courses screen: one course with its lines (the list is Home's Courses tab, §34). Over Home, or over the game after a drill.
function openCourses(id = null, line = null) {
  cview = courseById(id) ? id : courseTarget().id;
  cmatch = line; // the line a game's report matched: marked for this visit only (rank 9)
  if (settings.course !== cview) { settings.course = cview; persistSettings(); }
  coursesFrom = homeOpen ? MODULE[homeMode] : 'Game';
  openSub('courses');
}
function keyPosition(c) {
  if (c.kind === 'middlegame') return new Position(c.lines[0].boards[0].fen);
  if (c.kind === 'ending') return new Position(c.lines[2].fens[0]);
  const p = new Position();
  for (const t of c.key.split(' ')) p.make(p.moveFromSan(t));
  return p;
}
const courseDescription = (c) => c.topic || moveText(c.key.split(' '));
const sideName = (c, l) => colourName(lineSide(c, l));
function drillSide(c, ids) {
  const first = sideName(c, lineById(c, ids[0]));
  return ids.some(id => sideName(c, lineById(c, id)) !== first) ? first + ' first' : first;
}
function stepOf(c, data, now) { // what the course's button starts: [label, sub, go]
  const cur = (() => { const s = coursed() ? game : store.loadGame('course').game; return s && s.cs && !s.cs.done && s.cs.course === c.id ? s : null; })();
  if (cur?.cs.plan) return ['Continue · ' + lineById(c, cur.cs.line).name, stageName(cur.cs), resumeCourse];
  if (cur?.cs.ending) return ['Continue · ' + lineById(c, cur.cs.line).name, `${colourName(cur.color)} · ${cur.cs.kind === 'learn' ? 'learning' : 'drilling'}`, resumeCourse];
  if (cur) { const l = lineById(c === plans ? legacyPlans : c, cur.cs.line); return [`Continue · ${l ? l.name : 'your line'}`, `${colourName(cur.color)} · ${c.name} · ${cur.cs.kind === 'learn' ? 'learning' : 'drilling'}`, resumeCourse]; }
  const st = nextStep(data, c, now), first = st.lines[0], n = st.lines.length;
  if (c === plans) {
    const l = lineById(c, first);
    return [l === mixed ? 'Mixed challenge' : (st.kind === 'learn' ? 'Learn · ' : 'Review · ') + l.name,
      l === mixed ? 'Solve five of six without help' : st.kind === 'learn' ? 'Lesson ' + (c.lines.indexOf(l) + 1) + ' of 6' : plural(n, 'review'),
      () => startLine(c.id, first, st.kind, st.lines.slice(1))];
  }
  if (c === endings) {
    const l = lineById(c, first);
    return [st.kind === 'learn' || n === 1 ? `${st.kind === 'learn' ? 'Learn' : 'Drill'} · ${l.name}` : `Drill ${n} endings`, st.kind === 'learn' ? `${ENDING_WORDS[l.goal][2]} · ending ${c.lines.indexOf(l) + 1} of ${c.lines.length}` : st.due ? 'Most overdue first' : 'Nothing due',
      () => startLine(c.id, first, st.kind, st.lines.slice(1))];
  }
  if (st.kind === 'learn') { const l = lineById(c, first); return [`Learn · ${l.name}`, `${sideName(c, l)} · ${c.name} · line ${c.lines.indexOf(l) + 1} of ${c.lines.length}`, () => startLine(c.id, first, 'learn')]; }
  const go = () => startLine(c.id, first, 'drill', st.lines.slice(1));
  // A drill names its course: Home's headline total is every course's.
  return st.due ? [`Drill ${n} ${c.name} line${n === 1 ? '' : 's'}`, `${drillSide(c, st.lines)} · most overdue first`, go] : [n === 1 ? 'Drill the line again' : `Drill all ${n} lines`, `${drillSide(c, st.lines)} · ${c.name} · nothing due`, go];
}
// The course Home's Courses tab starts: the one with a line most overdue, else the last one opened, else the first.
function courseTarget(data = courseData(), now = Date.now()) {
  const due = COURSES.map((x) => ({ x, q: nextStep(data, x, now) })).filter((e) => e.q.kind === 'drill' && e.q.due);
  return due.length ? due.sort((a, b) => data.lines[lineKey(a.x.id, a.q.lines[0])].due - data.lines[lineKey(b.x.id, b.q.lines[0])].due)[0].x : courseById(settings.course) || COURSES[0];
}
let homeCourseGo = null;
function courseFoot() { const [label, sub, go] = stepOf(courseTarget(), courseData(), Date.now()); homeCourseGo = go; return [label, sub]; }
// Home's Courses tab: what's due, and the courses, each opening its lines on the Courses screen.
function renderCourseHome() {
  const data = courseData(), now = Date.now(), ps = COURSES.map((c) => courseProgress(data, c, now)), sum = (k) => ps.reduce((a, p) => a + p[k], 0);
  const next = courseTarget(data, now).id; // the course the pinned button starts (rank 9)
  $('course-status').textContent = sum('due') ? `${plural(sum('due'), [plans, endings].some((x) => ps[COURSES.indexOf(x)].due) ? 'review' : 'line')} due across all courses.` : sum('learnt') ? `${sum('learnt')} of ${sum('lines')} completed. Nothing due today.` : `${COURSES.length} courses. Learn openings, plans and endings.`;
  const rowsFor = (kind) => COURSES.filter((x) => x.kind === kind).map((x) => {
    const p = ps[COURSES.indexOf(x)], moves = courseDescription(x);
    // The right edge is what's due, on every row with work due; a course finished before (§36) says so in its detail
    // and keeps its check and brass edge only while nothing is due.
    const due = p.due ? ` · ${p.due} due` : '', won = (p.complete || p.earlier) && !p.due;
    // Learnt, not "Complete": what's due is a separate count, at the right edge (rank 9).
    const prog = x === plans ? `${p.learnt} of 7 completed` : x === endings ? (p.started ? `${p.learnt} of ${p.lines} endings learnt` : `${p.lines} endings · not started`) : p.complete ? `All ${p.lines} lines learnt` : p.earlier ? `Original lines learnt · ${p.lines - p.learnt} new` : p.started ? `${p.learnt} of ${p.lines} lines learnt` : `${p.lines} lines · not started`;
    return `<li><button class="rung course-row${won ? ' climbed' : ''}" data-course="${x.id}" aria-label="${x.id === next ? 'Up next. ' : ''}${x.name}, for both colours: ${moves}. ${prog}${due}.">`
      + `<span class="thumb" aria-hidden="true">${thumb(keyPosition(x).board, x.side === 'b')}</span>`
      + `<span class="rung-text">${x.id === next ? '<span class="cr-mark" aria-hidden="true">Up next</span>' : ''}<span class="rung-name">${x.name}</span><small>Both colours · ${moves}</small><small class="cr-prog">${prog}</small></span>`
      + (p.due ? `<b class="rung-next" aria-hidden="true">${p.due} due</b>` : won ? '<i class="rung-won" aria-hidden="true"></i>' : '') + '</button></li>';
  }).join('');
  $('course-list').innerHTML = rowsFor('opening');
  $('middlegame-list').innerHTML = rowsFor('middlegame');
  $('ending-list').innerHTML = rowsFor('ending');
}
function renderCourses() {
  const data = courseData(), now = Date.now(), c = courseById(cview) || courseTarget(data, now), back = $('courses').querySelector('[data-back]');
  back.querySelector('span').textContent = coursesFrom;
  back.setAttribute('aria-label', `Back to ${coursesFrom.toLowerCase()}`);
  $('courses-title').textContent = c.name;
  $('course-info').hidden = !c.info; // an opening's "i" page; Middlegame Principles has none
  $('course-info').setAttribute('aria-label', `About the ${c.name}`);
  const p = courseProgress(data, c, now), moves = courseDescription(c);
  const due = p.due ? ` ${plural(p.due, 'line')} due for a drill.` : '';
  const status = c === plans ? `${p.learnt} of 7 completed · ${plural(p.due, 'review')} due` : c === endings ? (p.started ? `${p.learnt} of ${p.lines} endings learnt · ${p.due} due for a drill` : `${p.lines} endings. Learn one, then drill it from a new position.`) : p.complete ? `Complete: all ${p.lines} lines learnt.${due}`
    : p.earlier ? `${p.learnt} of ${p.lines} lines learnt.${p.fresh ? ` ${plural(p.fresh, 'new line')} to learn.` : ''}${due}`
    : p.started ? `${p.learnt} of ${p.lines} lines learnt.${due}` : `${p.lines} lines. Learn one, then drill it from memory.`;
  const rows = c.lines.map((l, i) => {
    if (c === plans) return principleRow(l, i, data, now);
    if (c === endings) return endingRow(l, i, data, now);
    const st = lineState(data, lineKey(c.id, l.id), now), r = readLine(c, l), mine = courseCount({ fen: r.fen, color: lineSide(c, l), cs: { uci: r.uci } }, 0)[1];
    const small = st.state === 'new' ? `New · ${plural(mine, 'move')} to learn` : !st.done ? 'Played through · drill it to learn it'
      : st.state === 'due' ? 'Learnt · due for a drill' : `Learnt · next drill ${dueText(st.due, now)}`;
    return `<li class="line-item"><button class="rung${st.done ? ' climbed' : ''}" data-line="${l.id}" aria-label="${l.id === cmatch ? 'From your game. ' : ''}${l.name}. Play as ${sideName(c, l)}. ${small}. ${st.state === 'new' ? 'Learn it' : 'Drill it'}.">`
      + `<span class="rung-no" aria-hidden="true">${i + 1}</span><span class="rung-text">${l.id === cmatch ? '<span class="cr-mark" aria-hidden="true">From your game</span>' : ''}<span class="rung-name">${l.name}</span><small>${sideName(c, l)} · ${small}</small></span>`
      + (st.state === 'due' ? '<b class="rung-next" aria-hidden="true">Due</b>' : st.done ? '<i class="rung-won" aria-hidden="true"></i>' : '') + '</button>'
      + (st.state === 'new' ? '' : `<button class="relearn" data-learn="${l.id}" aria-label="Learn ${l.name} again as ${sideName(c, l)}">Learn again</button>`) + '</li>';
  });
  const section = (id, title, items) => `<section aria-labelledby="${id}"><h3 class="rec-head" id="${id}">${title}</h3><ul class="rungs lines-list">${items.join('')}</ul></section>`;
  const groups = c === plans || c === endings ? section('cs-lines', c === plans ? 'Lessons' : 'Endings', rows) : [c.side, c.side === 'w' ? 'b' : 'w'].map(side =>
    section('cs-' + side, 'Play as ' + colourName(side), rows.filter((_, i) => lineSide(c, c.lines[i]) === side))).join('');
  $('courses-body').innerHTML = `<div class="course-head"><span class="thumb" aria-hidden="true">${thumb(keyPosition(c).board, c.side === 'b')}</span>`
    + `<div><p class="course-side">Play both colours</p><p class="course-moves">${moves}</p></div></div>`
    + `<p class="course-about">${c.kind !== 'opening' ? '' : '<b>As ' + sideName(c) + '</b> · '}${c.about}</p><p class="ladder-status">${status}</p>`
    + groups;
  const [label, sub, go] = stepOf(c, data, now);
  coursesGo = go;
  $('courses-play-label').textContent = label; $('courses-play-sub').textContent = sub;
  $('courses-play').setAttribute('aria-label', `${label}. ${sub}.`);
}
// An opening's "i" page (DECISIONS → Courses): a sheet over the course screen, so Close finds it exactly as it was.
function openInfo() {
  const nw = (t) => t.replace(/\S*…\S+|\b[a-h]-(?:file|pawn)s?\b/g, '<span class="nw">$&</span>'); // never break a move after its ellipsis, or "h-pawn"
  const c = courseById(cview), i = c.info, item = ([lead, text]) => `<li><b>${nw(lead)}</b> ${nw(text)}</li>`;
  $('info-title').textContent = c.name;
  $('sheet-info').setAttribute('aria-label', `About the ${c.name}`); // named as the "i" that opened it
  $('info-body').innerHTML = `<h3 class="rec-head">Overview</h3><p>${nw(i.overview)}</p>`
    + `<h3 class="rec-head">Three principles</h3><ol>${i.principles.map(item).join('')}</ol>`
    + `<h3 class="rec-head">Purpose</h3><p>${nw(i.purpose)}</p>`
    + `<h3 class="rec-head">Middlegame themes</h3><ul>${i.themes.map(item).join('')}</ul>`;
  $('info-body').scrollTop = 0;
  openSheet('sheet-info');
}
// Leaving the Courses screen for the board: over Home, Home closes too.
function fromCourses(go) { closeSub(false); if (homeOpen) closeHome(go); else go(); }
const resumeCourse = () => { const go = () => { if (!coursed()) { const s = store.adoptGame('course').game; if (s) { adopt(s); announce(courseIntro()); } } }; if (homeOpen) closeHome(go); else go(); };
const M = LOOK.motion;
document.documentElement.style.setProperty('--mark', LOOK.plan.mark);
const motion = () => !reducedMotion.matches;
const later = (ms, fn) => (ms > 0 ? setTimeout(fn, ms) : fn());
// Every animation of the board's scene starts with a style change of the scene's own. Without it, Chromium animated the
// scene from a style that still carried the inert of a sheet or screen closed since (the result card, then Rematch, then
// the board's turn), and no square took a tap until something restyled it (duo.spec's rematch test).
let sceneN = 0;
const animateScene = (frames, opts) => { const sc = $('scene'); sc.style.setProperty('--n', ++sceneN); return sc.animate(frames, opts); };
const sqEls = [];
let pcs = [];
let spinning = null;
// Two-player games (§21): with Turn the board on, the side at the bottom (`seat`) follows the player to move once
// each move lands; with it off, the board is fixed (White at the bottom, and Flip works as usual).
let seat = WHITE;
const flipped = () => (!game ? settings.flip : duo() ? (settings.turn ? seat === BLACK : settings.flip) : (seatColour() === 'b') !== (lesson() ? pflip : settings.flip));
const bottomSide = () => (flipped() ? BLACK : WHITE);
const sqAt = (v) => (flipped() ? (v >> 3) * 16 + (7 - (v & 7)) : (7 - (v >> 3)) * 16 + (v & 7));
const visOf = (sq) => (flipped() ? { x: 7 - (sq & 7), y: sq >> 4 } : { x: sq & 7, y: 7 - (sq >> 4) });

function buildBoard() {
  const frag = document.createDocumentFragment();
  for (let v = 0; v < 64; v++) {
    const b = document.createElement('button');
    b.className = 'sq' + (((v >> 3) + v) & 1 ? ' d' : '');
    b.dataset.v = v;
    sqEls.push(b);
    frag.append(b);
  }
  $('squares').append(frag);
}


let coordKey = '';
function renderCoords() {
  const key = String(flipped());
  if (key === coordKey) return;
  coordKey = key;
  for (let v = 0; v < 64; v++) {
    const sq = sqAt(v), el = sqEls[v];
    el.textContent = '';
    if ((v & 7) === 0) el.insertAdjacentHTML('beforeend', `<span class="cr" aria-hidden="true">${1 + (sq >> 4)}</span>`);
    if (v >> 3 === 7) el.insertAdjacentHTML('beforeend', `<span class="cf" aria-hidden="true">${'abcdefgh'[sq & 7]}</span>`);
  }
}

function displayPosition() {
  if (demo) return demo.pos; // the coach's Show me
  if (trying) return trying.pos; // Try again (§28): the position before your move, and your attempt
  return viewPly === null ? pos : gamePosition(viewPly);
}

// Renders the position; returns when (ms) the moving piece lands, for sounds and effects.
function renderBoard({ animate = false, move = 0, dropped = false } = {}) {
  if (!game) return 0;
  renderCoords();
  const p = displayPosition();
  const ply = viewPly === null ? game.moves.length : viewPly;
  const last = showing() ? showStep().was : demo ? demo.last : trying?.move || (ply > 0 ? game.moves[ply - 1] : null);
  const lastFrom = last ? (last.charCodeAt(0) - 97) + 16 * (last.charCodeAt(1) - 49) : -1;
  const lastTo = last ? (last.charCodeAt(2) - 97) + 16 * (last.charCodeAt(3) - 49) : -1;
  const checkSq = p.inCheck() ? p.kings[p.side] : -1;
  const key = `${game.id}:${ply}${demo ? `:${demo.sans.length}` : ''}${showing() ? `:${game.cs.show}` : ''}`;
  if (marks.key !== key) { marks = { key, arrows: [], squares: new Set() }; planFrom = -1; erasing = false; } // a new position starts a clean plan
  const targets = new Map();
  ideas = ideasNow();
  if (selected >= 0) for (const m of legal) if (moveFrom(m) === selected) targets.set(moveTo(m), true);
  for (let v = 0; v < 64; v++) {
    const sq = sqAt(v), el = sqEls[v], pc = p.board[sq];
    const tgt = targets.has(sq), cls = el.classList;
    cls.toggle('last', sq === lastFrom || sq === lastTo);
    cls.toggle('sel', sq === selected);
    cls.toggle('check', sq === checkSq);
    cls.toggle('hint', !!hint && (sq === hint.from || sq === hint.to));
    cls.toggle('pz-ok', !!ptint && ptint.ok && sq === ptint.sq); // puzzles: the square of your last move, right or wrong
    cls.toggle('pz-no', !!ptint && !ptint.ok && sq === ptint.sq);
    cls.toggle('tgt', tgt && settings.legal);
    cls.toggle('occ', tgt && !!pc);
    cls.toggle('mark', marks.squares.has(sq));
    cls.toggle('pfrom', sq === planFrom);
    let label = sqName(sq) + (pc ? `, ${pc >> 3 ? 'black' : 'white'} ${PIECE_NAMES[pc & 7]}` : '');
    if (sq === selected) label += ', selected';
    if (tgt) label += pc ? ', capture' : ', move here';
    if (sq === checkSq) label += ', in check';
    for (const m of ideas) if (IDEA[m.t] && covers(m, sq)) label += `, ${IDEA[m.t]}`;
    if (marks.squares.has(sq)) label += ', marked';
    if (sq === planFrom) label += ', arrow starts here';
    for (const [f, t] of marks.arrows) if (f === sq) label += `, arrow to ${sqName(t)}`; else if (t === sq) label += `, arrow from ${sqName(f)}`;
    el.setAttribute('aria-label', label);
  }
  syncPieces2d(p.board, animate && motion(), move, dropped);
  renderArrow();
  return animate && motion() && !dropped ? M.move : 0;
}

// ---- 2D: the first release's pieces, as they were (vector art from pieces.js, sliding on a CSS transition),
// plus one fix: when the board's orientation changes (flip, or a new game with the other colour), pieces that didn't
// move are put on their new squares too. The first release left them where they were.
let flip2d = null;
function place2d(el, sq, anim) {
  const { x, y } = visOf(sq);
  el.classList.toggle('anim', anim);
  el.style.transform = `translate(${x * 100}%, ${y * 100}%)`;
}
function syncPieces2d(board, animate, move, dropped) {
  const want = [];
  for (let sq = 0; sq < 120; sq++) {
    if (sq & 0x88) { sq += 7; continue; }
    if (board[sq]) want.push({ sq, code: code(board[sq]) });
  }
  const reorient = flip2d !== flipped();
  flip2d = flipped();
  const left = new Set(pcs), next = [];
  const take = (w, item, anim) => {
    left.delete(item);
    if (item.code !== w.code) { item.el.className = 'pc p-' + w.code; item.code = w.code; }
    item.el.classList.toggle('top', anim && item.sq !== w.sq);
    if (item.sq !== w.sq || !anim) place2d(item.el, w.sq, anim && item.sq !== w.sq);
    item.sq = w.sq;
    next.push(item);
  };
  // 1. unchanged pieces
  const rest = [];
  for (const w of want) {
    const same = [...left].find((it) => it.sq === w.sq && it.code === w.code);
    if (same) { left.delete(same); same.el.classList.remove('top'); if (reorient) place2d(same.el, w.sq, false); next.push(same); } else rest.push(w);
  }
  // 2. the piece that just moved (keeps its element through promotion)
  if (move) {
    const from = moveFrom(move), to = moveTo(move);
    const item = [...left].find((it) => it.sq === from);
    const wi = rest.findIndex((w) => w.sq === to);
    if (item && wi >= 0) { take(rest[wi], item, animate && !dropped); if (dropped) item.el.classList.remove('anim', 'drag'); rest.splice(wi, 1); }
  }
  // 3. other movers (castling rook, takebacks): nearest element with the same piece
  for (const w of rest) {
    let best = null, bd = 99;
    for (const it of left) {
      if (it.code !== w.code) continue;
      const d = Math.abs((it.sq & 7) - (w.sq & 7)) + Math.abs((it.sq >> 4) - (w.sq >> 4));
      if (d < bd) { bd = d; best = it; }
    }
    if (best) take(w, best, animate);
    else {
      const el = document.createElement('div');
      el.className = 'pc p-' + w.code;
      place2d(el, w.sq, false);
      $('pieces').append(el);
      next.push({ el, sq: w.sq, code: w.code });
    }
  }
  // 4. captured/removed pieces fade out under the arriving piece
  for (const it of left) {
    if (animate) { it.el.classList.add('gone'); setTimeout(() => it.el.remove(), 180); } else it.el.remove();
  }
  pcs = next;
}

function flipBoard() {
  selected = -1;
  if (duo() && settings.turn) seat ^= 1; else if (lesson()) pflip = !pflip; else { settings.flip = !settings.flip; persistSettings(); }
  reoriented();
  announce(`Board flipped. ${COLOUR[bottomSide()]} is at the bottom.`);
}
function reoriented() { coordKey = ''; renderBoard(); renderOpponent(); renderCaptures(); renderStatus(); }
// 2D: the board rotates half a turn as one layer while each piece counter-rotates, so pieces stay upright and end
// exactly where the turned board draws them. Compositor-only (transforms), and any tap finishes it at once.
function turn2d(ms, done) {
  const b = $('board'), easing = 'cubic-bezier(.45,0,.25,1)';
  const anims = [animateScene([{ transform: 'none' }, { transform: 'rotate(90deg) scale(0.72)' }, { transform: 'rotate(180deg)' }], { duration: ms, easing })]; // smaller mid-turn, so its corners stay inside the frame
  for (const it of pcs) anims.push(it.el.animate([{ transform: it.el.style.transform }, { transform: `${it.el.style.transform} rotate(-180deg)` }], { duration: ms, easing }));
  b.classList.add('spinning');
  const end = () => { if (!spinning) return; spinning = null; for (const a of anims) a.cancel(); b.classList.remove('spinning'); done(); };
  spinning = { finish: end };
  anims[0].onfinish = end;
}
function turnTo(side) {
  if (seat === side) return;
  if (spinning) spinning.finish();
  const done = () => { seat = side; reoriented(); };
  if (!motion()) { done(); animateScene([{ opacity: 0.25 }, { opacity: 1 }], { duration: M.swap, easing: 'ease-out' }); }
  else turn2d(M.turn2d, done);
}
// After a move (or an undo) lands, the board turns to the player to move. Not while a finger is on the board or the
// promotion picker is open: then it waits for them.
let turnTimer = 0;
function turnSoon(land) {
  clearTimeout(turnTimer); turnTimer = 0;
  if (!duo() || !settings.turn) return;
  const gid = game.id, ply = game.moves.length;
  const go = () => {
    turnTimer = 0;
    if (!game || game.id !== gid || game.moves.length !== ply || game.result || viewPly !== null) return;
    if (drag || pdrag || promoPending) { turnTimer = setTimeout(go, 150); return; }
    turnTo(pos.side);
  };
  if (!land && motion()) land = M.move; // the 2D slide (--move-ms)
  turnTimer = setTimeout(go, land + (motion() ? M.turnPause : 450));
}
// Leaving the board for Home, Records or Settings: a turn that's due or under way is finished at once, so coming back finds
// the board settled, facing the player to move, and the first tap lands where it's aimed.
function settleTurn() {
  if (spinning) spinning.finish();
  if (!turnTimer) return;
  clearTimeout(turnTimer); turnTimer = 0;
  if (duo() && settings.turn && !game.result && seat !== pos.side) { seat = pos.side; reoriented(); }
}
function setTurn(on) { // the Turn the board switch, on Home or in Options: the board stays where it is now
  const cur = game ? bottomSide() : WHITE;
  settings.turn = on;
  if (duo()) { if (on) seat = game.result ? cur : pos.side; else settings.flip = cur === BLACK; }
  persistSettings();
  if (duo()) reoriented();
  if (homeOpen) renderStart();
}

function renderArrow() {
  let html = '';
  const mk = game && !trying && !demo && markAt(shownPly())?.better, arrow = hint && hint.to >= 0 && viewPly === null && !demo ? hint : mk; // a puzzle's second hint marks only the piece
  const block = coachArrow() || (trying?.why?.ray && trying.pun); // Try again: the punishing piece's path, through the move that blocks it
  $('arrows').classList.toggle('better', !!mk); // review: the engine's move, in green
  if (arrow || block) {
    const r = block || arrow, a = visOf(r.from), b = visOf(r.to), col = block ? 'rgba(220,70,60,.8)' : mk ? 'rgba(40,170,80,.85)' : 'rgba(60,150,255,.85)';
    const x1 = a.x + 0.5, y1 = a.y + 0.5, x2 = b.x + 0.5, y2 = b.y + 0.5;
    const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
    const ex = x2 - ux * 0.32, ey = y2 - uy * 0.32;
    html = `<defs><marker id="ah" viewBox="0 0 4 4" refX="1.2" refY="2" markerWidth="3" markerHeight="3" orient="auto"><path d="M0 0L4 2L0 4Z" fill="${col}"/></marker></defs>
    <line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke="${col}" stroke-width="0.17" stroke-linecap="round" marker-end="url(#ah)"/>`;
  }
  $('arrows').innerHTML = ideaSvg() + html + planSvg();
}

// What an ending's words name, drawn on the board: a fence, a box, crossed squares, ringed squares, a knight's move apart.
// Each has a shape of its own, and its squares' names say the same.
let ideas = [];
const IDEA = { line: 'on the marked line', box: 'in the box', x: 'crossed', ring: 'ringed' };
const covers = (m, sq) => (m.t === 'x' || m.t === 'ring' ? m.s.includes(sq) : [0, 4].every((d) => { const [a, b, s] = [m.s[0], m.s[1], sq].map((v) => (v >> d) & 7); return s >= Math.min(a, b) && s <= Math.max(a, b); }));
function ideasNow() {
  if (!inEnding() || viewPly !== null) return [];
  if (showing()) return showMid ? ideas : showStep().marks;
  const C = game.cs, { l } = lineOf();
  if (C.back || C.lost || !(C.kind === 'learn' || C.help || C.done)) return [];
  const a = isPlayerTurn() && adviceNow().now[0], m = isPlayerTurn() && C.play && pos.moveFromUci(C.play);
  if (!m) return marksOf(l, pos, playerSide(), a?.job === 'wait');
  const p = new Position(pos.fen()); // with Hint's move made, so that they show what it is for
  p.make(m);
  return marksOf(l, p, playerSide(), a?.job === 'wait');
}
function ideaSvg() {
  const { colour, edge, width, fill } = LOOK.idea, c = (s) => { const v = visOf(s); return [v.x + 0.5, v.y + 0.5]; };
  const shapes = ideas.map(({ t, s }) => {
    if (t === 'x') return s.map((q) => { const [x, y] = c(q), r = 0.2; return `<path d="M${x - r} ${y - r}l${2 * r} ${2 * r}M${x + r} ${y - r}l${-2 * r} ${2 * r}"/>`; }).join('');
    if (t === 'ring') return s.map((q) => { const [x, y] = c(q); return `<circle cx="${x}" cy="${y}" r=".38"/>`; }).join('');
    if (t === 'knight') return `<path stroke-dasharray=".2 .17" d="M${arrowPts(s[0], s[1]).map((q) => q.join(' ')).join('L')}"/>`;
    const [a, b] = [c(s[0]), c(s[1])], x = Math.min(a[0], b[0]) - 0.45, y = Math.min(a[1], b[1]) - 0.45;
    return `<rect x="${x}" y="${y}" width="${Math.abs(a[0] - b[0]) + 0.9}" height="${Math.abs(a[1] - b[1]) + 0.9}" rx=".12"${t === 'line' ? ` style="fill:${colour};fill-opacity:${fill}"` : ''}/>`;
  }).join('');
  return shapes && `<g class="idea" fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="${edge}" stroke-width="${width * 2}" opacity=".8">${shapes.replace(/ style="[^"]*"/g, '')}</g><g stroke="${colour}" stroke-width="${width}">${shapes}</g></g>`;
}

// A plan arrow's centre line in visual square units: start centre, a knight's corner (long leg first), target centre.
function arrowPts(f, t) {
  const a = visOf(f), b = visOf(t), pts = [[a.x + 0.5, a.y + 0.5]];
  if (Math.abs(b.x - a.x) * Math.abs(b.y - a.y) === 2) pts.push(Math.abs(b.y - a.y) === 2 ? [a.x + 0.5, b.y + 0.5] : [b.x + 0.5, a.y + 0.5]);
  pts.push([b.x + 0.5, b.y + 0.5]);
  return pts;
}
// Plan arrows, one translucent group so crossings don't darken.
function planSvg() {
  const P = LOOK.plan, list = pdrag && pdrag.to >= 0 && pdrag.to !== pdrag.from ? [...marks.arrows, [pdrag.from, pdrag.to]] : marks.arrows;
  renderPlanKeys();
  if (!list.length) return '';
  const paths = list.map(([f, t]) => {
    const pts = arrowPts(f, t), [ex, ey] = pts.pop(), [px, py] = pts[pts.length - 1];
    const len = Math.hypot(ex - px, ey - py), ux = (ex - px) / len, uy = (ey - py) / len;
    const bx = ex - ux * P.headLength, by = ey - uy * P.headLength, w = P.head / 2;
    return `<path d="M${pts.map((q) => q.join(' ')).join('L')}L${bx} ${by}" fill="none" stroke-width="${P.shaft}"/>`
      + `<path d="M${ex} ${ey}L${bx - uy * w} ${by + ux * w}L${bx + uy * w} ${by - ux * w}Z" stroke="none"/>`;
  }).join('');
  return `<g class="plan" fill="${P.arrow}" stroke="${P.arrow}" opacity="${P.arrowOpacity}">${paths}</g>`;
}

// ---------------------------------------------------------------- other rendering
function renderAll() {
  renderOpponent(); renderBoard(); renderMoves(); renderCaptures(); renderStatus(); renderButtons();
}

// Story's own cast have a title for a level (Captain, Champion), seen when met outside the ladder (Play here, §26). The
// line-up is described by rating (DECISIONS.md#added): with eleven, a level number no longer says where anyone stands.
const levelText = (o) => (o.plays ? `Plays like ${o.plays} · ${o.rating}` : STORY_CAST.includes(o) ? `${o.level[0].toUpperCase()}${o.level.slice(1)} · ${o.rating}` : ratingText(o));
function renderOpponent() {
  if (!game) return;
  const chip = $('opp-rating');
  document.documentElement.classList.toggle('coached', coached());
  $('match-mode').textContent = duo() ? 'Two players' : puzzled() ? 'Puzzles' : coursed() ? 'Courses' : story() ? 'Story' : 'Computer';
  const seat = duo() ? bottomSide() : playerSide();
  $('me-king').className = `seat-king p-${'wb'[seat]}k`;
  $('me-king').setAttribute('aria-label', COLOUR[seat]);
  if (duo()) { // the top panel is the player at the top, the bottom panel the player at the bottom
    const bot = bottomSide(), top = bot ^ 1;
    $('opp-avatar').innerHTML = `<span class="seat-king p-${'wb'[top]}k"></span>`;
    $('opp-name').textContent = nameOf(top);
    chip.textContent = COLOUR[top]; chip.hidden = nameOf(top) === COLOUR[top];
    $('me-name').textContent = nameOf(bot);
    $('opp-panel').setAttribute('aria-label', `${nameOf(top)}, ${COLOUR[top].toLowerCase()}`);
    $('me-panel').setAttribute('aria-label', `${nameOf(bot)}, ${COLOUR[bot].toLowerCase()}`);
  } else if (puzzled()) { // the top panel is the puzzle (the defending side's king); the bottom one is you
    const P = game.pz;
    $('opp-avatar').innerHTML = `<span class="seat-king p-${game.color === 'w' ? 'b' : 'w'}k"></span>`;
    $('opp-name').textContent = P.daily ? 'Puzzle of the day' : 'Puzzle';
    chip.textContent = P.rated === false ? 'Practice · unrated' : `Rated ${P.rating}`; chip.hidden = false; // a puzzle seen before, or a retry, doesn't count
    $('me-name').textContent = 'You';
    $('opp-panel').setAttribute('aria-label', P.rated === false ? 'Puzzle, practice, unrated' : `Puzzle, rated ${P.rating}`);
    $('me-panel').setAttribute('aria-label', 'You');
  } else if (coursed()) { // the top panel is the course (the other side's king), with Learn or Drill
    const { c, l } = lineOf(), kind = inPrinciple() ? (game.color === 'w' ? 'White' : 'Black') : game.cs.kind === 'learn' ? 'Learn' : 'Drill';
    $('opp-avatar').innerHTML = `<span class="seat-king p-${seatColour() === 'w' ? 'b' : 'w'}k"></span>`;
    // Keep the named choice visible when move feedback replaces the line title.
    $('opp-name').textContent = l.side || c === endings ? l.name : c.name;
    chip.textContent = kind; chip.hidden = false;
    $('me-name').textContent = 'You · ' + colourName(seatColour());
    $('opp-panel').setAttribute('aria-label', `${c.name}, ${l.side ? l.name + ', ' : ''}${kind.toLowerCase()}`);
    $('me-panel').setAttribute('aria-label', inPrinciple() ? 'You' : $('me-name').textContent);
  } else {
    const o = opp();
    $('opp-avatar').innerHTML = avatarSvg(o);
    $('opp-name').textContent = o.name;
    chip.textContent = story() ? `${rungOf(o.id)} · ${ratingText(o, '')}` : levelText(o); chip.hidden = false;
    $('me-name').textContent = 'You';
    $('opp-panel').setAttribute('aria-label', coached() ? 'Bea, your coach' : 'Opponent');
    $('me-panel').setAttribute('aria-label', 'You');
  }
  // Two players: every move is announced with the names, so the status line isn't a second live region.
  $('status').setAttribute('aria-live', duo() || lesson() ? 'off' : 'polite'); // puzzles and courses announce every step themselves
  renderSeats();
}
// The panel beside each army belongs to that side (B5): when the board shows the opponent's colour at the bottom,
// the two panels swap places. Only their order changes, so the board keeps its size.
function renderSeats() {
  const root = document.documentElement;
  root.classList.toggle('swap', !!game && !duo() && !coached() && bottomSide() !== playerSide()); // two players: the panels are seats
  root.classList.toggle('duo', duo());
  root.classList.toggle('pz', puzzled());
  root.classList.toggle('course', coursed());
  root.classList.toggle('principle', inPrinciple());
  root.classList.toggle('ending', inEnding());
  $('btn-plan').querySelector('span').textContent = inPrinciple() ? 'Draw' : 'Plan';
  root.classList.toggle('story', story());
  root.classList.toggle('no-takebacks', takebacksOff());
}

let bubbleText = '';
function say(text) { bubbleText = text; renderStatus(); }
function quiet() { bubbleText = ''; renderStatus(); }

function renderStatus() {
  if (!game) return;
  const bubble = $('opp-bubble');
  const mk = markAt(shownPly());
  const line = trying ? tryLine(trying) : mk ? caption(mk) : duo() || coursed() ? '' : puzzled() ? puzzleBubble() : bubbleText; // the strip shows the move; two players: review captions only
  bubble.classList.toggle('thinking', thinking);
  renderFeedback();
  renderEvaluation();
  bubble.classList.toggle('quiet', !thinking && !line);
  $('opp-say').textContent = line;
  $('try-tag').hidden = !trying;
  $('try-tag').textContent = trying ? tryLabel(trying) : '';
  const st = $('status');
  let text = '', alert = false;
  if (viewPly !== null) text = `Move ${viewPly} of ${game.moves.length}`;
  else if (puzzled()) [text, alert] = puzzleStatus();
  else if (coursed()) [text, alert] = courseStatus();
  else if (game.result) text = gaveUp() ? `${opp().name} resigned` : resultText().title;
  else if (stopped()) text = 'Bea is waiting';
  else if (thinking) text = `${opp().name} is thinking…`;
  else if (duo()) { // the player at the bottom is "you"; on a fixed board the one at the top may be to move
    const chk = pos.inCheck();
    text = `${chk ? 'Check! ' : ''}${pos.side === bottomSide() ? 'Your move' : nameOf(pos.side) + ' to move'}`; alert = chk;
  }
  else if (pos.side === playerSide()) { const chk = pos.inCheck(); text = chk ? 'Check! Your move' : 'Your move'; alert = chk; }
  st.textContent = text;
  st.classList.toggle('alert', alert);
  // Solo panels swap places on flip. Two-player panels stay put and change owners.
  const live = !game.result && viewPly === null;
  const theirTurn = pos.side !== (duo() ? bottomSide() : playerSide());
  $('opp-panel').classList.toggle('to-move', live && theirTurn && !showing());
  $('me-panel').classList.toggle('to-move', live && (!theirTurn || showing()));
  // A line on the board, outside Bea's own panel: the way back is to the move it belongs to.
  const lined = demo && (trying || !coached()), w = demo || trying || !game.result ? null : whyAt(shownPly());
  renderWhy(w);
  $('return-live').hidden = viewPly === null && !lined;
  $('return-live').textContent = lined ? `Back to ${trying ? plyRef(trying.k - 1, trying.san) : plyRef(demo.n.ply - 1, demo.n.san)}` : trying ? `Back to ${plyRef(trying.k - 1, trying.playedSan)}` : 'Back to game';
  const why = $('show-why'), P = trying?.pun;
  why.hidden = !!demo || !(trying ? foundMate() || (P && !trying.shown) : w?.line?.moves.length);
  why.textContent = !trying ? 'Show line' : foundMate() || (P && mateAfter(P.score)) ? 'Show mate' : 'Show reply';
  $('show-result').hidden = !game.result || viewPly !== null || lesson() || !!lined; // §27: the result card, a tap away from the final board
  st.hidden = viewPly !== null || !!lined || !!w?.line?.moves.length; // the result makes way for the keys: Result still has it
  document.body.dataset.state = !game ? 'none' : game.result ? 'over' : thinking ? 'thinking' : isPlayerTurn() ? 'player' : 'waiting';
}

// The reason under the board or, while its line plays, the moves so far and then the reason if there's room for both.
function renderWhy(w) {
  const el = $('why');
  el.hidden = !game.result || lesson() || coached();
  if (el.hidden) return;
  const head = demo && `<b>${demo.n.line.after ? 'After' : 'Instead of'} ${esc(plyRef(demo.n.ply - 1, demo.n.san))}: ${esc(demo.sans.join(' '))}</b>`;
  const html = demo ? `${head} ${esc(demo.n.why)}` : esc(w?.why || '');
  if (el.dataset.html === html) return;
  el.innerHTML = el.dataset.html = html;
  if (demo && el.scrollHeight > el.clientHeight + 1) el.innerHTML = head;
}

function renderButtons() {
  const live = game && !readOnly, pz = puzzled(), P = pz && game.pz, cz = coursed(), C = cz && game.cs, ls = pz || cz;
  // Puzzles (§22): Solution (Retry once it's over) in Resign's place, Next in Undo's. Plan's Erase takes the last place.
  // Courses (§32): Retry and Next throughout (Next once the line is over), and Play here in Hint's place after it.
  $('btn-resign').hidden = ls || !!game?.result; $('btn-solution').hidden = !pz || !!P.done; $('btn-retry').hidden = !cz && (!pz || !P.done);
  $('btn-here').hidden = cz ? !C.done : pz || !game?.result; $('btn-here').disabled = !canPlayHere(); // once the game is over, Play here takes Resign's place (§26)
  // Story (§24): club rules, so no Hint or Undo at all (a button that never works would be a dead one).
  $('btn-undo').hidden = ls || story() || past() || takebacksOff() || planning; $('btn-next').hidden = (!ls && !(mine && past())) || planning; $('btn-erase').hidden = !planning;
  $('btn-hint').hidden = story() || (cz ? C.done : !pz && !!game?.result); $('btn-try').hidden = ls || !game?.result; // after the game, Try again takes Hint's place (§28)
  const retry = $('btn-try'), a = reviewOf();
  retry.disabled = !trying && !retryAt(viewPly);
  const checking = !trying && viewPly && a && a.fails <= 2 && !(viewPly in a.checked) && ownMove(viewPly)
    && (viewPly >= a.evals.length || candidate(a, viewPly));
  $('try-check').hidden = !checking;
  if (checking) retry.setAttribute('aria-label', 'Try again, checking this move');
  else retry.removeAttribute('aria-label');
  $('btn-resign').disabled = !live || !!game.result;
  $('btn-solution').disabled = !live || !pz || viewPly !== null;
  const plan = C?.plan, ready = plan ? plan.phase === 'result' : C?.done && !C.lost;
  if (C?.course === plans.id && !plan) $('btn-retry').hidden = true;
  if (plan) {
    $('btn-retry').hidden = !C.done;
    $('btn-here').hidden = !ready;
    $('btn-hint').hidden = ready;
  }
  const show = showing(), look = !!C?.ending && !C.done && !show && !planning && (C.kind === 'learn' || C.help > 0 || C.missed || !game.moves.length); // an ending's plan and example: in a drill, before your first move or once you've had help
  $('btn-back').hidden = $('btn-turn').hidden = !show; $('btn-show').hidden = !look;
  $('btn-retry').querySelector('span').textContent = show ? 'Replay' : 'Retry';
  $('btn-plan').hidden = show;
  if (show) $('btn-hint').hidden = true;
  if (look) $('btn-next').hidden = true;
  $('btn-back').disabled = !live || !C?.show; $('btn-turn').disabled = $('btn-show').disabled = !live;
  $('btn-retry').disabled = !live || (show && !C.show);
  $('btn-next').disabled = (cz && (!live || !(ready || show))) || !!judging;
  $('btn-next').classList.toggle('ready', (!!P && !!P.done) || (cz && !!(ready || show)));
  if (plan) $('btn-next').setAttribute('aria-label', C.done && !C.queue.length ? 'Back to the course' : 'Next position');
  else if (show) $('btn-next').setAttribute('aria-label', showStep().end ? 'Next: your turn' : 'Next step');
  else if (cz) $('btn-next').setAttribute('aria-label', C.done ? nextLabel(C) : `Next, after this ${unit(C.course)}`);
  else if (mine && past()) $('btn-next').setAttribute('aria-label', mine.at + 1 < mine.list.length ? `Next position, ${mine.at + 2} of ${mine.list.length}` : 'Back to Puzzles');
  else $('btn-next').removeAttribute('aria-label');
  $('btn-hint').disabled = !live || !isPlayerTurn() || viewPly !== null || !!judging || !!C?.play || (plan && (C.help >= 3 || stageName(C) === 'Discover'));
  $('btn-hint').classList.toggle('busy', hintBusy);
  $('btn-undo').disabled = !canUndo();
  $('btn-plan').disabled = !game;
  const n = game ? game.moves.length : 0, at = viewPly === null ? n : viewPly;
  $('prev-move').hidden = $('next-move').hidden = show;
  $('prev-move').disabled = !game || at === 0;
  $('next-move').disabled = !game || viewPly === null;
  $('next-mark').hidden = !game || !keyMoments().length;
}

function renderMoves() {
  const ol = $('moves');
  if (!game) { ol.innerHTML = ''; return; }
  if (showing()) { ol.innerHTML = ''; return; }
  const start = startSide(), current = viewPly === null ? game.moves.length : viewPly;
  let html = '';
  if (!sans.length) html = '<li class="empty">No moves yet</li>';
  const upto = mine && trying ? trying.k - 1 : sans.length; // From your games: nothing after the position you practise
  for (let i = 0; i < upto; i++) {
    const no = moveNo(i), white = ((i + start) & 1) === 0;
    if (white || i === 0) html += `<li><span class="num">${no}.${white ? '' : '..'}</span>`;
    html += `<button class="san" data-ply="${i + 1}" aria-label="${plyText(i + 1)}"${i + 1 === current ? ' aria-current="true"' : ''}>${sanHtml(i + 1)}</button>`;
    if (!white || i === upto - 1) html += '</li>';
  }
  ol.innerHTML = html;
  movesOwn = false;
  settleMoves();
}
// Shows the move on the board. Scrolling reads layout; doing it in the next frame keeps it out of the tap handler.
let movesOwn = false, settling = 0; // movesOwn: the player scrolled the list since it was last drawn, so it stays where they left it
function settleMoves() {
  if (!sans.length || settling || movesOwn) return;
  settling = requestAnimationFrame(() => {
    settling = 0; movesOwn = false;
    const ol = $('moves'), cur = ol.querySelector('[aria-current="true"]');
    if (viewPly === null) { ol.scrollLeft = ol.scrollWidth; ol.scrollTop = ol.scrollHeight; }
    else if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
    tidyMoves(true);
  });
}
// Rank 10: at rest, no token is cut by the list's edges. The one cut on the left is shown whole if nothing already whole
// (the current move included) is pushed out; any token still cut is hidden (.cut) until the list scrolls. A focused token always shows (styles.css).
let movesRest = -1, movesIdle = 0;
function tidyMoves(shift) {
  const ol = $('moves'), box = ol.getBoundingClientRect(), L = box.left, R = box.right;
  for (const e of ol.querySelectorAll('.cut')) e.classList.remove('cut');
  const toks = [...ol.querySelectorAll('.num, .san')], rs = toks.map((e) => e.getBoundingClientRect());
  const crosses = (r, x) => r.left < x - 0.5 && r.right > x + 0.5;
  const i = rs.findIndex((r) => crosses(r, L));
  if (shift && i >= 0) {
    // Only if every token now whole stays whole (the current move among them): never trade one cut for another.
    const d = L + parseFloat(getComputedStyle(ol).paddingLeft) - rs[i].left, last = Math.max(...rs.filter((r) => r.right <= R + 0.5).map((r) => r.right));
    if (last + d <= R + 0.5) { ol.scrollLeft -= d; return tidyMoves(false); }
  }
  // Where the list has several lines, the arrows take the end of the last one: nothing is half under them.
  const nav = ($('next-mark').hidden ? $('prev-move') : $('next-mark')).getBoundingClientRect();
  const under = (r) => r.right <= R + 0.5 && r.right > nav.left + 0.5 && r.bottom > nav.top + 2 && r.top < nav.bottom - 2;
  rs.forEach((r, k) => {
    if (!crosses(r, L) && !crosses(r, R) && !under(r)) return;
    toks[k].classList.add('cut');
    if (!crosses(r, L) && toks[k - 1]?.classList.contains('num')) toks[k - 1].classList.add('cut'); // no number left without its move
  });
  movesRest = ol.scrollLeft + ol.scrollTop; // one of the two: it scrolls sideways, or down where it has several lines
}

const VALUES = [0, 1, 3, 3, 5, 9];
const START_COUNT = [0, 8, 2, 2, 2, 1];
function renderCaptures() {
  if (!game) return;
  const p = displayPosition(), c = p.count;
  let wm = 0, bm = 0;
  for (let t = 1; t <= 5; t++) { wm += c[t] * VALUES[t]; bm += c[8 | t] * VALUES[t]; }
  const html = (bySide) => {
    const victim = (bySide ^ 1) << 3, col = bySide ? 'w' : 'b';
    let s = '', first = true;
    for (let t = 1; t <= 5; t++) {
      const missing = Math.max(0, START_COUNT[t] - c[victim | t]);
      for (let i = 0; i < missing; i++) { s += `<i class="cap p-${col}${' pnbrqk'[t]}${i === 0 && !first ? ' gap' : ''}"></i>`; }
      if (missing) first = false;
    }
    const adv = (bySide === WHITE ? wm - bm : bm - wm);
    return s + (adv > 0 ? `<span class="adv">+${adv}</span>` : '');
  };
  const me = duo() ? bottomSide() : playerSide();
  $('me-captures').innerHTML = gaveUp() && viewPly === null ? '' : html(me); // "Dr. Ofori resigned" takes their room
  $('opp-captures').innerHTML = html(me ^ 1);
}

function resultText() {
  const r = game.result, o = duo() ? null : outcome();
  const reasons = {
    checkmate: 'by checkmate', resign: 'by resignation', stalemate: 'by stalemate', threefold: 'by threefold repetition',
    fifty: 'by the fifty-move rule', insufficient: 'by insufficient material', agreed: 'by agreement',
  };
  if (duo()) return { title: r.result === '1/2-1/2' ? 'Draw' : `${nameOf(r.result === '1-0' ? WHITE : BLACK)} won`, reason: reasons[r.reason] || '' };
  return { title: o === 'win' ? 'You won' : o === 'loss' ? 'You lost' : 'Draw', reason: reasons[r.reason] || '' };
}

// ---------------------------------------------------------------- input
let drag = null, suppressClickUntil = 0, promoPress = false;
// Plan mode (the Plan key): the board draws instead of moving. Arrows and marked squares belong to the position they
// were drawn on (cleared in renderBoard when it changes); nothing is saved.
let planning = false, erasing = false, planFrom = -1, pdrag = null, marks = { key: '', arrows: [], squares: new Set() };
const canInteract = () => game && (!showing() || legal.length > 0) && (!inPrinciple() || game.cs.plan.phase === 'move') && !readOnly && (trying ? !trying.move : viewPly === null && isPlayerTurn()) && !demo && !promoPending && !sheetOpen && !homeOpen && !subOpen && !scene;
// A castle can also be entered as king onto its own rook (tap or drag), as most chess apps accept.
const castleRook = (m) => moveTo(m) + (moveTo(m) > moveFrom(m) ? 1 : -2);
const reaches = (m, from, to) => moveFrom(m) === from && (moveTo(m) === to || ((m & FLAG_CASTLE) && castleRook(m) === to));
const isTarget = (from, to) => legal.some((m) => reaches(m, from, to));
const own = (sq) => { const p = displayPosition(); return p.board[sq] && (p.board[sq] >> 3) === p.side; }; // only asked when you may move

function hitSq(x, y) {
  const s = $('board').getBoundingClientRect().width / 8, vx = Math.floor(x / s), vy = Math.floor(y / s);
  return vx < 0 || vx > 7 || vy < 0 || vy > 7 ? -1 : sqAt(vy * 8 + vx);
}

function select(sq) { selected = sq; if (!coursed()) hint = null; renderBoard(); } // a course's arrow stays while you move
function deselect() { if (selected < 0) return; selected = -1; renderBoard(); }

function tapSquare(sq) {
  if (!canInteract() || sq < 0) return;
  if (selected >= 0 && isTarget(selected, sq)) { tryMove(selected, sq); return; }
  if (own(sq)) { if (selected === sq) deselect(); else select(sq); return; }
  if (selected >= 0) sayWhy(selected, sq);
  deselect();
}
// Saying why (DECISIONS §29): a move the piece could make, refused because the king would be in check, says so, on the
// toast (a polite live region, so VoiceOver hears it once). Only where moves are rated as you play: a game with move
// feedback, a puzzle, Try again. Any other refusal, and every other game, stays quiet.
function sayWhy(from, to) {
  if (!game.feedback && !lesson() && !trying) return;
  const p = displayPosition();
  if (p.wouldBeInCheck(from, to)) toast(p.inCheck() ? 'Your king would still be in check.' : 'That would put your king in check.');
}

function tryMove(from, to, dropped = false) {
  const cands = legal.filter((m) => reaches(m, from, to));
  if (!cands.length) return false;
  if (cands.length > 1) { showPromo(from, to, cands, dropped); return true; }
  applyMove(cands[0], { dropped });
  return true;
}

// The picker lives inside the board. Leave its branch active and pause the other controls.
function lockForPromo(locked) {
  for (const el of document.querySelectorAll('#scene, .stage > :not(.board-area), .game > .actions')) el.inert = locked;
}

function showPromo(from, to, cands, dropped) {
  promoPending = { from, to, cands, game, ply: game.moves.length, viewPly, trying };
  promoPress = false;
  const box = $('promo'), { x, y } = visOf(to), col = displayPosition().side === WHITE ? 'w' : 'b';
  const order = [5, 2, 4, 3]; // queen, knight, rook, bishop
  const btn = (t, style = '') => `<button data-pr="${t}"${style} class="p-${col}${' pnbrqk'[t]}" aria-label="Promote to ${PIECE_NAMES[t]}"></button>`;
  $('promo-pieces').innerHTML = order.map((t, i) => btn(t, ` style="left:${x * 12.5}%;top:${(y === 0 ? i : 7 - i) * 12.5}%"`)).join(''); // a column over the file
  box.classList.toggle('up', y !== 0);
  box.classList.add('open');
  if (dropped) renderBoard();
  lockForPromo(true);
  box.querySelector('button').focus({ preventScroll: true });
  announce('Choose a piece to promote to: queen, knight, rook or bishop.');
}

function closePromo() {
  promoPending = null;
  $('promo').classList.remove('open');
  $('promo-pieces').replaceChildren();
  lockForPromo(false);
}

function cancelPromo() {
  const { from } = promoPending;
  closePromo();
  suppressClickUntil = 0; // the next activation can be a keyboard move
  deselect();
  sqEls[visIndex(from)].focus({ preventScroll: true });
}

function onPromoClick(e) {
  e.stopPropagation();
  const b = e.target.closest('button'), pend = promoPending;
  // The opening tap can send its trailing click to the queen. Require a fresh press
  // for pointer input. Keyboard and VoiceOver activate a button without a press.
  if (!pend || (!promoPress && (!b || e.detail !== 0 || e.pointerType))) return;
  suppressClickUntil = performance.now() + 400;
  if (!b || b.id === 'promo-cancel') { cancelPromo(); return; }
  // A suspended tab can miss a storage event. Check before applying even a puzzle
  // move, since scoring may happen before the normal save conflict check.
  if (!past()) {
    const saved = store.loadGame(saveKey());
    if (saved.changed || saved.newer) resync();
  }
  if (promoPending !== pend) return; // resync adopted another position
  closePromo();
  const m = pend.cands.find(c => movePromo(c) === +b.dataset.pr);
  if (pend.game !== game || pend.ply !== game.moves.length || pend.viewPly !== viewPly ||
      pend.trying !== trying || !canInteract() || !legal.includes(m)) { deselect(); return; }
  applyMove(m);
  sqEls[visIndex(pend.to)].focus({ preventScroll: true });
}

function onPointerDown(e) {
  if (e.button > 0 || promoPending) return;
  if (spinning) spinning.finish();
  if (planning) { planDown(e); return; }
  if (demo) { suppressClickUntil = performance.now() + 700; endDemo(); return; } // a tap on the board ends Show me
  if (!canInteract()) return;
  const rect = $('board').getBoundingClientRect(), sq = hitSq(e.clientX - rect.left, e.clientY - rect.top);
  if (sq < 0) return;
  suppressClickUntil = performance.now() + 700;
  if (selected >= 0 && isTarget(selected, sq)) {
    tryMove(selected, sq);
    if (promoPending) e.preventDefault(); // a subsequent mousedown would take focus off the queen
    return;
  }
  if (!own(sq)) { if (selected >= 0) sayWhy(selected, sq); deselect(); return; } // a finger's tap (tapSquare: keyboard and VoiceOver)
  const wasSelected = selected === sq;
  if (!wasSelected) select(sq);
  const item = pcs.find((it) => it.sq === sq);
  drag = { sq, x0: e.clientX, y0: e.clientY, rect, item, started: false, wasSelected, id: e.pointerId, touch: e.pointerType === 'touch', hover: -1 };
  try { $('board').setPointerCapture(e.pointerId); } catch { /* not all pointers can be captured */ }
}

function onPointerMove(e) {
  if (pdrag) { planMove(e); return; }
  if (!drag || e.pointerId !== drag.id || !drag.item) return;
  const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
  if (!drag.started) {
    if (Math.hypot(dx, dy) < 6) return;
    drag.started = true;
    drag.item.el.classList.remove('anim'); drag.item.el.classList.add('drag');
  }
  const s = drag.rect.width / 8, x = e.clientX - drag.rect.left, y = e.clientY - drag.rect.top - (drag.touch ? s * 0.45 : 0);
  drag.item.el.style.transform = `translate(${x - s / 2}px, ${y - s / 2}px) scale(${drag.touch ? 1.25 : 1.08})`;
  hover(hitSq(x, y));
}
function hover(over) {
  if (over === drag.hover) return;
  if (drag.hover >= 0) sqEls[visIndex(drag.hover)].classList.remove('hover');
  drag.hover = over;
  if (over >= 0) sqEls[visIndex(over)].classList.add('hover');
}
const visIndex = (sq) => { const { x, y } = visOf(sq); return y * 8 + x; };

function onPointerUp(e) {
  if (pdrag) { planUp(e); return; }
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null;
  if (d.hover >= 0) sqEls[visIndex(d.hover)].classList.remove('hover');
  suppressClickUntil = performance.now() + 500;
  if (d.started) {
    const to = d.hover, onto = e.type === 'pointerup' && to >= 0 && to !== d.sq, legalDrop = onto && isTarget(d.sq, to);
    if (onto && !legalDrop) { sound.error(); sayWhy(d.sq, to); } // dropped where it can't go (back on its own square or off the board is just letting go)
    d.item.el.classList.remove('drag');
    place2d(d.item.el, d.sq, !legalDrop && motion());
    if (legalDrop) tryMove(d.sq, to, true);
    return;
  }
  if (d.wasSelected) deselect();
}

function onSquareClick(e) {
  // Keyboard, VoiceOver and other synthetic activations arrive as clicks without a pointer sequence.
  if (performance.now() < suppressClickUntil) return;
  const b = e.target.closest('.sq');
  if (!b) return;
  const sq = sqAt(+b.dataset.v); // the square this button is labelled as now, then any turn of the board finishes
  if (spinning) spinning.finish();
  if (planning) { if (canPlan()) planPick(sq); return; }
  if (demo) { endDemo(); return; }
  tapSquare(sq);
}

// ---- plan mode: drag from one square to another for an arrow, tap a square to mark it. Doing either again removes it.
// While planning, the Undo key becomes Erase: tap or swipe over lines (and marked squares) to remove them.
const canPlan = () => game && !promoPending && !sheetOpen && !homeOpen && !subOpen && !scene;
const hasPlan = () => marks.arrows.length > 0 || marks.squares.size > 0;
function setPlanning(on, quietly = false) {
  planning = on; erasing = false; planFrom = -1; pdrag = null;
  $('btn-plan').setAttribute('aria-pressed', String(on));
  renderButtons(); // Erase takes the last key's place
  if (on) { selected = -1; toast('Drag for arrows, tap to mark'); } // the toast is a live region too
  else if (!quietly) announce('Plan mode off.');
  if (game && !quietly) renderBoard(); // quietly: a new game is about to render its own board
}
function setErasing(on, why = '') {
  erasing = on; planFrom = -1;
  if (on) toast('Tap or swipe over lines to erase');
  else announce(why || 'Drawing.');
  renderBoard();
}
function renderPlanKeys() {
  const b = $('btn-erase');
  b.disabled = !hasPlan(); b.setAttribute('aria-pressed', String(erasing));
}
// Screen point (board-local px) -> visual square units on the board plane (pieces ignored), or null.
const boardUnits = (x, y, rect) => ({ fx: (x / rect.width) * 8, fy: (y / rect.height) * 8 });
function planDown(e) {
  if (!canPlan()) return;
  const rect = $('board').getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top, sq = erasing ? -1 : hitSq(x, y);
  if (!erasing && sq < 0) return;
  suppressClickUntil = performance.now() + 700;
  planFrom = -1;
  pdrag = { from: sq, to: -1, id: e.pointerId, x0: e.clientX, y0: e.clientY, rect, started: false, erase: erasing, last: null };
  try { $('board').setPointerCapture(e.pointerId); } catch { /* not all pointers can be captured */ }
  if (erasing) eraseAlong(x, y);
}
function planMove(e) {
  if (e.pointerId !== pdrag.id) return;
  if (pdrag.erase) { eraseAlong(e.clientX - pdrag.rect.left, e.clientY - pdrag.rect.top); return; }
  if (!pdrag.started && Math.hypot(e.clientX - pdrag.x0, e.clientY - pdrag.y0) < 6) return;
  pdrag.started = true;
  const x = e.clientX - pdrag.rect.left, y = e.clientY - pdrag.rect.top;
  const to = hitSq(x, y); // the tip follows the finger on the board
  if (to !== pdrag.to) { pdrag.to = to; renderArrow(); }
}
function planUp(e) {
  if (e.pointerId !== pdrag.id) return;
  const d = pdrag; pdrag = null;
  suppressClickUntil = performance.now() + 500;
  if (d.erase) { if (!hasPlan()) setErasing(false, 'Nothing left to erase. Drawing.'); return; }
  if (e.type === 'pointerup' && !d.started) toggleMark(d.from);
  else if (e.type === 'pointerup' && d.to >= 0 && d.to !== d.from) toggleArrow(d.from, d.to);
  renderBoard();
}
// Erasing: everything the finger passes over goes. Moves between pointer events are filled in, so a fast swipe
// can't skip a line.
const segDist = (p, [ax, ay], [bx, by]) => {
  const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((p.fx - ax) * dx + (p.fy - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.fx - ax - t * dx, p.fy - ay - t * dy);
};
function eraseAlong(x, y) {
  const p = boardUnits(x, y, pdrag.rect);
  if (!p) return;
  const q = pdrag.last || p, n = Math.max(1, Math.ceil(Math.hypot(p.fx - q.fx, p.fy - q.fy) / 0.2));
  pdrag.last = p;
  for (let i = 1; i <= n; i++) {
    const r = { fx: q.fx + ((p.fx - q.fx) * i) / n, fy: q.fy + ((p.fy - q.fy) * i) / n }, vx = Math.floor(r.fx), vy = Math.floor(r.fy);
    const on = ([f, t]) => { const c = arrowPts(f, t); return c.slice(1).some((b, k) => segDist(r, c[k], b) <= LOOK.plan.eraseReach); };
    erase(on, vx >= 0 && vx < 8 && vy >= 0 && vy < 8 ? sqAt(vy * 8 + vx) : -1);
  }
}
function erase(hits, sq) {
  const gone = marks.arrows.filter(hits).map(([f, t]) => `the arrow ${sqName(f)} to ${sqName(t)}`);
  marks.arrows = marks.arrows.filter((a) => !hits(a));
  if (sq >= 0 && marks.squares.delete(sq)) gone.push(`the mark on ${sqName(sq)}`);
  if (gone.length) { announce(`Erased ${gone.join(', ')}.`); renderBoard(); }
  return gone.length;
}
// Keyboard and VoiceOver: choose the start square, then the target; the same square twice marks it. While erasing,
// choosing a square erases its mark and the arrows that start or end there.
function planPick(sq) {
  if (erasing) {
    if (!erase(([f, t]) => f === sq || t === sq, sq)) announce(`Nothing to erase on ${sqName(sq)}.`);
    if (!hasPlan()) setErasing(false, 'Nothing left to erase. Drawing.');
    return;
  }
  if (planFrom < 0) { planFrom = sq; announce(`Arrow from ${sqName(sq)}. Choose where it points, or ${sqName(sq)} again to mark it.`); }
  else { if (planFrom === sq) toggleMark(sq); else toggleArrow(planFrom, sq); planFrom = -1; }
  renderBoard();
}
function toggleArrow(from, to) {
  const i = marks.arrows.findIndex(([f, t]) => f === from && t === to);
  if (i >= 0) marks.arrows.splice(i, 1); else marks.arrows.push([from, to]);
  announce(`${i >= 0 ? 'Arrow removed' : 'Arrow'}: ${sqName(from)} to ${sqName(to)}.`);
}
function toggleMark(sq) {
  const had = marks.squares.delete(sq);
  if (!had) marks.squares.add(sq);
  announce(`${sqName(sq)} ${had ? 'unmarked' : 'marked'}.`);
}

// ---------------------------------------------------------------- review
function setView(ply) {
  if (!game || promoPending || showing()) return;
  endDemo(false);
  if (trying) trying = ptint = null; // any step ends Try again
  const n = game.moves.length;
  viewPly = ply >= n ? null : Math.max(0, ply);
  selected = -1;
  document.body.classList.toggle('reviewing', viewPly !== null);
  computeLegal();
  renderBoard({ animate: true }); renderMoves(); renderCaptures(); renderStatus(); renderButtons();
  if (viewPly !== null) announce(viewPly ? [plyText(viewPly), saySans(whyAt(viewPly)?.why || '')].filter(Boolean).join(' ') : 'Start position');
  else announce('Back to the game.');
  seekWhy();
}

// ---------------------------------------------------------------- sheets & screens
function updateInert() {
  const sc = !!scene; // a story card is over everything but the sheets
  $('game').inert = homeOpen || !!subOpen || !!sheetOpen || sc;
  $('home').inert = !!subOpen || !!sheetOpen || sc;
  for (const id of ['records', 'settings', 'story', 'courses']) $(id).inert = id !== subOpen || !!sheetOpen || sc;
  $('story-scene').inert = !sc || !!sheetOpen;
}

function openSheet(id) {
  if (sheetOpen) closeSheet(false);
  lastFocus = document.activeElement;
  sheetOpen = id;
  if (id === 'sheet-options') {
    const list = $('settings-list');
    if (list.parentElement !== $(id)) $(id).querySelector('[data-close]').before(list);
    fillOptions();
  }
  if (id === 'sheet-over') fillGameOver();
  if (id === 'sheet-coach') fillCoachSheet();
  if (id === 'sheet-habits') fillHabits();
  if (id === 'sheet-report') { fillReport(); $('report-status').parentElement.scrollTop = 0; }
  if (id === 'sheet-end') { $('end-resign-w').textContent = `${nameOf(WHITE)} resigns`; $('end-resign-b').textContent = `${nameOf(BLACK)} resigns`; }
  $(id).classList.add('open');
  $('scrim').classList.add('open');
  updateInert();
  const first = $(id).querySelector('[data-first]') || $(id).querySelector('button, input, textarea'); // the result card: Review, though See the board comes first (§27)
  first?.focus({ preventScroll: true });
}

function closeSheet(restore = true) {
  if (!sheetOpen) return;
  $(sheetOpen).classList.remove('open');
  $('scrim').classList.remove('open');
  const skip = sheetOpen === 'sheet-skip', lessonOpen = sheetOpen === 'sheet-lesson';
  sheetOpen = null;
  if (lessonOpen && restore) courseStep();
  if (skip) { pendingSkip = null; if (restore && puzzled()) puzzleStep(); }
  updateInert();
  if (restore && lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
}
function closeAllSheets() { closeSheet(false); }

// ---- Home (DECISIONS §23, §34, §37): a bar of six at the foot (Home and the five modules), the chosen one above it, and a
// start button that names what it starts. Home itself: what's in progress, what's next in each module, and how far you've
// got. Records and Settings are screens of their own, over Home or, from Options, straight over the game.
// tab: which of the six to show; Home by default.
function openHome(focus = true, tab = null) {
  pzFail = false; // a fresh visit fetches the set quietly again
  closeSheet(false);
  closeScene(false);
  closeSub(false);
  endDemo();
  stopAnalysis(); // paused: closing Home resumes it
  clearTimeout(ptimer); ptimer = 0; // a puzzle's next step waits too
  settleTurn();
  homeOpen = true;
  homeMode = tab || 'home';
  $('home').querySelector('.screen-scroll').scrollTop = 0; // before the redraw, so it forces no layout
  renderHome();
  $('home').classList.add('open');
  updateInert();
  if (focus) homeFocus().focus({ preventScroll: true });
  applyUpdateIfWaiting();
}

// Back to the game screen. then: what to put on it first (resume the saved game or puzzle, or start a new one).
function closeHome(then = null) {
  homeOpen = false;
  $('home').classList.remove('open');
  updateInert();
  if (then) then();
  // Launch resumes what was on screen last (§22), so the remembered tab follows it.
  const m = !game || past() ? settings.mode : puzzled() ? 'puzzle' : coursed() ? 'course' : duo() ? 'duo' : story() ? 'story' : coached() ? 'coach' : 'solo';
  if (settings.mode !== m) { settings.mode = m; persistSettings(); }
  if (puzzled()) puzzleStep();
  if (coursed()) courseStep();
  analyse();
}
// The Continue cards: the game (on screen, or saved while a puzzle is on screen) and the puzzle (on screen, or saved).
const resumeGame = () => closeHome(() => { if (aside()) { const { game: g } = store.adoptGame(); if (g) adopt(g); } });
const resumePuzzle = () => closeHome(() => {
  if (puzzled()) return;
  const { game: saved } = store.adoptGame('puzzle');
  if (saved) { adopt(saved); if (game.moves.length) announce(puzzleIntro()); }
});
const storySaved = () => store.loadGame('story-game').game;
function resumeStory() { // from Home or the ladder: back to the Story game, on screen or saved
  const go = () => { if (!story() || past()) { const g = store.adoptGame('story-game').game; if (g) adopt(g); } };
  closeScene(); closeSub(false);
  if (homeOpen) closeHome(go); else { go(); closeHome(); }
}

// The bar's six (§37), as the back buttons name them. homeMode is never saved: launch opens Home.
const MODULE = { home: 'Home', solo: 'Computer', duo: 'Two players', story: 'Story', puzzle: 'Puzzles', course: 'Courses' };
// The opponent picked last. One added later (Femi, Margit, Joon) is kept in its own field: the release before them reads `opp`, and would
// start a game against an id it doesn't know as Pip. Story's own cast (Ines, Emil) aren't in the line-up.
// The coach is a flag beside it, for the same reason.
function lastOpp() { return settings.withCoach ? COACH.id : settings.oppAdded || settings.opp; }
let homeOpp = lastOpp(), homeColor = settings.color, homeMode = 'home';
function rememberOpp(id) {
  settings.withCoach = id === COACH.id;
  if (ADDED.has(id)) settings.oppAdded = id;
  else if (OPPONENTS.some((o) => o.id === id)) { settings.opp = id; delete settings.oppAdded; }
}
// Where focus goes on Home: the first row you can continue or start; in a module, its item in the bar.
const homeFocus = () => (homeMode === 'home' && $('home-feature').firstElementChild) || $('mode-pick').querySelector('[aria-selected="true"]');
// Two-player records group named opponents in either colour. Records keeps the first
// spelling and order seen for each pair. Home displays the names as entered.
function pairKey(a, b) {
  const first = a.toLowerCase(), second = b.toLowerCase();
  if (!first || !second || first === second) return '';
  return [first, second].sort().join('\n');
}

function tallyDuoRecords(records) {
  const pairs = new Map();
  for (const r of Object.values(records)) {
    const white = cleanName(r.w), black = cleanName(r.b), key = pairKey(white, black);
    if (!key) continue;
    let pair = pairs.get(key);
    if (!pair) {
      pair = { a: white, b: black, wins: { [white.toLowerCase()]: 0, [black.toLowerCase()]: 0 }, draws: 0, at: 0 };
      pairs.set(key, pair);
    }
    if (r.res === '1/2-1/2') pair.draws++;
    else pair.wins[(r.res === '1-0' ? white : black).toLowerCase()]++;
    pair.at = Math.max(pair.at, r.at || 0);
  }
  return pairs;
}

function headToHeadText(pair, a = pair.a, b = pair.b) {
  return `${a} ${pair.wins[a.toLowerCase()]} · ${b} ${pair.wins[b.toLowerCase()]} · ${plural(pair.draws, 'draw')}`;
}

function homeHeadToHead() {
  const [a = '', b = ''] = settings.names.map(cleanName), key = pairKey(a, b);
  if (!key) return '';
  const pair = tallyDuoRecords(store.loadRecords('duo-records')).get(key);
  return pair ? headToHeadText(pair, a, b) : '';
}
function renderDuoHome() {
  $('duo-h2h').textContent = homeHeadToHead();
  if (homeMode === 'duo') renderStart();
}
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const wdl = (opp, recs = Object.values(store.loadRecords())) => {
  const mine = recs.filter((r) => r.opp === opp);
  return { n: mine.length, w: mine.filter((r) => r.res === 'win').length, d: mine.filter((r) => r.res === 'draw').length, l: mine.filter((r) => r.res === 'loss').length };
};
const recText = (r) => (r.n ? `${plural(r.w, 'win')}, ${plural(r.d, 'draw')}, ${plural(r.l, 'loss', 'losses')}` : 'Not played yet'); // for VoiceOver

// Your computer set-up in a few words, under Home's Play and its New game row (the spoken names say it in full).
// REVIEW.md 18 December rank 6: both come from these words, so neither can drop an aid the other names.
const aidsText = () => {
  const e = settings.evalBar === true, f = !!settings.feedback;
  return (e === f ? `Evaluation and feedback ${e ? 'on' : 'off'}` : `Evaluation ${e ? 'on' : 'off'} · Feedback ${f ? 'on' : 'off'}`)
    + (settings.takebacks === false ? ' · Takebacks off' : '');
};
const setupSub = () => (homeOpp === COACH.id ? levelText(coachAs(coachPlays())) : aidsText());
const puzzleChoice = () => `${{ easier: 'Easier', normal: 'Normal', harder: 'Harder' }[settings.pdiff] || 'Normal'} · ${PRACTICE[settings.ptheme] ? PRACTICE[settings.ptheme][0] : 'any theme'}`;
// The start button says what it starts, and under that the choices it starts it with. On Home: the game in progress
// (§38), else your last computer set-up.
function renderStart() {
  const [a, b] = settings.names.map(cleanName), o = opponentById(homeOpp), p1 = a || 'Player 1';
  const colour = { w: 'White', b: 'Black', r: 'a random colour' }[homeColor], pz = homeMode === 'puzzle' && puzzleSaved();
  const [label, sub] = homeMode === 'story' ? storyFoot() : homeMode === 'course' ? courseFoot()
    : homeMode === 'puzzle'
    ? (pz ? ['Continue the puzzle', `${goalOf({ ...pz.pz, fen: pz.fen })} · ${COLOUR[pz.color === 'w' ? WHITE : BLACK]} to play`] : pzFail ? ['Try again', 'Puzzles couldn’t be loaded'] : ['Start a puzzle', puzzleChoice()])
    : homeMode === 'duo' ? [`Play ${p1} v ${b || 'Player 2'}`, homeColor === 'r' ? 'Colours drawn at random' : `${homeColor === 'w' ? p1 : b || 'Player 2'} moves first as White`]
      : homeMode === 'home' && gameNow ? gameNow // the game in progress; a new one has a separate button below the gallery
      : [`Play ${o.name} ${homeColor === 'r' ? 'with a random colour' : `as ${colour}`}`, setupSub()];
  const play = $('play'), foot = $('home').querySelector('.home-foot');
  const featureStart = homeMode === 'home' && !gameNow;
  // Home's portrait always starts the computer set-up. In the footer Play follows the tab.
  play.dataset.mode = featureStart ? 'solo' : homeMode;
  const parent = featureStart ? $('home-feature') : foot;
  if (play.parentNode !== parent) parent.append(play);
  foot.hidden = homeMode === 'home';
  if (featureStart) {
    const face = play.querySelector('.feature-face');
    if (face.dataset.id !== o.id + homeColor) { // the board you're about to play on, and who sits across it
      face.innerHTML = `<span class="thumb">${thumb(new Position(START_FEN).board, homeColor === 'b')}</span><span class="avatar">${avatarSvg(o)}</span>`;
      face.dataset.id = o.id + homeColor;
    }
  }
  $('play-label').textContent = featureStart ? `Play ${o.name}` : label;
  $('play-sub').textContent = featureStart ? `${o.blurb.split('. ')[0].replace(/\.$/, '')}. ${homeColor === 'r' ? 'Colour drawn at random.' : `You’re ${{ w: 'White', b: 'Black' }[homeColor]}.`}` : sub;
  $('play').setAttribute('aria-label', pz ? `${label}, rated ${pz.pz.rating}. ${sub}.` : `${label}. ${sub}.`);
  // Rank 8: with a puzzle saved, the settings are for the one after it, not for what the pinned button continues.
  $('pz-next-head').textContent = pz ? 'For your next puzzle' : 'Next puzzle';
  // The colour control's label names who it's for.
  $('color-label').textContent = homeMode === 'duo' ? `${p1} plays` : 'You play';
}

// The import sheet (§26): what was pasted, read as it's typed, with the position it starts from.
let imported = null;
function checkImport() {
  const text = $('import-text').value, r = readGame(text), note = $('import-note'), th = $('import-thumb');
  imported = r.error ? null : r;
  $('import-play').disabled = !imported;
  $('import-play').textContent = $('play-label').textContent; // what it starts: Home's choices
  th.hidden = !imported;
  if (!imported) { note.textContent = text.trim() ? r.error : 'A FEN is one line, like the one under a position on most chess sites. A PGN game is its moves, with or without the tags in brackets.'; return; }
  const p = resumePosition(imported), n = imported.moves.length;
  th.innerHTML = thumb(p.board, homeMode !== 'duo' && homeColor === 'b'); // as you'll sit, if you know
  // Two players with colours chosen: who moves first is the player with the side to move.
  const [a, b] = settings.names.map(cleanName), who = homeMode === 'duo' && homeColor !== 'r' && ((p.side === WHITE) === (homeColor === 'w') ? a || 'Player 1' : b || 'Player 2');
  note.textContent = `${who ? `${who} moves first, as ${COLOUR[p.side]}, at move ${p.full}.` : `${COLOUR[p.side]} to move, move ${p.full}.`}${n ? ` The game's ${plural(n, 'move')} come with it.` : ''}`;
}

// The selected opponent's nameplate (the same plate the game shows across the board).
function renderPlate() {
  const bea = homeOpp === COACH.id, o = bea ? coachAs(coachPlays()) : opponentById(homeOpp), r = wdl(o.id);
  $('coach-level').hidden = $('plate-habits').hidden = !bea;
  $('solo-setup').querySelector('.computer-options').hidden = bea; // she covers all three
  $('go-import').hidden = homeMode === 'home' || (homeMode === 'solo' ? bea : homeMode !== 'duo');
  for (const b of $('coach-pick').children) { const on = +b.dataset.pick === (settings.coachPick || 0); b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; }
  $('plate-name').textContent = o.name;
  $('plate-level').textContent = bea ? levelText(o) : ratingText(o, 'About ') + (o.full ? '' : ' · Chess.com rapid'); // the scale, said once, where you choose
  $('plate-blurb').textContent = o.blurb;
  $('plate-rec').textContent = r.n ? `Your record: ${[[r.w, 'win'], [r.d, 'draw'], [r.l, 'loss', 'losses']].filter(([n]) => n).map(([n, a, b]) => plural(n, a, b)).join(' · ')}` : 'You haven’t played yet';
  $('plate-rec').setAttribute('aria-label', r.n ? `Your record: ${recText(r)}.` : 'You haven’t played yet.');
  if (!bea) return;
  const n = Object.keys(store.loadRecords('coach-history')).length;
  $('plate-rec').textContent = n ? `${plural(n, 'game')} together` : 'You haven’t played yet';
  $('plate-rec').removeAttribute('aria-label');
}

function renderHome() {
  const isDuo = homeMode === 'duo', isPz = homeMode === 'puzzle';
  for (const b of $('mode-pick').querySelectorAll('[role="tab"]')) {
    const on = b.dataset.mode === homeMode;
    b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
  }
  const panels = { home: 'home-hub', solo: 'solo-setup', duo: 'duo-setup', story: 'story-setup', puzzle: 'puzzle-setup', course: 'course-setup' };
  for (const [m, id] of Object.entries(panels)) $(id).hidden = m !== homeMode;
  $('go-import').dataset.mode = homeMode;
  $('go-import').hidden = homeMode !== 'solo' && !isDuo; // a game against the computer or between two players
  if (homeMode === 'home') { renderResume(); renderHub(); if (headStale) fitHead(); } // a forced layout, so only when needed
  if (homeMode === 'story') renderStoryHome();
  if (homeMode === 'course') renderCourseHome();
  // One colour control, one remembered choice: it sits in whichever panel needs it (move feedback is off in two-player games).
  const cf = $('color-field');
  if (isDuo && cf.parentNode !== $('duo-setup')) $('duo-setup').insertBefore(cf, $('duo-setup').querySelector('.toggle'));
  else if (!isDuo && cf.parentNode !== $('solo-setup')) $('solo-setup').querySelector('.computer-options').before(cf);
  if (isPz) renderPuzzleHome();
  $('name-1').value = settings.names[0]; $('name-2').value = settings.names[1];
  $('home-turn').checked = settings.turn;
  $('home-takebacks').checked = settings.takebacks !== false;
  $('home-eval').checked = settings.evalBar === true;
  $('home-feedback').checked = settings.feedback;
  $('duo-h2h').textContent = homeHeadToHead();
  const list = $('opponents');
  if (!list.children.length) { // built once; later opens only update records and selection
    list.innerHTML = `<li><button class="coach-card" role="radio" data-opp="${COACH.id}" aria-label="${COACH.name}. ${COACH.blurb}"><span class="face"><span class="avatar">${avatarSvg(COACH)}</span></span><span class="nm">${COACH.name}</span><span class="rt-num">Coach</span></button></li>` + OPPONENTS.map((o) => `<li><button class="opp-card" role="radio" data-opp="${o.id}">
      <span class="face"><span class="avatar">${avatarSvg(o)}</span><i class="won" aria-hidden="true"></i></span><span class="nm">${o.name}</span><span class="rt-num">${ratingText(o, '')}</span></button></li>`).join('');
  }
  const recs = Object.values(store.loadRecords()), beaten = OPPONENTS.filter((o) => wdl(o.id, recs).w).length;
  $('lineup-key').hidden = !beaten; // the tick's key: it marks who you've beaten, never who's chosen (the ring)
  $('lineup-key-text').textContent = `Beaten: ${beaten} of ${OPPONENTS.length}`;
  const cb = list.querySelector('.coach-card');
  cb.setAttribute('aria-checked', String(homeOpp === COACH.id)); cb.tabIndex = homeOpp === COACH.id ? 0 : -1;
  for (const b of list.querySelectorAll('.opp-card')) {
    const o = opponentById(b.dataset.opp), r = wdl(o.id, recs);
    b.setAttribute('aria-checked', String(o.id === homeOpp));
    b.tabIndex = o.id === homeOpp ? 0 : -1;
    b.classList.toggle('beaten', r.w > 0);
    b.setAttribute('aria-label', `${o.name}, ${ratingText(o, 'rating about ').toLowerCase()}.${r.w ? ' Beaten.' : ''} ${o.blurb}${r.n ? ` Your record: ${recText(r)}.` : ''}`);
  }
  for (const b of $('color-pick').querySelectorAll('button')) b.setAttribute('aria-checked', String(b.dataset.color === homeColor));
  renderPlate();
  renderStart();
}

// Replay the valid prefix of a save once for the Continue card's text and miniature board.
function resumePosition(g) {
  const p = new Position(g.fen);
  for (const u of g.moves) {
    const m = p.moveFromUci(u);
    if (!m) break;
    p.make(m);
  }
  return p;
}

function thumb(board, flip) {
  let html = '';
  for (let v = 0; v < 64; v++) {
    const x = flip ? 7 - (v & 7) : v & 7, y = flip ? v >> 3 : 7 - (v >> 3), pc = board[y * 16 + x];
    html += `<i${(x + y) % 2 ? '' : ' class="d"'}>${pc ? `<b class="p-${code(pc)}"></b>` : ''}</i>`;
  }
  return html;
}

function fillResume(el, g, position, title, meta, label) {
  const flip = g.mode === 'duo' ? settings.turn && position.side === BLACK : g.color === 'b';
  const key = `${position.fen()} ${flip}`;
  if (el.dataset.key !== key) {
    el.querySelector('.thumb').innerHTML = thumb(position.board, flip);
    el.dataset.key = key;
  }
  fillNext(el, title, meta, `${title}. ${label}`);
  el.hidden = false;
}
// A finished game's result in a word or two, as Home's last game and Records' recent games say it.
const resultWord = (g) => (g.result.result === '1/2-1/2' ? 'Draw' : g.mode === 'duo' ? `${(g.players && g.players[g.result.result === '1-0' ? 'w' : 'b']) || (g.result.result === '1-0' ? 'White' : 'Black')} won`
  : (g.result.result === '1-0') === (g.color === 'w') ? 'You won' : 'You lost');
let gameNow = null; // [label, sub] for Home's start button while a game (computer or two players) is unfinished
function renderResume() {
  const cg = $('continue-game'), cp = $('continue-puzzle'), cs = $('continue-story'), cc = $('continue-course');
  const g = aside() ? store.loadGame().game : game;
  gameNow = null;
  if (g) {
    const p = resumePosition(g), n = p.n;
    const no = Math.floor(n / 2) + 1, who = g.mode === 'duo' ? `${(g.players && g.players.w) || 'White'} v ${(g.players && g.players.b) || 'Black'}` : opponentById(g.opp).name;
    const you = g.mode === 'duo' ? `${(g.players && g.players['wb'[p.side]]) || COLOUR[p.side]} to move` : p.side === (g.color === 'w' ? WHITE : BLACK) ? 'Your move' : `${opponentById(g.opp).name} to move`;
    const res = g.result && resultWord(g);
    // Untouched (REVIEW.md 2026-12 design rank 2): no move made since the board was set up. It invites the first move with
    // the real seat and turn, and names an imported start, so it never reads as a second save beside New game.
    const fresh = !g.result && n <= (g.from ? g.from.ply : 0), set = g.from && (g.from.by === 'fen' || g.from.by === 'pgn' ? 'Imported position' : 'Set position');
    const seat = g.mode === 'duo' ? `${(g.players && g.players['wb'[p.side]]) || COLOUR[p.side]} moves first as ${COLOUR[p.side]}` : `${COLOUR[g.color === 'w' ? WHITE : BLACK]} · ${you}`;
    const meta = g.result ? `${res} · ${Math.ceil(n / 2)} moves` : fresh ? seat : `Move ${no} · ${you}`;
    const verb = fresh ? `Play ${who}` : g.mode === 'duo' ? `Continue ${who}` : `Continue vs ${who}`;
    const kick = fresh && set ? `${set} · ` : '';
    // The shared game slot keeps its own mode, even for a result or a save from another tab.
    cg.dataset.mode = g.mode === 'duo' ? 'duo' : 'solo';
    const face = cg.querySelector('.hero-face'), who2 = g.mode === 'duo' ? 'duo' : g.opp;
    if (face.dataset.k !== who2) { face.innerHTML = who2 === 'duo' ? '<span class="seat-king half"></span>' : avatarSvg(opponentById(who2)); face.dataset.k = who2; }
    if (g.result) fillResume(cg, g, p, 'Last game', g.mode === 'duo' ? res : res === 'Draw' ? `Draw v ${who}` : `You ${res === 'You won' ? 'beat' : 'lost to'} ${who}`, `${g.mode === 'duo' ? who : `You v ${who}`}. ${meta}`);
    else fillResume(cg, g, p, verb, kick + meta, kick + meta);
    if (!g.result) gameNow = [verb, meta];
  } else cg.hidden = true;
  const pz = puzzled() ? game : (() => { const s = store.loadGame('puzzle').game; return s && s.pz && !s.pz.done ? s : null; })();
  if (pz) {
    const P = pz.pz, done = P.done ? (P.done === 'solved' ? 'Solved' : 'Missed') : '';
    const goal = goalOf({ ...P, fen: pz.fen });
    const turn = `${COLOUR[pz.color === 'w' ? WHITE : BLACK]} to play`;
    fillResume(cp, pz, resumePosition(pz), 'Puzzle', done || turn,
      `Continue your puzzle, rated ${P.rating}. ${done || `${goal} · ${turn}`}`);
  } else cp.hidden = true;
  // Story (§24): the game on screen, or one in progress.
  const sg = story() && !past() ? game : (() => { const s = storySaved(); return s && !s.result ? s : null; })();
  if (sg) {
    const p = resumePosition(sg), n = p.n;
    const o = opponentById(sg.opp), you = p.side === (sg.color === 'w' ? WHITE : BLACK) ? 'Your move' : `${o.name} to move`;
    const res = sg.result && (sg.result.result === '1/2-1/2' ? 'Draw' : (sg.result.result === '1-0') === (sg.color === 'w') ? 'You won' : 'You lost');
    const meta = res ? `${res} · ${plural(Math.ceil(n / 2), 'move')}` : n ? `Move ${Math.floor(n / 2) + 1} · ${you}` : `Not started · ${you}`;
    fillResume(cs, sg, p, 'Story', `You v ${o.name}`, `${res ? 'Back to your last Story game' : 'Continue your Story game'}, ${rungOf(o.id).toLowerCase()}. ${meta}`);
  } else cs.hidden = true;
  // A game with the coach: the one on screen, or one in progress.
  const ck = $('continue-coach'), kg = coached() && !past() ? game : (() => { const s = store.loadGame('coach-game').game; return s && !s.result ? s : null; })();
  if (kg) {
    const p = resumePosition(kg), n = p.n, you = p.side === (kg.color === 'w' ? WHITE : BLACK) ? 'Your move' : kg.stop === n ? 'Bea is waiting' : 'Bea to move';
    const meta = kg.result ? `${resultWord(kg)} · ${plural(Math.ceil(n / 2), 'move')}` : n ? `Move ${Math.floor(n / 2) + 1} · ${you}` : `Not started · ${you}`;
    fillResume(ck, kg, p, 'Coach', kg.result ? resultWord(kg) : 'You v Bea', `${kg.result ? 'Back to your last coached game' : 'Continue your coached game'}. ${meta}`);
  } else ck.hidden = true;
  // A course's line (§32): the one on screen, or one in progress.
  const cl = coursed() ? game : (() => { const s = store.loadGame('course').game; return s && s.cs && !s.cs.done ? s : null; })();
  if (cl) {
    const C = cl.cs, { c, l } = lineOf(cl);
    const [k, all] = C.plan ? [C.plan.index, C.plan.order.length] : C.ending ? [cl.moves.length >> 1] : courseCount(cl, Math.min(cl.moves.length, C.uci.length));
    const kind = C.kind === 'learn' ? 'Learn' : C.plan ? 'Review' : 'Drill';
    const meta = C.done ? 'Finished' : C.show !== undefined ? 'The plan and an example' : C.plan ? `${stageName(C)} · ${k + 1}/${all}` : k ? C.ending ? `Move ${k + 1}` : `Move ${Math.min(k + 1, all)} of ${all}` : 'Not started';
    fillResume(cc, cl, resumePosition(cl), 'Course', c.name, `${C.done ? 'Back to' : 'Continue'} ${c.name}, ${kind.toLowerCase()}: ${l.name}. ${C.plan ? '' : colourName(cl.color) + '. '}${meta}`);
  } else cc.hidden = true;
  // What's on screen comes first, then the rest in the tabs' order. Moved only when the order changes: moving a focused
  // card drops its focus.
  const on = puzzled() ? cp : story() && !past() ? cs : coursed() ? cc : coached() && !past() ? ck : cg, cards = [on, ...[cg, ck, cs, cp, cc].filter((c) => c !== on)];
  if (gameNow) {
    cards.splice(cards.indexOf(cg), 1);
    if (cg.parentNode !== $('home-feature')) $('home-feature').prepend(cg);
  }
  const now = $('resume').querySelectorAll('.resume-card');
  if (cards.some((c, i) => now[i] !== c)) $('resume-title').after(...cards);
  const shown = [...$('resume').querySelectorAll('.resume-card:not([hidden])')];
  // A live computer or two-player game sits above this region in the featured slot.
  const finished = g?.result || kg?.result || sg?.result || pz?.pz.done || cl?.cs.done;
  const heading = shown.length === 1 && shown[0] === cg ? 'Last game' : finished ? 'Recent activity' : 'In progress';
  if ($('resume-title').textContent !== heading) $('resume-title').textContent = heading;
  $('resume').hidden = !shown.length;
}
// An open Home after another tab saved, or on return to the app (DECISIONS §25): only Home's rows are redrawn, so the
// opponent, colour and module being chosen stay (a module redraws when it's chosen). Scrolled down, what you're reading
// stays put while a row comes or goes above it; a focused row that goes away hands focus on to where opening Home puts it.
// Every redraw of an open hub comes through here: Safari has no scroll anchoring to do it for us.
function refreshResume() {
  if (homeMode !== 'home') return;
  const sc = $('home').querySelector('.screen-scroll'), f = document.activeElement;
  const top = sc.scrollTop > 0 ? $('stats').getBoundingClientRect().top : null;
  renderResume(); renderHub(); renderStart(); // the start button follows the game in progress
  if (top !== null) sc.scrollTop += $('stats').getBoundingClientRect().top - top;
  if (f && f.matches('#play, .resume-card, .next-card')) {
    // Reordering an existing tile can also blur the button.
    const target = f.getClientRects().length ? f : homeFocus();
    if (target !== document.activeElement) target.focus({ preventScroll: true });
  }
}

// Home's Up next (§37): a row per module with something to start, unless that module has something in Continue. Story's
// next rung (its portrait), today's puzzle (on the real board, once the set is here) or the next one, and the next step
// of a course (its key position). Under it, how far you've got.
const courseInProgress = () => { const s = coursed() ? game : store.loadGame('course').game; return !!(s && s.cs && !s.cs.done); };
function hubCourse(data = courseData(), now = Date.now()) { // [course, label, sub, go], or null when nothing is due or new
  let c = courseTarget(data, now);
  const st = nextStep(data, c, now);
  if (st.kind === 'drill' && !st.due) c = COURSES.find((x) => nextStep(data, x, now).kind === 'learn');
  return c ? [c, ...stepOf(c, data, now)] : null;
}
let dailyKey = '';
function dailyBoards() { // today's puzzle as you'll see it (after the opponent's move): Home's row and Puzzles' Puzzle of the day
  const p = puzzleSet && dailyPuzzle(puzzleSet);
  if (!p || p.id === dailyKey) return;
  const pos = new Position(p.fen);
  pos.make(pos.moveFromUci(p.line[0]));
  $('pz-daily-board').innerHTML = $('next-puzzle').querySelector('.thumb').innerHTML = thumb(pos.board, solverColour(p) === 'Black');
  dailyKey = p.id;
}
// The tile says the least that identifies it; VoiceOver hears the title, then everything the tile leaves out.
function fillNext(el, title, detail, spoken = `${title}. ${detail}`) {
  el.querySelector('.rc-title').textContent = title; el.querySelector('.rc-sub').textContent = detail;
  el.setAttribute('aria-label', `${spoken}.`);
}
function renderHub() {
  const now = Date.now(), sp = storyData(), next = nextRung(sp), pr = puzzleProgress(puzzleData()), cd = courseData();
  const ns = $('next-story'), np = $('next-puzzle'), nc = $('next-course'), ng = $('next-game');
  // Each row's hidden is set once: hiding a focused row, even for a moment, drops its focus.
  ng.hidden = !gameNow; // with a game in progress Home's button continues it; a new one, your last computer set-up, is here
  if (gameNow) {
    const o = opponentById(homeOpp), face = ng.querySelector('.nc-face');
    if (face.dataset.k !== o.id) { face.innerHTML = `<span class="avatar">${avatarSvg(o)}</span>`; face.dataset.k = o.id; }
    fillNext(ng, 'New game', `You v ${o.name}`, `New game vs ${o.name}. Computer · ${homeColor === 'r' ? 'random colour' : `as ${{ w: 'White', b: 'Black' }[homeColor]}`} · ${setupSub()}`);
  }
  ns.hidden = storyInProgress() || complete(sp);
  if (!ns.hidden) {
    const o = opponentById(RUNGS[next].id), face = ns.querySelector('.nc-face');
    if (face.dataset.k !== o.id) { face.innerHTML = `<span class="avatar">${avatarSvg(o)}</span>`; face.dataset.k = o.id; }
    fillNext(ns, 'Story', `Next: ${o.name}`, `Story. Challenge ${o.name}. ${storyFoot(sp, null)[0]}. ${rungOf(o.id)}`);
  }
  np.hidden = pr.dailyDone && puzzleInProgress();
  if (!np.hidden) {
    const daily = !pr.dailyDone && puzzleSet && dailyPuzzle(puzzleSet);
    if (daily) dailyBoards();
    np.querySelector('.thumb').hidden = !daily; np.querySelector('.nc-face').hidden = !!daily;
    const title = pr.dailyDone ? 'Puzzle' : 'Daily puzzle';
    if (pzFail) fillNext(np, title, 'Couldn’t load. Tap to try again.', `${title}. Puzzles couldn’t be loaded. Tap to try again`);
    else if (daily) fillNext(np, title, goalOf(daily), `${title}. ${goalOf(daily)} · ${solverColour(daily)} to play`);
    else if (pr.dailyDone) fillNext(np, title, 'Start another', `${title}. Start another. ${puzzleChoice()}`);
    else fillNext(np, title, 'A new one every day');
    if (!puzzleSet && !pzFail && homeOpen) setTimeout(() => loadPuzzles().then(() => { if (homeOpen && puzzleSet) refreshResume(); }), 300); // in the background
  }
  const hc = !courseInProgress() && hubCourse(cd, now);
  nc.hidden = !hc;
  if (hc) {
    const [c, , sub] = hc, th = nc.querySelector('.thumb');
    const step = nextStep(cd, c, now), first = lineById(c, step.lines[0]), side = lineSide(c, first);
    if (th.dataset.k !== c.id + side) { th.innerHTML = thumb(keyPosition(c).board, side === 'b'); th.dataset.k = c.id + side; }
    const learn = step.kind === 'learn';
    const action = learn ? 'Learn' : c === plans ? 'Review' : 'Drill';
    const detail = (c.kind === 'opening' ? drillSide(c, step.lines) + ' · ' : '') +
      (learn ? first.name : `${plural(step.lines.length, c === plans ? 'review' : unit(c.id))} due`);
    fillNext(nc, 'Course', learn ? c.name : `${detail.split(' · ').pop()}`, c === plans ? `Course. ${action} ${c.name}. ${detail}. ${sub}` : `Course. ${action} ${c.name}. ${detail}`);
  }
  $('up-next').hidden = ns.hidden && np.hidden && nc.hidden;
  const recs = Object.values(store.loadRecords()), ps = COURSES.map((c) => courseProgress(cd, c, now)), sum = (k) => ps.reduce((a, p) => a + p[k], 0);
  const reviews = $('reviews');
  const due = sum('due');
  $('progress-title').className = due ? 'sr-only' : 'hub-head';
  reviews.hidden = !due;
  reviews.textContent = plural(due, 'review') + ' due across courses';
  const stats = [
    [pr.rating.toLocaleString('en') + (pr.provisional ? '?' : ''), 'Puzzle rating'],
    [`${complete(sp) ? RUNGS.length : next}/${RUNGS.length}`, 'Rungs'],
    [`${OPPONENTS.filter((o) => wdl(o.id, recs).w).length}/${OPPONENTS.length}`, 'Opponents'],
    [`${sum('learnt')}/${sum('lines')}`, 'Studied'],
  ].map(([value, caption]) => `<li><b>${value}</b><span>${caption}</span></li>`).join('');
  if ($('stats').innerHTML !== stats) $('stats').innerHTML = stats;
}

// ---- Records and Settings: a screen over Home (back to Home) or over the game (from Options: back to the game)
let subOpen = null, subFocus = null;
function openSub(id) {
  const from = homeOpen ? MODULE[homeMode] : 'Game'; // back to the module it was opened from (§37)
  closeSheet(false);
  settleTurn();
  if (subOpen) closeSub(false);
  subFocus = homeOpen ? document.activeElement : $('btn-options');
  subOpen = id;
  if (id === 'settings') { $('settings-body').prepend($('settings-list')); fillOptions(); fillBackup(); }
  if (id === 'records') requestAnimationFrame(renderRecords); // the screen opens at once; its tables (thirteen portraits) follow in the next frame, while it slides in
  if (id === 'story') requestAnimationFrame(renderLadder); // the same, for the ten plates
  if (id === 'courses') requestAnimationFrame(() => {
    renderCourses();
    // A report can lead to a line below the fold. Keep the pinned schedule intact.
    if (cmatch && subOpen === 'courses') $('courses-body').querySelector('.cr-mark')?.closest('button').focus();
  });
  const el = $(id);
  el.querySelector('[data-back] span').textContent = from;
  el.querySelector('[data-back]').setAttribute('aria-label', `Back to ${from.toLowerCase()}`);
  el.querySelector('.screen-scroll').scrollTop = 0;
  el.classList.add('open');
  updateInert();
  el.querySelector('[data-back]').focus({ preventScroll: true });
}
function closeSub(restore = true) {
  if (!subOpen) return;
  const was = subOpen;
  $(was).classList.remove('open');
  subOpen = null;
  updateInert();
  if (was === 'settings') { inHand = false; applyUpdateIfWaiting(); } // one that waited for a backup
  if (restore && subFocus && document.contains(subFocus)) subFocus.focus({ preventScroll: true });
}

const RELABELLED = Date.UTC(2026, 11, 25); // the ratings before weren't on a named scale (DECISIONS.md#labels)
function renderRecords() {
  const recs = Object.values(store.loadRecords()), pr = puzzleProgress(puzzleData());
  let wins = 0, games = 0;
  const row = (o, r, what) => `<tr${r.w ? ' class="beaten"' : ''}><th scope="row"><span class="rt"><span class="avatar" aria-hidden="true">${avatarSvg(o)}</span><span class="rt-name">${o.name}<small>${what}${ratingText(o, what ? ' · ' : 'Rated ')}${r.w ? ' · beaten' : ''}</small></span></span></th>`
    + `<td>${r.w}</td><td>${r.d}</td><td>${r.l}</td></tr>`;
  const head = '<thead><tr><th scope="col">Opponent</th><th scope="col"><abbr title="Wins">W</abbr></th><th scope="col"><abbr title="Draws">D</abbr></th><th scope="col"><abbr title="Losses">L</abbr></th></tr></thead>';
  const rows = OPPONENTS.map((o) => { const r = wdl(o.id, recs); wins += r.w; games += r.n; return row(o, r, ''); }).join('');
  // Story (§24): how far up the ladder, and the two opponents only the story has (games against the eleven count above).
  const sp = storyData(), sn = nextRung(sp), open = RUNGS.filter((r) => isPassed(sp, r.id)).length;
  const climb = complete(sp) ? (open ? `Complete: Neutro beaten. ${plural(open, 'new plate')} open below.` : 'Complete: every rung beaten, Neutro included.')
    : sn ? `${plural(sn, 'rung')} of ${RUNGS.length} climbed. Next: ${opponentById(RUNGS[sn].id).name}.` : 'Not started yet. Open Story on Home to begin.';
  const storyRows = STORY_CAST.map((o) => row(o, wdl(o.id, recs), rungOf(o.id))).join('');
  const pairs = tallyDuoRecords(store.loadRecords('duo-records'));
  const duoRows = [...pairs.values()].sort((x, y) => y.at - x.at)
    .map((p) => `<li>${esc(headToHeadText(p))}</li>`).join('');
  $('records-body').innerHTML = `
    <section aria-labelledby="rec-past"><h3 class="rec-head" id="rec-past">Recent games</h3>${pastList()}</section>
    <section aria-labelledby="rec-solo"><h3 class="rec-head" id="rec-solo">Against the computer</h3>
      <p class="note rec-scale">Ratings are on Chess.com rapid’s scale.${recs.some((r) => r.at < RELABELLED) ? ' Most changed in December 2026, when Tomasz, Femi, Margit and Joon also became easier: an older win over them was worth more.' : ''}</p>
      ${folded(games ? `${plural(games, 'game')}, ${plural(wins, 'win')}.` : 'No games finished yet.', `<table class="rec-table">${head}<tbody>${rows}</tbody></table>`, !games)}</section>
    <section aria-labelledby="rec-story"><h3 class="rec-head" id="rec-story">Story</h3>
      ${folded(climb, `<table class="rec-table">${head}<tbody>${storyRows}</tbody></table>`, STORY_CAST.every((o) => !wdl(o.id, recs).n))}</section>
    <section aria-labelledby="rec-pz"><h3 class="rec-head" id="rec-pz">Puzzles</h3>
      <div class="pz-card"><p class="pz-big"><b>${pr.rating.toLocaleString('en')}${pr.provisional ? '?' : ''}</b><span>Puzzle rating</span></p>
      <div class="pz-stats"><p><b>${pr.streak}</b><span>Streak</span></p><p><b>${pr.best}</b><span>Best</span></p><p><b>${pr.solved}</b><span>Solved</span></p></div></div>
      <p class="note">Puzzle of the day: ${pr.dailyDone ? 'done today' : 'not done today'}${pr.dailyRun ? ` · ${pr.dailyRun} day${pr.dailyRun === 1 ? '' : 's'} in a row` : ''}.</p></section>
    <section aria-labelledby="rec-duo"><h3 class="rec-head" id="rec-duo">Two players</h3>
      ${duoRows ? `<ul class="h2h-list">${duoRows}</ul>` : '<p class="note">Games between two named players show here.</p>'}</section>`;
}
// A section's line over its table; with no games yet, the line is a summary that opens the table of zeros (rank 11).
const folded = (line, table, empty) => (empty ? `<details class="note rec-fold"><summary>${line}</summary>${table}</details>` : `<p class="note">${line}</p>${table}`);
const CHEV = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
// Recent games (DECISIONS.md#history): every finished game, newest first, each a button that reopens it. The five latest
// show; the rest fold away, so the tables below stay near the top.
function pastList() {
  const list = Object.entries({ ...store.loadRecords('history'), ...store.loadRecords('coach-history') }).sort(([, x], [, y]) => (y.at || 0) - (x.at || 0));
  if (!list.length) return '<p class="note">Your finished games show here, to review again.</p>';
  const row = ([id, { g }]) => {
    const duoGame = g.mode === 'duo', name = !duoGame && opponentById(g.opp).name;
    const who = duoGame ? `${g.players?.w || 'White'} v ${g.players?.b || 'Black'}` : `You v ${name}`;
    const when = new Date(g.endedAt || 0).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    const facts = [resultWord(g), plural(Math.ceil(g.moves.length / 2), 'move'), g.mode === 'story' ? 'Story' : g.mode === 'coach' ? 'With the coach' : g.from ? 'From a set position' : '', when].filter(Boolean);
    const label = `${duoGame ? who : `Your game against ${name}`}: ${facts.join(', ')}.`;
    // Rank 11: Home's chevron says the row opens; the date and time stay on one line ("PM" never alone).
    return `<li><button class="past" data-past="${esc(id)}" aria-label="${esc(label)}"><span class="past-text"><b>${esc(who)}</b><small>${esc(facts.slice(0, -1).map((f) => `${f} · `).join(''))}<span class="when">${esc(when)}</span></small></span>${CHEV}</button></li>`;
  };
  const [top, rest] = [list.slice(0, 5), list.slice(5)];
  return `<ul class="past-list">${top.map(row).join('')}</ul>`
    + (rest.length ? `<details class="note past-more"><summary>Earlier games (${rest.length})</summary><ul class="past-list">${rest.map(row).join('')}</ul></details>` : '');
}
// Opens a recent game on the game screen, over whatever was there: the game in progress stays in storage (aside()).
function openPast(id) {
  mine = null;
  const h = store.loadRecords('history')[id] || store.loadRecords('coach-history')[id];
  if (!h) { renderRecords(); return; } // gone since the list was drawn (another tab took the move back)
  const go = () => { adopt({ ...h.g, past: true }); openSheet('sheet-over'); };
  closeSub(false);
  if (homeOpen) closeHome(go); else go();
}
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---- Story (DECISIONS §24): the ladder, and the story's cards over it
let scene = null, abandoned = null; // scene: { beats, at, from } while cards are shown; abandoned: what starts once the game in progress is given up
const storyInProgress = () => (story() && !game.result ? game : (() => { const s = storySaved(); return s && !s.result ? s : null; })());
const colourName = (c) => (c === 'w' ? 'White' : 'Black');
const EMBLEM = '<svg class="emblem" viewBox="0 0 24 24"><path d="M7.5 3v18M16.5 3v18M7.5 7h9M7.5 12h9M7.5 17h9"/></svg>';

// Opens the ladder (over Home or the game) and plays whatever it has to say first: the prologue, or a first win's words.
function openLadder() {
  openSub('story');
  playScene(pendingScene(storyData()));
}

// One plate of the ladder (the ladder screen, and your room on Home's Story tab, §34). Rungs you can't play yet aren't buttons.
// Passed (DECISIONS.md#added): a rung added below where you'd climbed. Open, not owed: no ring, and a "New" tag instead.
function rungPlate(p, r, i, next = nextRung(p), sg = storyInProgress()) {
  const o = opponentById(r.id), won = isBeaten(p, r.id), skip = isPassed(p, r.id), here = i === next, playing = !!sg && sg.opp === r.id;
  const state = playing ? 'game in progress' : won ? 'beaten' : skip ? 'new since you climbed past, open to play' : here ? 'next' : 'not reached yet';
  const cls = `rung${won ? ' climbed' : ''}${skip ? ' passed' : ''}${here ? ' next' : ''}${r.boss ? ' boss' : ''}`;
  const inner = `<span class="rung-no" aria-hidden="true">${i + 1}</span><span class="avatar" aria-hidden="true">${avatarSvg(o)}</span>`
    + `<span class="rung-text"><span class="rung-name">${o.name}</span><small>${playing ? 'In progress' : ratingText(o)}</small></span>`
    + (won ? '<i class="rung-won" aria-hidden="true"></i>' : here && !playing ? '<b class="rung-next" aria-hidden="true">Next</b>' : skip ? '<b class="rung-new" aria-hidden="true">New</b>' : '');
  return canPlay(p, r.id) || playing
    ? `<li><button class="${cls}" data-rung="${r.id}" aria-label="Rung ${i + 1}, ${o.name}, ${ratingText(o, 'rated about ').toLowerCase()}: ${state}.">${inner}</button></li>`
    : `<li><div class="${cls} locked"><span class="sr-only">Rung ${i + 1}: </span>${inner}<span class="sr-only">, ${state}.</span></div></li>`;
}
const storyStatus = (p, next = nextRung(p), open = RUNGS.filter((r) => isPassed(p, r.id)).length) => (complete(p)
  ? (open ? `The top plate is yours. ${plural(open, 'new plate')} open below.` : 'Every rung beaten. The top plate is yours.')
  : next ? `${next} of ${RUNGS.length} rungs climbed.` : 'Thirteen rungs. Beat the player above you to climb.'); // progress only: the next rung's plate and the button name who's next
// What Story's start button starts: the Story game in progress, or the next rung (Neutro again, once the story is complete).
function storyFoot(p = storyData(), sg = storyInProgress()) {
  const target = sg ? opponentById(sg.opp) : opponentById(RUNGS[complete(p) ? BOSS : nextRung(p)].id);
  return sg ? [`Continue against ${target.name}`, `${rungOf(target.id)} · ${sg.moves.length ? `move ${Math.floor(sg.moves.length / 2) + 1}` : 'not started'}`]
    : [`Play ${target.name} as ${colourName(colourFor(p))}`, `${complete(p) ? 'Replay' : rungOf(target.id)} · club rules`];
}
// The same button on Home and on the ladder: the game in progress; else what the story has to say first (the prologue,
// or a first win's words), ending at the next challenge; else that challenge, skipped when there's nothing new to read.
function storyGo() {
  if (storyInProgress()) { resumeStory(); return; }
  const p = storyData(), pend = pendingScene(p);
  if (pend) playScene(pend); else challenge(RUNGS[complete(p) ? BOSS : nextRung(p)].id, true);
}

// The board by the door: ten plates, Neutro at the top, grouped by room. The rung you're climbing to is in view.
function renderLadder() {
  const p = storyData(), next = nextRung(p), sg = storyInProgress();
  const rooms = CHAPTERS.map((c, ch) => `<section class="room" aria-labelledby="room-${ch}"><h3 class="rec-head" id="room-${ch}">${c.n}. ${c.title}</h3><ul class="rungs">`
    + RUNGS.map((r, i) => [r, i]).filter(([r]) => r.ch === ch).reverse().map(([r, i]) => rungPlate(p, r, i, next, sg)).join('') + '</ul></section>').reverse().join('');
  $('story-body').innerHTML = `<p class="ladder-status">${storyStatus(p, next)}</p><p class="note ladder-rules">${RULES}</p>${rooms}`;
  const [label, sub] = storyFoot(p, sg);
  $('story-play-label').textContent = label; $('story-play-sub').textContent = sub;
  $('story-play').setAttribute('aria-label', `${label}. ${sub}.`);
  const sc = $('story-body'), el = sc.querySelector('.rung.next') || sc.querySelector('.rung.boss');
  if (el) { const a = el.getBoundingClientRect(), b = sc.getBoundingClientRect(); sc.scrollTop += a.top - b.top - (b.height - a.height) / 2; }
}
// Home's Story tab (§34): where you are, the club rules, and the room you're climbing in (or playing in), as the ladder's
// plates. Redrawn only when the ladder has changed: the portraits are the heaviest part of Home.
let storyRoomKey = '';
function renderStoryHome() {
  const p = storyData(), next = nextRung(p), sg = storyInProgress(), at = sg ? rungIndex(sg.opp) : Math.min(next, BOSS), ch = RUNGS[at].ch;
  $('story-status').textContent = storyStatus(p, next);
  const key = `${next} ${sg ? sg.opp : ''} ${Object.keys(p.beaten || {}).join()}`;
  if (key === storyRoomKey) return;
  storyRoomKey = key;
  $('story-room-title').textContent = `${CHAPTERS[ch].n}. ${CHAPTERS[ch].title}`;
  // Every rung of your room, on the same rail as The Ladder's.
  $('story-room').innerHTML = RUNGS.map((r, i) => i).filter((i) => RUNGS[i].ch === ch).reverse().map((i) => rungPlate(p, RUNGS[i], i, next, sg)).join('');
}

// The opponent on rung `id`: their introduction (the first time), then the challenge card. quick: the foot button,
// which skips the card when there's nothing new to read.
function challenge(id, quick = false) {
  const p = storyData(), sg = storyInProgress();
  if (!canPlay(p, id)) return;
  if (sg && sg.opp === id) { resumeStory(); return; }
  const beats = introScene(p, id);
  if (quick && beats.length === 1 && !beats[0].seen) playRung(id); else playScene(beats); // nothing new to read
}
function playRung(id) {
  const sg = storyInProgress(), go = () => { closeScene(false); closeSub(false); if (homeOpen) closeHome(() => newStory(id)); else newStory(id); };
  if (sg && sg.opp !== id && sg.moves.length) { abandoned = go; closeScene(); openSheet('sheet-abandon'); return; } // a replay over a Story game in progress
  go();
}
// The result card's Continue, after a win that moved you up: their words, then the next opponent (or the finale).
function continueStory() {
  closeSheet(false);
  const p = storyData(), pend = pendingScene(p);
  if (pend) playScene(pend); else if (complete(p)) openLadder(); else challenge(RUNGS[nextRung(p)].id);
}

// Story cards: read at your own pace (Continue), skippable (Skip goes to the challenge, or closes). Nothing is timed.
function playScene(beats) {
  if (!beats || !beats.length) return;
  closeSheet(false);
  scene = { beats, at: 0, from: scene ? scene.from : document.activeElement };
  $('story-scene').classList.add('open');
  updateInert();
  showBeat();
}
function showBeat(refresh = false) { // refresh: another tab moved the ladder; the same card, its facts and button brought up to date
  const b = scene.beats[scene.at], ch = b.kind === 'challenge', o = b.who && opponentById(b.who), i = o ? rungIndex(o.id) : -1;
  if (b.seen && !refresh) store.update('story', (p) => markSeen(p, b, Date.now())); // shown counts as seen: Skip and leaving too
  const el = $('story-scene'), p = storyData();
  el.dataset.kind = b.kind;
  el.classList.toggle('dark', b.kind === 'boss' || (ch && i === BOSS));
  $('beat-art').innerHTML = o ? `<span class="avatar">${avatarSvg(o)}</span>` : EMBLEM;
  const kick = ch ? `${i === BOSS ? 'The final rung' : rungOf(o.id)}${b.room != null ? ` · ${CHAPTERS[b.room].title}` : isBeaten(p, o.id) ? ' · beaten' : isPassed(p, o.id) ? ' · new' : ''}` : b.kind === 'line' ? '' : b.kick || '';
  $('beat-kick').textContent = kick; $('beat-kick').hidden = !kick;
  $('beat-title').textContent = o && !b.title ? o.name : b.title || o.name;
  $('beat-text').textContent = ch ? o.blurb : b.kind === 'line' || (b.who && b.kind === 'boss') ? `“${b.text}”` : b.text;
  $('beat-text').classList.toggle('said', !ch && !!b.who);
  $('beat-say').textContent = ch && b.text ? `“${b.text}”` : ''; $('beat-say').hidden = !(ch && b.text); // their first words, after who they are
  const r = ch && wdl(o.id), colour = colourName(colourFor(p));
  $('beat-facts').innerHTML = !ch ? '' : [ratingText(o, 'Rated about '), `You play ${colour}`, 'Club rules: no takebacks, no hints, no move feedback', r.n ? `Your record: ${recText(r)}` : '']
    .filter(Boolean).map((t) => `<li>${t}</li>`).join('');
  const last = scene.at === scene.beats.length - 1, more = scene.beats.slice(scene.at + 1).some((x) => x.kind !== 'challenge');
  $('beat-next').textContent = ch ? `Play as ${colour}` : 'Continue';
  $('beat-next').setAttribute('aria-label', ch ? `Play ${o.name} as ${colour}` : 'Continue');
  $('beat-skip').textContent = ch ? 'Not now' : 'Skip';
  $('beat-skip').hidden = !ch && (last || !more);
  $('story-scene').querySelector('.scene-foot').classList.toggle('single', $('beat-skip').hidden);
  if (refresh) return;
  $('story-scene').querySelector('.screen-scroll').scrollTop = 0;
  if (motion()) $('beat').animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: M.beat, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  $('beat-title').focus({ preventScroll: true }); // VoiceOver reads the card from its heading
}
function nextBeat() {
  if (!scene) return;
  const b = scene.beats[scene.at];
  if (b.kind === 'challenge') { playRung(b.who); return; }
  if (scene.at < scene.beats.length - 1) { scene.at++; showBeat(); return; }
  closeScene(); // the last card with no challenge after it (the finale): the ladder
  if (subOpen !== 'story') openLadder();
}
function skipBeats() {
  if (!scene) return;
  const b = scene.beats[scene.at];
  if (b.kind === 'challenge') { closeScene(); return; } // Not now
  const rest = scene.beats.slice(scene.at + 1), c = rest.findIndex((x) => x.kind === 'challenge');
  store.update('story', (p) => { for (const x of rest) markSeen(p, x, Date.now()); });
  if (c >= 0) { scene.at += c + 1; showBeat(); } else { scene.at = scene.beats.length - 1; nextBeat(); }
}
function closeScene(restore = true) {
  if (!scene) return;
  const from = scene.from, rung = from && from.dataset && from.dataset.rung;
  scene = null;
  $('story-scene').classList.remove('open');
  updateInert();
  if (subOpen === 'story') renderLadder();
  else if (homeOpen && homeMode === 'story') { renderStoryHome(); renderStart(); }
  applyUpdateIfWaiting(); // the card was all an update was waiting for, if it's between games
  if (!restore) return;
  const el = subOpen === 'story' ? (rung && $('story-body').querySelector(`[data-rung="${rung}"]`)) || $('story-play')
    : from && document.contains(from) && !from.closest('[inert], .sheet:not(.open)') ? from
      : homeOpen ? (rung && $('story-room').querySelector(`[data-rung="${rung}"]`)) || null : $('btn-options');
  el?.focus({ preventScroll: true });
}

function fillOptions() {
  $('opt-sound').checked = settings.sound;
  $('opt-legal').checked = settings.legal;
  for (const b of document.querySelectorAll('.themes button')) b.setAttribute('aria-checked', String(b.dataset.theme === settings.theme));
  $('opt-update').hidden = !updateWaiting;
  $('opt-turn-row').hidden = !duo();
  $('opt-turn').checked = settings.turn;
  $('opt-flip').disabled = !game;
  // Unavailable commands stay in place, disabled, and say when they'll work (REVIEW.md 2026-12 design rank 3).
  const unless = (id, why) => {
    const reason = $(`${id}-why`);
    if ($(id).disabled !== !!why) $(id).disabled = !!why;
    if (reason.textContent !== why) reason.textContent = why;
  };
  unless('opt-share', lesson() ? 'Games only' : !game?.moves.length ? 'After a move' : '');
  unless('opt-report', lesson() ? 'Games only' : readOnly ? 'After a reload' : !game?.result ? 'After the game' : '');
}

function fillGameOver() {
  if (!game || !game.result) return;
  $('over-rematch').hidden = story() && past(); // a reopened Story game: the ladder has moved on since, and The ladder says what's next
  $('over-say').hidden = duo();
  $('over-coach').hidden = !coached();
  $('over-new').textContent = duo() ? 'New game' : 'New opponent';
  $('over-rematch').textContent = 'Rematch';
  $('over-rematch').setAttribute('aria-label', duo() ? 'Rematch, with colours swapped' : 'Rematch');
  if (duo()) {
    const r = game.result, t = resultText(), win = r.result === '1-0' ? WHITE : r.result === '0-1' ? BLACK : -1;
    $('over-avatar').innerHTML = `<span class="seat-king ${win < 0 ? 'half' : `p-${'wb'[win]}k`}"></span>`;
    $('over-title').textContent = t.title;
    $('over-reason').textContent = r.reason === 'resign' ? `${nameOf(win ^ 1)} resigned.` : `${t.reason[0].toUpperCase()}${t.reason.slice(1)}.`;
    const moves = Math.ceil(game.moves.length / 2), each = (a) => `${nameOf(WHITE)} ${a[WHITE]}, ${nameOf(BLACK)} ${a[BLACK]}`;
    $('over-stats').textContent = `${game.from ? 'From a set position, not recorded · ' : ''}${moves} move${moves === 1 ? '' : 's'} · ${game.hints || game.undos ? `hints: ${each(game.hintsBy)} · takebacks: ${each(game.undosBy)}` : 'no hints or takebacks'}`;
    fillMarks();
    return;
  }
  const o = opp(), t = resultText(), oc = outcome();
  const st = story(), p = st && storyData(), mine = st && isBeaten(p, o.id) && p.beaten[o.id].gid === game.id && rungIndex(o.id) === nextRung(p) - 1; // mine: this game moved you up (not a passed plate filled)
  $('over-new').textContent = st ? 'The ladder' : 'New opponent';
  const rematch = game.chose === 'r' ? `Rematch as ${rematchColor(game) === 'w' ? 'White' : 'Black'}` : 'Rematch';
  $('over-rematch').textContent = !st ? rematch : mine ? 'Continue' : `${isBeaten(p, o.id) ? 'Play again' : 'Try again'} as ${colourFor(p) === 'w' ? 'White' : 'Black'}`;
  $('over-rematch').setAttribute('aria-label', mine ? 'Continue the story' : $('over-rematch').textContent);
  fillTakeaway();
  $('over-avatar').innerHTML = avatarSvg(o);
  $('over-say').textContent = o.lines[oc === 'win' ? 'lose' : oc === 'loss' ? 'win' : 'draw'];
  $('over-title').textContent = t.title;
  $('over-reason').textContent = gaveUp() ? `${o.name} resigned.` : game.result.reason === 'resign' ? `You resigned against ${o.name}.` : `${t.reason[0].toUpperCase()}${t.reason.slice(1)} against ${o.name}.`;
  const moves = Math.ceil(game.moves.length / 2);
  $('over-stats').textContent = `${game.from ? 'From a set position, not recorded · ' : ''}${moves} move${moves === 1 ? '' : 's'} · ${st ? `${rungOf(o.id)} · club rules` : `${barGame() ? 'Evaluation bar on · ' : ''}${game.hints} hint${game.hints === 1 ? '' : 's'} · ${game.undos} takeback${game.undos === 1 ? '' : 's'}`}`;
  fillMarks();
}

// ---------------------------------------------------------------- PGN / share
function pgn() {
  const o = duo() ? null : opp(), d = new Date(game.startedAt);
  const date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  const res = game.result ? game.result.result : '*';
  const them = o && `${o.name} (${story() ? rungOf(o.id) : coached() ? `plays like ${o.plays}, ${o.rating}` : levelText(o).replace('Rated ', '')})`, tag = (v) => v.replace(/[\\"]/g, '\\$&'), plain = (v) => v.replace(/[{}]/g, '');
  const tags = [['Event', story() ? 'Story: the club ladder' : coached() ? 'Game with a coach' : 'Casual game'], ['Site', 'NeutroChess'], ['Date', date], ['Round', '-'], ['White', duo() ? tag(nameOf(WHITE)) : game.color === 'w' ? 'You' : them], ['Black', duo() ? tag(nameOf(BLACK)) : game.color === 'b' ? 'You' : them], ['Result', res]]; // the seven-tag roster, in order
  tags.push(['Termination', game.result ? 'normal' : 'unterminated']); // the PGN standard's words; the reason itself is a comment before the result
  if (game.fen !== START_FEN) tags.push(['SetUp', '1'], ['FEN', game.fen]);
  const each = (a) => `${plain(nameOf(WHITE))} ${a[WHITE]}, ${plain(nameOf(BLACK))} ${a[BLACK]}`;
  let body = duo() ? `{Pass and play. Hints: ${each(game.hintsBy)}; takebacks: ${each(game.undosBy)}} ` : story() ? `{Story: ${rungOf(game.opp).toLowerCase()}, club rules (no takebacks, no hints)} ` : `{${barGame() ? "Evaluation bar on. " : ""}Hints: ${game.hints}, takebacks: ${game.undos}} `, start = startSide();
  sans.forEach((s, i) => {
    const white = ((i + start) & 1) === 0, no = moveNo(i);
    if (white) body += `${no}. `; else if (i === 0) body += `${no}... `;
    body += s + ' ';
  });
  if (game.result) { const t = resultText(); body += `{${plain(t.reason ? `${t.title}, ${t.reason}` : t.title)}.} `; } // as it's announced
  body += res;
  const wrapped = body.replace(/(.{1,79})(\s|$)/g, '$1\n').trim();
  return tags.map(([k, v]) => `[${k} "${v}"]`).join('\n') + '\n\n' + wrapped + '\n';
}

async function shareGame() {
  if (!game || !game.moves.length) return;
  const text = pgn();
  try {
    if (navigator.share) { await navigator.share({ title: 'NeutroChess game', text }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast('Game copied as PGN'); } catch { toast('Sharing isn’t available here'); }
}

// ---------------------------------------------------------------- backup (DECISIONS.md#backup)
const longDate = (at) => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
const fillBackup = () => { $('backup-when').textContent = settings.backedUp ? `Last saved ${longDate(settings.backedUp)}` : 'Not saved yet'; };

let inHand = false; // the share sheet or the file picker is up: coming back from it mustn't install an update
// A text file, because every share sheet takes one, and alone: iOS would save a title or text beside it as a second file.
async function saveBackup() {
  const at = Date.now(), name = `NeutroChess backup ${dateKey()}.txt`, file = new File([makeBackup(localStorage, at)], name, { type: 'text/plain' });
  let sent = false;
  inHand = true;
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); sent = true; }
  } catch (e) { if (e?.name === 'AbortError') return; } finally { inHand = false; }
  if (!sent) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  settings.backedUp = at; persistSettings(); fillBackup();
  toast('Backup saved'); announce('Backup saved');
}

let backup = null; // the file chosen, while the question is up
async function chooseBackup(file) {
  const text = file.size > 2e7 ? '' : await file.text().catch(() => ''); // bigger than the browser's own storage: some other file
  inHand = false;
  if (subOpen !== 'settings') return;
  backup = readBackup(text);
  const plan = backup.why ? backup : planRestore(localStorage, backup), some = !plan.why && Object.keys(plan.writes).length > 0;
  restoreSays(plan.why ? 'This can’t be restored' : some ? 'Restore this backup?' : 'Nothing to restore', plan.why || (some ? addsText(plan.added) : 'Everything in this backup is already here.'), some);
  $('restore-when').textContent = plan.why || !backup.at ? '' : `Saved ${longDate(backup.at)}.`;
  $('backup-restore').focus({ preventScroll: true }); // where closing comes back to
  openSheet('sheet-restore');
}
function restoreSays(title, text, can) {
  $('restore-title').textContent = title;
  $('restore-adds').textContent = text;
  $('restore-go').hidden = !can;
  $('sheet-restore').querySelector('[data-close]').textContent = can ? 'Cancel' : 'Close';
}
function addsText({ games, puzzles, lessons, rungs, open, settings: prefs }) {
  const parts = [[games, 'game'], [puzzles, 'puzzle'], [lessons, 'course lesson'], [rungs, 'Story win']].filter(([n]) => n).map(([n, what]) => plural(n, what));
  const back = [open && 'what you hadn’t finished', prefs && 'your settings'].filter(Boolean).join(' and ');
  const adds = parts.length ? `Adds ${parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]}.` : back ? '' : 'Brings what’s here up to date with it.';
  return [adds, back && `${back[0].toUpperCase()}${back.slice(1)} ${prefs ? 'come' : 'comes'} back${parts.length ? ' too' : ''}.`, !prefs && 'What’s already here stays.'].filter(Boolean).join(' ');
}
// Worked out again at the tap, written in one go, then the app starts again from what's stored, on Home.
function restoreBackup() {
  const plan = planRestore(localStorage, backup);
  if (plan.why || !applyRestore(localStorage, plan.writes)) {
    restoreSays('This can’t be restored', plan.why || 'There isn’t enough room on this device, so nothing was changed.', false);
    $('sheet-restore').querySelector('[data-close]').focus();
    return;
  }
  try { sessionStorage.setItem('restored', '1'); } catch { /* only the words after it are lost */ }
  reloading = true;
  location.reload();
}

// ---------------------------------------------------------------- speech
let announceTimer = 0, unsaid = '';
// join: say it after a message still waiting to be said, instead of replacing it.
function announce(text, join = false) {
  const el = $('announcer');
  if (join && unsaid) text = `${unsaid} ${text}`;
  unsaid = text;
  el.textContent = '';
  clearTimeout(announceTimer);
  announceTimer = setTimeout(() => { el.textContent = text; unsaid = ''; }, 60);
}

let toastTimer = 0;
function toast(text, ms = 2200) {
  const t = $('toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

// ---------------------------------------------------------------- service worker / updates
let swReg = null, updateWaiting = false, reloading = false;
async function registerSW() {
  if (!('serviceWorker' in navigator) || VERSION.startsWith('__')) return;
  // The first install claims this page too; that must not reload it (it would eat the user's first
  // taps). Only a change from one version to another reloads.
  let controlled = !!navigator.serviceWorker.controller;
  try {
    swReg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
  } catch { return; }
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type === 'UPDATE_BLOCKED' && e.data.manual && e.source === swReg.waiting) {
      toast('Close other NeutroChess tabs, then tap Update ready again.', 5000);
    }
  });
  const onWaiting = () => {
    if (!swReg.waiting || !navigator.serviceWorker.controller) return;
    updateWaiting = true;
    $('update-dot').hidden = false; $('settings-dot').hidden = false; $('home-dot').hidden = false;
    if (sheetOpen === 'sheet-options' || subOpen === 'settings') fillOptions();
    applyUpdateIfWaiting();
  };
  onWaiting();
  swReg.addEventListener('updatefound', () => {
    const w = swReg.installing;
    w?.addEventListener('statechange', () => { if (w.state === 'installed') onWaiting(); });
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!controlled) { controlled = true; return; }
    if (reloading) return;
    reloading = true;
    location.reload();
  });
}

// Story cards wait until dismissed. A finished game with moves waits until Home opens.
function canAutoUpdate({ hasGame, finished, plies, homeOpen, storyCardOpen }) {
  return !storyCardOpen && (!hasGame || plies === 0 || (finished && homeOpen));
}

function applyUpdateIfWaiting(force = false) {
  if (!updateWaiting || !swReg || !swReg.waiting) return;
  if (!force && !canAutoUpdate({
    hasGame: !!game, finished: !!game?.result, plies: game?.moves.length ?? 0,
    homeOpen, storyCardOpen: !!scene || inHand || sheetOpen === 'sheet-restore', // nor in the middle of saving or restoring a backup
  })) return;
  swReg.waiting.postMessage({ type: 'SKIP_WAITING', manual: force });
}

let lastUpdateCheck = 0;
function checkForUpdate() {
  if (!swReg || Date.now() - lastUpdateCheck < 60000) return;
  lastUpdateCheck = Date.now();
  swReg.update().catch(() => {});
}

// ---------------------------------------------------------------- lifecycle (interruptions)
function adoptFromTab(stored) {
  if (sheetOpen === 'sheet-over' || sheetOpen === 'sheet-report' || sheetOpen === 'sheet-skip' || sheetOpen === 'sheet-lesson') closeSheet(false);
  adopt(stored);
}

function resync() {
  // Another tab (or an earlier session) may have saved since we last looked.
  if (readOnly) return;
  if (past()) { analyse(); return; } // a reopened game is never saved: what's stored is another game
  if (judging) return; // never adopt over an unjudged puzzle move
  const { game: stored, newer, changed } = store.adoptGame(saveKey());
  if (newer) { goReadOnly(); return; }
  // A departure can write identical data at a higher revision. Keep selection and searches
  // in that case. For a real edit, even at the same ply, adopt cancels work for the old line.
  if (stored && (!game || (changed && JSON.stringify(stored) !== JSON.stringify(game)))) {
    adoptFromTab(stored);
    return;
  }
  if (puzzled()) { if (!homeOpen) puzzleStep(); return; }
  if (coursed()) { if (!homeOpen) courseStep(); return; }
  if (game && stored) {
    if (!engine.pending && !thinking) maybeEngineMove();
    analyse();
  }
}

function onVisible() {
  fitViewport();
  resumeAudio();
  resync();
  if (homeOpen) refreshResume(); // a suspended page can miss another tab's storage events
  applyUpdateIfWaiting(); // a sibling may have closed while we were away
  checkForUpdate();
}

// ---------------------------------------------------------------- wiring
function wire() {
  const board = $('board');
  board.addEventListener('pointerdown', onPointerDown);
  board.addEventListener('pointermove', onPointerMove);
  board.addEventListener('pointerup', onPointerUp);
  board.addEventListener('pointercancel', onPointerUp);
  board.addEventListener('lostpointercapture', (e) => { const d = pdrag || drag; if (d && e.pointerId === d.id) onPointerUp({ pointerId: e.pointerId, type: 'pointercancel' }); });
  $('squares').addEventListener('click', onSquareClick);
  $('promo').addEventListener('click', onPromoClick);
  $('promo').addEventListener('pointerdown', (e) => { e.stopPropagation(); promoPress = true; });

  $('btn-options').addEventListener('click', () => openSheet('sheet-options'));
  $('btn-resign').addEventListener('click', () => openSheet(duo() ? 'sheet-end' : 'sheet-resign'));
  $('end-resign-w').addEventListener('click', () => { closeSheet(false); resign(WHITE); });
  $('end-resign-b').addEventListener('click', () => { closeSheet(false); resign(BLACK); });
  $('end-draw').addEventListener('click', () => { closeSheet(false); agreeDraw(); });
  $('btn-hint').addEventListener('click', requestHint);
  $('btn-back').addEventListener('click', showBack);
  $('btn-turn').addEventListener('click', closeShow);
  $('btn-show').addEventListener('click', () => openShow());
  $('btn-plan').addEventListener('click', () => setPlanning(!planning));
  $('btn-erase').addEventListener('click', () => setErasing(!erasing));
  $('btn-undo').addEventListener('click', undo);
  $('btn-here').addEventListener('click', playHere);
  $('btn-solution').addEventListener('click', showSolution);
  $('btn-retry').addEventListener('click', () => (showing() ? showAgain() : coursed() ? retryLine() : retryPuzzle()));
  $('btn-next').addEventListener('click', () => (mine && past() ? (mine.at + 1 < mine.list.length ? openMine(mine.at + 1) : openHome(true, 'puzzle')) : coursed() ? nextLine() : nextPuzzle()));
  $('pz-mine').addEventListener('click', () => { mine = null; openMine(0); });
  $('resign-confirm').addEventListener('click', () => { closeSheet(false); resign(); });
  $('scrim').addEventListener('click', () => closeSheet());
  for (const b of document.querySelectorAll('[data-close]')) b.addEventListener('click', () => closeSheet());

  $('opt-home').addEventListener('click', () => openHome());
  $('opt-records').addEventListener('click', () => openSub('records'));
  $('go-records').addEventListener('click', () => openSub('records'));
  $('records-body').addEventListener('click', (e) => { const b = e.target.closest('[data-past]'); if (b) openPast(b.dataset.past); });
  // Home's Story tab (§34): your room's plates start their rung, as on the ladder; The Ladder row opens the whole of it.
  $('story-room').addEventListener('click', (e) => { const b = e.target.closest('button[data-rung]'); if (b) challenge(b.dataset.rung); });
  $('go-ladder').addEventListener('click', openLadder);
  $('story-body').addEventListener('click', (e) => { const b = e.target.closest('button[data-rung]'); if (b) challenge(b.dataset.rung); });
  $('story-play').addEventListener('click', storyGo);
  $('beat-next').addEventListener('click', nextBeat);
  $('beat-skip').addEventListener('click', skipBeats);
  $('continue-story').addEventListener('click', resumeStory);
  $('continue-coach').addEventListener('click', () => closeHome(() => { if (!coached() || past()) { const g = store.adoptGame('coach-game').game; if (g) adopt(g); } }));
  $('coach-back').addEventListener('click', coachBack);
  $('coach-show').addEventListener('click', showLine);
  $('coach-go').addEventListener('click', () => (stopped() ? playOn() : endDemo()));
  $('coach-more').addEventListener('click', () => openSheet('sheet-coach'));
  for (const id of ['coach-games', 'plate-habits']) $(id).addEventListener('click', () => openSheet('sheet-habits'));
  $('habits-body').addEventListener('click', (e) => { const b = e.target.closest('[data-game]'); if (b) openCase(b.dataset.game, +b.dataset.ply); });
  $('coach-sheet-show').addEventListener('click', () => { closeSheet(false); showLine(); $('coach-show').focus({ preventScroll: true }); });
  $('over-next').addEventListener('click', nextStepGo);
  $('go-settings').addEventListener('click', () => openSub('settings'));
  for (const b of document.querySelectorAll('[data-back]')) b.addEventListener('click', () => closeSub());
  // Courses (§32): Home's Courses tab lists them (§34); a course opens its lines on the Courses screen.
  $('read-note').addEventListener('click', readLesson);
  $('course-note').addEventListener('click', e => {
    const b = e.target.closest('[data-option]');
    if (!b || !inPrinciple() || readOnly || game.cs.plan.phase !== 'choose') return;
    choose(game.cs, Number(b.dataset.option));
    refreshPrinciple();
  });
  $('course-setup').addEventListener('click', (e) => { const b = e.target.closest('button[data-course]'); if (b) openCourses(b.dataset.course); });
  $('continue-course').addEventListener('click', resumeCourse);
  $('courses-play').addEventListener('click', () => { const go = coursesGo; if (go) fromCourses(go); });
  $('course-info').addEventListener('click', openInfo);
  $('courses-body').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const c = courseById(cview), id = b.dataset.learn || b.dataset.line;
    if (!c || !id) return;
    if (c.kind !== 'opening' && !b.dataset.learn) {
      const saved = store.loadGame('course').game?.cs;
      if (saved?.course === c.id && saved.line === id && !saved.uci && !saved.done) {
        closeSub(false);
        return resumeCourse();
      }
    }
    const kind = b.dataset.learn || lineState(courseData(), lineKey(c.id, id)).state === 'new' ? 'learn' : 'drill';
    fromCourses(() => startLine(c.id, id, kind));
  });
  $('report-course').addEventListener('click', () => { closeSheet(false); openCourses($('report-course').dataset.course, $('report-course').dataset.line); });
  $('continue-game').addEventListener('click', resumeGame);
  $('continue-puzzle').addEventListener('click', resumePuzzle);
  $('opt-flip').addEventListener('click', () => { closeSheet(); flipBoard(); });
  $('opt-share').addEventListener('click', shareGame);
  $('backup-save').addEventListener('click', saveBackup);
  $('backup-restore').addEventListener('click', () => { inHand = true; $('restore-file').click(); });
  $('restore-file').addEventListener('cancel', () => { inHand = false; });
  $('restore-file').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) chooseBackup(f); else inHand = false; });
  $('restore-go').addEventListener('click', restoreBackup);
  $('opt-sound').addEventListener('change', (e) => { settings.sound = e.target.checked; setSoundEnabled(settings.sound); unlockAudio(); persistSettings(); });
  $('opt-legal').addEventListener('change', (e) => { settings.legal = e.target.checked; persistSettings(); renderBoard(); });
  for (const b of document.querySelectorAll('.themes button')) {
    b.addEventListener('click', () => {
      const th = b.dataset.theme;
      settings.theme = th; persistSettings(); fillOptions();
      applyTheme();
    });
  }
  $('opt-update').addEventListener('click', () => applyUpdateIfWaiting(true));
  $('opt-about').addEventListener('click', () => openSheet('sheet-about'));

  $('over-review').addEventListener('click', () => { openSheet('sheet-report'); });
  // §27: the final board, the whole of it, and the card a tap away.
  $('over-board').addEventListener('click', () => { closeSheet(false); $('show-result').focus({ preventScroll: true }); });
  $('show-result').addEventListener('click', () => openSheet('sheet-over'));
  $('opt-report').addEventListener('click', () => openSheet('sheet-report'));
  $('graph').addEventListener('click', (event) => {
    const rect = $('graph').getBoundingClientRect();
    const fraction = event.detail ? (event.clientX - rect.left) / rect.width : 0;
    const ply = Math.round(Math.max(0, Math.min(1, fraction)) * sans.length);
    closeSheet(false);
    setView(ply);
    if (ply && viewPly === null) announce(plyText(ply));
    $(ply < sans.length ? 'next-move' : 'prev-move').focus({ preventScroll: true });
  });
  $('report-start').addEventListener('click', startReview);
  $('over-rematch').addEventListener('click', () => { // two players: colours swap, names stay with the people
    if (story()) { const p = storyData(); if (isBeaten(p, game.opp) && p.beaten[game.opp].gid === game.id) continueStory(); else { closeSheet(false); newStory(game.opp); } return; }
    closeSheet(false);
    const g = game;
    if (coached()) { newCoach(g.chose, rematchColor(g)); return; }
    whenFree(duo() ? () => newDuo({ w: g.players.b, b: g.players.w }, g.chose, startOf(g)) : () => newGame(g.opp, g.chose || g.color, startOf(g), rematchColor(g)));
  });
  $('over-new').addEventListener('click', () => (story() ? openLadder() : openHome(true, duo() ? 'duo' : 'solo'))); // New opponent: Computer
  $('over-share').addEventListener('click', shareGame);

  $('moves').addEventListener('click', (e) => { const b = e.target.closest('.san'); if (b) setView(+b.dataset.ply); });
  new ResizeObserver(() => { movesOwn = false; settleMoves(); }).observe($('moves')); // the list grew, shrank or came on screen
  $('moves').addEventListener('scroll', (e) => { // the player's own scroll: every token shows, and the edges are tidied once it stops
    if (Math.abs(e.target.scrollLeft + e.target.scrollTop - movesRest) < 1) return;
    movesRest = -1; movesOwn = true;
    for (const c of e.target.querySelectorAll('.cut')) c.classList.remove('cut');
    clearTimeout(movesIdle); movesIdle = setTimeout(() => tidyMoves(false), 150);
  }, { passive: true });
  $('prev-move').addEventListener('click', () => setView((viewPly === null ? game.moves.length : viewPly) - 1));
  $('next-move').addEventListener('click', () => { if (viewPly !== null) setView(viewPly + 1); });
  $('return-live').addEventListener('click', () => {
    if (demo && (trying || !coached())) { endDemo(); $('show-why').focus({ preventScroll: true }); } else setView(trying ? trying.k : Infinity);
  });
  $('show-why').addEventListener('click', () => (trying && !foundMate() ? showPunishment() : showLine()));
  $('btn-try').addEventListener('click', startTry);
  $('next-mark').addEventListener('click', nextKeyMoment);

  $('opponents').addEventListener('click', (e) => {
    const b = e.target.closest('[data-opp]');
    if (!b) return;
    homeOpp = b.dataset.opp;
    for (const c of $('opponents').querySelectorAll('[data-opp]')) { c.setAttribute('aria-checked', String(c === b)); c.tabIndex = c === b ? 0 : -1; }
    renderPlate(); renderStart();
  });
  $('coach-pick').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    settings.coachPick = +b.dataset.pick; persistSettings(); renderPlate(); renderStart();
  });
  $('color-pick').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    homeColor = b.dataset.color;
    for (const c of $('color-pick').querySelectorAll('button')) c.setAttribute('aria-checked', String(c === b));
    renderStart();
  });
  // Solo and two players start a game (replacing one in progress, after asking); puzzles leave the game saved.
  let starting = 'solo';
  const startOver = (mode) => {
    starting = mode;
    const slot = mode !== 'duo' && homeOpp === COACH.id ? 'coach-game' : 'game'; // a game with the coach replaces only her last one
    const g = game && !past() && saveKey() === slot ? game : store.loadGame(slot).game; // while another kind of game is on screen, this one is in storage
    abandoned = () => closeHome(() => startFromHome(starting));
    if (g && !g.result && g.moves.length) { openSheet('sheet-abandon'); return; }
    abandoned();
  };
  $('play').addEventListener('click', () => {
    if (homeMode === 'puzzle') { fromHome(); return; }
    if (homeMode === 'story') { storyGo(); return; } // a Story game is kept apart from the game in progress (§24)
    if (homeMode === 'course') { courseFoot(); fromCourses(homeCourseGo); return; } // so is a course's line (§32)
    if (homeMode === 'home' && gameNow) { resumeGame(); return; } // Home's button: the game in progress, else your last computer set-up
    startOver(homeMode === 'duo' ? 'duo' : 'solo');
  });
  $('next-game').addEventListener('click', () => startOver('solo')); // your last computer set-up, over the game in progress
  $('skip-confirm').addEventListener('click', () => {
    if (!pendingSkip) return;
    const confirm = pendingSkip;
    closeSheet(false);
    confirm();
  });
  $('abandon-confirm').addEventListener('click', () => { closeSheet(false); abandoned(); });
  // Start from a position (§26): the pasted FEN or PGN is checked as it's typed; Play starts what Home's start button names.
  $('go-import').addEventListener('click', () => { openSheet('sheet-import'); checkImport(); });
  $('import-text').addEventListener('input', checkImport);
  $('import-play').addEventListener('click', () => {
    if (!imported) return;
    const start = { by: imported.kind, fen: imported.fen, moves: imported.moves }, mode = homeMode;
    const g = aside() ? store.loadGame().game : game;
    abandoned = () => closeHome(() => startFromHome(mode, start));
    closeSheet(false);
    if (g && !g.result && g.moves.length) { $('go-import').focus({ preventScroll: true }); openSheet('sheet-abandon'); return; } // Cancel comes back to Home's row
    abandoned();
  });
  $('pz-daily').addEventListener('click', e => fromHome('daily', e.currentTarget));
  $('pz-theme').addEventListener('change', (e) => { settings.ptheme = e.target.value; persistSettings(); renderStart(); renderThemeTries(); });
  $('pz-retry').addEventListener('click', (e) => fromHome('retry', e.currentTarget));
  $('diff-pick').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    settings.pdiff = b.dataset.diff; persistSettings(); renderPuzzleHome(); renderStart();
  });
  // The bar (§37): a module opens at its top (tapping the one you're in goes back to its top, as on iOS). Choosing one
  // saves nothing: launch opens Home, and settings.mode keeps what you started last.
  $('mode-pick').addEventListener('click', (e) => {
    const b = e.target.closest('[role="tab"]');
    if (!b) return;
    $('home').querySelector('.screen-scroll').scrollTop = 0; // first, while layout is clean: after the redraw it would force one
    if (b.dataset.mode !== homeMode) { homeMode = b.dataset.mode; renderHome(); }
  });
  // Home's Up next rows: what each would start is worked out again on the tap.
  $('next-story').addEventListener('click', storyGo);
  $('next-puzzle').addEventListener('click', e => fromHome(puzzleProgress(puzzleData()).dailyDone ? null : 'daily', e.currentTarget));
  $('next-course').addEventListener('click', () => { const hc = hubCourse(); if (hc) fromCourses(hc[3]); });
  // Arrow keys move through a radio group or the tabs, and choose as they go (selection follows focus).
  document.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const group = step && e.target.closest && e.target.closest('[role="radiogroup"], [role="tablist"]');
    if (!group) return;
    const items = [...group.querySelectorAll('[role="radio"], [role="tab"]')].filter((b) => !b.disabled);
    const next = items[(items.indexOf(e.target) + step + items.length) % items.length];
    if (!next) return;
    e.preventDefault();
    next.focus(); next.click();
  });
  for (const [i, id] of [[0, 'name-1'], [1, 'name-2']]) {
    const el = $(id);
    el.addEventListener('input', () => { settings.names[i] = cleanName(el.value); persistSettings(); renderDuoHome(); });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (i === 0) $('name-2').focus(); else el.blur(); } });
    // iOS can leave a standalone app scrolled after its keyboard closes (§11.1): put the window back.
    el.addEventListener('blur', () => { el.value = settings.names[i]; requestAnimationFrame(() => { if (scrollY) scrollTo(0, 0); }); });
  }
  $('home-turn').addEventListener('change', (e) => setTurn(e.target.checked));
  $('opt-turn').addEventListener('change', (e) => setTurn(e.target.checked));
  $('home-takebacks').addEventListener('change', (e) => { settings.takebacks = e.target.checked; persistSettings(); renderStart(); });
  $('home-eval').addEventListener('change', (e) => { settings.evalBar = e.target.checked; persistSettings(); renderStart(); });
  $('home-feedback').addEventListener('change', (e) => { settings.feedback = e.target.checked; persistSettings(); renderStart(); });

  document.addEventListener('keydown', (e) => {
    if (promoPending && e.key === 'Tab') {
      e.preventDefault();
      const buttons = [...$('promo').querySelectorAll('button')];
      const next = buttons.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1);
      buttons[(next + buttons.length) % buttons.length].focus({ preventScroll: true });
      return;
    }
    if (e.key !== 'Escape') return;
    if (promoPending) cancelPromo();
    else if (sheetOpen) closeSheet();
    else if (scene) closeScene();
    else if (subOpen) closeSub();
    else if (homeOpen && game) closeHome();
  });
  // Audio starts inside a tap (and restarts after iOS suspends it): on iOS that's touchend or click, not pointerdown.
  // Capture phase, so a handler that stops the event (the promotion picker) can't hide it.
  for (const t of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(t, unlockAudio, { capture: true, passive: true });

  const refit = () => { if (coached()) { coachShown = ''; renderCoach(); } }; // the coach's words are chosen to fit: again after a rotation, or a new text size
  addEventListener('resize', () => { fitViewport(); refit(); });
  addEventListener('pageshow', refit);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refit(); });
  addEventListener('orientationchange', () => setTimeout(() => { fitViewport(); }, 300));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (game) persist(); }
    else onVisible();
  });
  addEventListener('pagehide', () => { if (game) persist(); });
  addEventListener('pageshow', (e) => { if (e.persisted) onVisible(); });
  addEventListener('storage', (e) => {
    if (sheetOpen === 'sheet-skip' && e.key === store.key('puzzle')) closeSheet();
    if (e.key === store.key(saveKey()) && !drag) resync();
    if (homeOpen && ['game', 'puzzle', 'story-game', 'course', 'coach-game', 'puzzles', 'story', 'courses', 'records'].some((k) => e.key === store.key(k))) refreshResume(); // N3: the keys Home's rows and progress read (§37)
    if (e.key === store.key('courses') || e.key === store.key('course')) { // another tab's progress, or its line
      if (subOpen === 'courses') renderCourses();
      if (homeOpen && homeMode === 'course') { renderCourseHome(); renderStart(); }
    }
    if (e.key === store.key('puzzles') && homeOpen && homeMode === 'puzzle') renderPuzzleHome(); // another tab's progress
    if ((e.key === store.key('story') || e.key === store.key('story-game')) && !scene) {
      if (subOpen === 'story') renderLadder();
      if (homeOpen && homeMode === 'story') { renderStoryHome(); renderStart(); }
    }
    if (e.key === store.key('story') && scene && scene.beats[scene.at].kind === 'challenge') showBeat(true); // its colour follows the other tab's games
  });
  reducedMotion.addEventListener?.('change', () => renderBoard());
}

function applyTheme() { document.documentElement.dataset.theme = settings.theme; }

function installPieceStyles() {
  let css = `:root{--move-ms:${M.move}ms}`; // the 2D design's pieces: the first release's vector art
  for (const c of 'wb') for (const t of 'pnbrqk') css += `.p-${c}${t}{background-image:${pieceUrl(c, t)}}`;
  // Outline small black silhouettes against charcoal in the SVG itself, without a blur.
  for (const t of 'pnbrqk') css += `.cap.p-b${t},.seg-piece.p-b${t},.pc-ico.p-b${t}{background-image:${pieceUrl('b', t, true)}}`;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);
  $('brand-mark').className = 'brand-mark p-wn';
  for (const s of document.querySelectorAll('.seg-piece[data-piece], .pc-ico[data-piece]')) s.classList.add('p-' + s.dataset.piece);
}

// Geometry hooks for the e2e tests (automation only). Client coordinates.
function exposeForTests() {
  if (!navigator.webdriver) return;
  const origin = () => $('board').getBoundingClientRect();
  window.__nc = {
    canAutoUpdate,
    hitName: (x, y) => { const o = origin(), sq = hitSq(x - o.left, y - o.top); return sq < 0 ? null : sqName(sq); },
    squareGeometry: () => {
      return sqEls.map((el, v) => {
        const r = el.getBoundingClientRect(), sq = sqAt(v), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        return { name: sqName(sq), cx, cy, w: r.width, h: r.height, aim: pcs.some((p) => p.sq === sq) ? { x: cx, y: cy } : null };
      });
    },
    facing: () => (game && !spinning && !turnTimer ? 'wb'[bottomSide()] : null), // the colour at the bottom, once settled
    engineReady: () => engine.engine?.chain.then(() => true) ?? false,
    failEngine: () => engine.fail('timeout'), // the watchdog firing
    puzzle: () => (puzzled() ? { ...game.pz, fen: game.fen, moves: [...game.moves], judging: !!judging, flipped: flipped() } : null),
    // Story (§24): the game on screen, progress, the card showing; and ending the Story game on screen with a given result.
    story: () => ({ game: story() ? { id: game.id, opp: game.opp, color: game.color, feedback: game.feedback, moves: game.moves.length, result: game.result, fen: pos.fen() } : null, progress: storyData(), beat: scene ? scene.beats[scene.at] : null, mode: game && game.mode || null }),
    pgn: () => (game ? pgn() : null),
    coach: () => (coached() ? JSON.parse(JSON.stringify({ ...game, s: undefined, scored: analysisOf()?.evals.length, stopped: stopped(), demo: demo && { sans: demo.sans, fen: demo.pos.fen() } })) : null),
    // Courses (§32): the line on screen, progress, and every note the box can show, measured in the box at this size.
    course: () => (coursed() ? { ...game.cs, moves: [...game.moves], fen: pos.fen(), hint, flipped: flipped(), note: $('course-note').textContent } : null),
    courses: () => courseData(),
    noteOverflow: () => {
      const el = $('course-note'), bad = [];
      for (const c of COURSES.filter(c => c.kind === 'opening')) for (const l of c.lines) {
        const r = readLine(c, l);
        for (let n = 0; n <= r.uci.length; n++) for (const o of [{ kind: 'learn' }, { kind: 'drill', help: 2 }, { kind: 'learn', wrong: 'Qxf7+' }, { kind: 'learn', done: true }]) {
          el.innerHTML = noteHtml(c, l, r, n, o);
          if (el.scrollHeight > el.clientHeight + 1) bad.push(`${c.id}/${l.id} ${n} ${JSON.stringify(o)}: ${el.textContent}`);
        }
      }
      el.innerHTML = noteShown;
      return bad;
    },
    endStory: (oc) => { if (story() && !game.result) endGame({ result: oc === 'draw' ? '1/2-1/2' : (oc === 'win') === (game.color === 'w') ? '1-0' : '0-1', reason: oc === 'draw' ? 'agreed' : 'checkmate' }, 'Test result.'); },
  };
}

function boot() {
  fitViewport();
  applyTheme();
  setSoundEnabled(settings.sound);
  installPieceStyles();
  buildBoard();
  wire();
  exposeForTests();
  $('about-version').textContent = VERSION.startsWith('__') ? 'dev' : VERSION;
  const { game: saved, newer } = store.adoptGame();
  if (newer) goReadOnly();
  // Skip the opening slide-in on launch.
  document.documentElement.classList.add('booting');
  // Puzzles (§22): a puzzle in progress resumes exactly where it was; with puzzles chosen, Home opens on that tab.
  const pzSaved = settings.mode === 'puzzle' ? store.adoptGame('puzzle').game : null;
  // Story (§24): the Story game resumes the same way; once it's over, launch opens Home.
  const stSaved = settings.mode === 'story' ? store.adoptGame('story-game').game : null;
  // Courses (§32): the line in progress resumes; with none, Home opens on its Courses tab (§34). A Story with no game opens on Story.
  const csSaved = settings.mode === 'course' ? store.adoptGame('course').game : null;
  // A game with the coach resumes at the same move, with the same words.
  const chSaved = settings.mode === 'coach' ? store.adoptGame('coach-game').game : null;
  if (pzSaved && pzSaved.pz && !pzSaved.pz.done) { adopt(pzSaved); if (game.moves.length) announce(puzzleIntro()); } // else the first move announces it
  else if (stSaved) { adopt(stSaved); if (stSaved.result) openHome(false); else if (!stSaved.moves.length) say(opp().lines.hi); }
  else if (chSaved) { adopt(chSaved); if (chSaved.result) openHome(false); }
  else if (csSaved && csSaved.cs && !csSaved.cs.done) { adopt(csSaved); announce(courseIntro()); }
  else {
    if (saved) adopt(saved);
    // Nothing of a puzzle, Story or course to resume: Home (§37), over the game if one is in progress.
    if (!saved || saved.result || ['puzzle', 'course', 'story', 'coach'].includes(settings.mode)) openHome(false);
    else if (!saved.moves.length && !duo()) say(opp().lines.hi);
  }
  let restored = false;
  try { restored = !!sessionStorage.getItem('restored'); sessionStorage.removeItem('restored'); } catch { /* private storage */ }
  if (restored) { if (!homeOpen) openHome(false); toast('Backup restored'); announce('Backup restored'); }
  // Everything heavy-ish (engine worker, a pending computer move, service worker) starts only after
  // the first frame is on screen and has settled, so the first taps after launch are never starved.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    document.documentElement.classList.remove('booting');
    setTimeout(() => {
      engineHold = false;
      engine.start();
      maybeEngineMove();
      analyse();
      // WebKit routes worker loads through the page's main thread, so the offline install is kept
      // well clear of launch (measured: ~0.8 s of main-thread work on a starved single core).
      setTimeout(registerSW, 2500);
      setTimeout(() => { if (!homeOpen) renderHome(); }, 1200); // Home's hub, built while nothing happens, so its first open is quick (§37)
    }, 250);
  }));
  navigator.storage?.persist?.().catch(() => {});
}

boot();
