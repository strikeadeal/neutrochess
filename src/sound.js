// Recorded wooden-piece sounds: the Lichess "standard" set (lichess-org/lila, public/sound/standard), bundled in sounds/.
// Web Audio: each file is decoded once, at load, into an AudioBuffer; every play is a new AudioBufferSourceNode.
// The set has no check, castling or promotion sound (its Check.mp3 links to silence), and one notify sound stands for
// start, win, loss and draw. So castling, check and promotion play the move recording differently (VOICE).
const FILES = { move: 'move.mp3', capture: 'capture.mp3', notify: 'notify.mp3', error: 'error.mp3' };
// Every recording is scaled so its loudest 20 ms reach LEVEL (Capture's own), so capture isn't louder than move.
// The notify and error tones last longer than a knock, so they're set a little lower to sound as loud.
const LEVEL = 0.17, TRIM = { notify: 0.7, error: 0.7 };
// Each move's sound: [recording, delay (s), playback rate, gain].
const VOICE = {
  move: [['move', 0, 1, 1]],
  capture: [['capture', 0, 1, 1]],
  castle: [['move', 0, 1, 1], ['move', 0.09, 1, 0.8]], // the king lands, then the rook
  check: [['move', 0, 1.3, 1]], // a sharper, higher knock
  promote: [['move', 0, 1, 1], ['move', 0.12, 1.5, 0.6]], // the pawn lands, then a lighter tap as it changes
};
const AFTER = 0.3; // the game-end (or puzzle-miss) sound follows the move's by this much (s)

// One sound per move, from its SAN (src/chess.js): promotion, then check (mate included), castling, capture, a move.
export const moveKind = (san) => (san.includes('=') ? 'promote' : /[+#]/.test(san) ? 'check' : san.startsWith('O-O') ? 'castle' : san.includes('x') ? 'capture' : 'move');

let ctx = null, buffers = null, loading = null, enabled = true, gestureAt = -Infinity;
const live = []; // sources still playing

export function setSoundEnabled(on) { enabled = on; if (on) load(); }

// Decoded in an offline context, which never starts the audio hardware: on iOS only a tap may (unlockAudio).
// The recordings open with ~60 ms of silence; playback starts at the first sound instead (`at`).
function load() {
  if (loading || typeof OfflineAudioContext === 'undefined') return;
  const off = new OfflineAudioContext(1, 1, 44100);
  loading = Promise.all(Object.entries(FILES).map(async ([name, file]) => {
    const b = await off.decodeAudioData(await (await fetch(new URL('sounds/' + file, import.meta.url))).arrayBuffer());
    const d = b.getChannelData(0), w = Math.round(b.sampleRate / 50);
    let at = 0, loud = 0;
    while (at < d.length - 1 && Math.abs(d[at]) < 0.02) at++;
    for (let i = at; i + w <= d.length; i += w >> 1) { let s = 0; for (let j = i; j < i + w; j++) s += d[j] * d[j]; loud = Math.max(loud, s / w); }
    return [name, { b, at: at / b.sampleRate, gain: (LEVEL / Math.sqrt(loud || 1)) * (TRIM[name] || 1) }];
  })).then((all) => { buffers = Object.fromEntries(all); }, () => { loading = null; }); // failed: tried again on the next tap
}

// Every tap, click and key calls this (app.js). iOS starts Web Audio only inside one: on the first, and again after it
// suspended audio (the app in the background, a call).
export function unlockAudio() {
  if (!enabled) return;
  gestureAt = performance.now();
  load();
  if (ctx && ctx.state === 'running') return;
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // respect the silent switch, don't stop the user's music
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume().catch(() => {});
    const s = ctx.createBufferSource(); // a sound started inside the tap completes the unlock on older iOS
    s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start();
  } catch { /* audio is optional */ }
}
// Back from the background: iOS suspended the context. Where that needs a tap, unlockAudio does it on the next one.
export function resumeAudio() { if (enabled && ctx && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {}); }

function play(name, delay = 0, rate = 1, gain = 1) {
  const s = buffers && buffers[name];
  if (!enabled || !ctx || !s || document.hidden) return;
  // Locked (no tap yet, or suspended): skip it rather than queue a sound that plays late. Just after a tap the context
  // may still be starting; then it goes ahead and plays the moment it has.
  if (ctx.state !== 'running' && performance.now() - gestureAt > 1000) return;
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = s.b; src.playbackRate.value = rate; g.gain.value = s.gain * gain;
  src.connect(g).connect(ctx.destination);
  src.start(ctx.currentTime + delay, s.at);
  // Quick moves overlap instead of cutting each other off; past four sounds the oldest stops, so they never pile up.
  live.push(src);
  src.onended = () => { const i = live.indexOf(src); if (i >= 0) live.splice(i, 1); };
  if (live.length > 4) live.shift().stop();
}

export const sound = {
  move(san) { for (const v of VOICE[moveKind(san)]) play(...v); },
  start() { play('notify'); },
  end(afterMove = false) { play('notify', afterMove ? AFTER : 0); },
  error(afterMove = false) { play('error', afterMove ? AFTER : 0); },
};
