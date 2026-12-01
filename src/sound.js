// Sounds are synthesised with Web Audio: no audio files, nothing to license or download.
let ctx = null, noise = null, enabled = true, pitch = 1, hard = 1;

export function setSoundEnabled(on) { enabled = on; }
// The board's material colours the sound of a piece landing: walnut is warmer, slate harder and brighter.
export function setSoundMaterial(theme) { pitch = theme === 'slate' ? 1.32 : theme === 'walnut' ? 0.88 : 1; hard = theme === 'slate' ? 0.55 : 1; }

// Must be called from a user gesture on iOS (first tap) to unlock audio.
// (With sound off, audio is never initialised at all.)
export function unlockAudio() {
  if (!enabled) return;
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // respect the silent switch, don't stop the user's music
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
    }
    if (ctx.state !== 'running') ctx.resume();
  } catch { /* audio is optional */ }
}

function ready() {
  if (!enabled || !ctx || ctx.state !== 'running') return false;
  if (!noise) { // built on first use, not inside the first tap
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.12), ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) { const k = 1 - i / d.length; d[i] = (Math.random() * 2 - 1) * k * k * k; }
  }
  return true;
}

// A wooden "tock": filtered noise burst plus a short pitched body.
function tock(freq, gain, q = 6, at = 0) {
  const t = ctx.currentTime + at;
  freq *= pitch; q *= hard;
  const src = ctx.createBufferSource(); src.buffer = noise;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq * 2.2; bp.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  src.connect(bp).connect(g).connect(ctx.destination); src.start(t); src.stop(t + 0.12);
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.7, t + 0.07);
  const og = ctx.createGain(); og.gain.setValueAtTime(gain * 0.5, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
  o.connect(og).connect(ctx.destination); o.start(t); o.stop(t + 0.1);
}

function chime(notes, gain = 0.12) {
  notes.forEach((f, i) => {
    const t = ctx.currentTime + i * 0.12;
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.5);
  });
}

export const sound = {
  move() { if (ready()) tock(420, 0.5); },
  capture() { if (ready()) { tock(520, 0.6, 3); tock(360, 0.35, 5, 0.035); } },
  castle() { if (ready()) { tock(420, 0.45); tock(400, 0.4, 6, 0.09); } },
  check() { if (ready()) { tock(480, 0.5); chime([880], 0.07); } },
  end(kind) { if (ready()) chime(kind === 'win' ? [523, 659, 784] : kind === 'loss' ? [523, 440, 349] : [523, 523]); },
  tick() { if (ready()) tock(900, 0.12, 10); },
  good() { if (ready()) { tock(420, 0.42); chime([659, 988], 0.07); } }, // puzzles: a right move
  bad() { if (ready()) { tock(210, 0.55, 3); chime([233], 0.05); } }, // puzzles: a wrong one
  fall() { if (ready()) { tock(240, 0.55, 3); tock(300, 0.3, 4, 0.11); } }, // the king lands on its side
};
