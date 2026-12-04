// Tiny synthesized UI sounds (Web Audio – no audio files to host).
let ctx = null;
let enabled = true;

export const setSfxEnabled = (v) => { enabled = !!v; };

function audio() {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

// One short enveloped tone, optionally gliding from f to f2.
function tone(c, { f, f2, at = 0, dur = 0.09, type = "sine", vol = 0.05 }) {
  const t0 = c.currentTime + at;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.03);
}

const SOUNDS = {
  click: (c) => tone(c, { f: 1200, f2: 640, dur: 0.07, type: "triangle", vol: 0.045 }),
  toggle: (c) => { tone(c, { f: 520, at: 0, dur: 0.08, type: "square", vol: 0.025 }); tone(c, { f: 880, at: 0.07, dur: 0.1, type: "square", vol: 0.025 }); },
  send: (c) => { tone(c, { f: 480, f2: 760, dur: 0.1, type: "sine", vol: 0.06 }); tone(c, { f: 760, f2: 1180, at: 0.08, dur: 0.12, type: "sine", vol: 0.05 }); },
  receive: (c) => { tone(c, { f: 880, dur: 0.14, vol: 0.07 }); tone(c, { f: 1320, at: 0.12, dur: 0.16, vol: 0.06 }); tone(c, { f: 1760, at: 0.26, dur: 0.22, vol: 0.045 }); },
};

export function play(name = "click") {
  if (!enabled) return;
  try { const c = audio(); if (c && SOUNDS[name]) SOUNDS[name](c); } catch { /* audio is optional */ }
}
