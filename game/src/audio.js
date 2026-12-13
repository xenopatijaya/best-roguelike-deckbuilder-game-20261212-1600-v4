// WebAudio synth: SFX + generative two-layer music (drone + minor arpeggio).
// No audio assets; everything is oscillators and filtered noise.
let ctx = null, master = null, musicTimer = null, muted = false, volume = 0.7, bossMode = false;

export function initAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : volume;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : volume; }
export function isMuted() { return muted; }
export function setVolume(v) { volume = v; if (master && !muted) master.gain.value = v; }
export function setBossMode(b) { bossMode = b; }

function tone(freq, dur, type = "sine", gain = 0.15, slide = 0, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, gain = 0.12, freq = 1200, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq; f.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}
export const sfx = {
  card() { noise(0.12, 0.08, 2400); tone(520, 0.08, "triangle", 0.05, 180); },
  attack() { noise(0.16, 0.14, 900); tone(160, 0.14, "sawtooth", 0.08, -90); },
  hit() { tone(90, 0.18, "square", 0.1, -40); noise(0.1, 0.1, 500); },
  block() { tone(300, 0.12, "triangle", 0.1, -60); tone(450, 0.1, "sine", 0.06); },
  kindle() { noise(0.7, 0.18, 700); noise(0.5, 0.12, 1600, 0.08); tone(196, 0.6, "sine", 0.1, 392); tone(587, 0.5, "triangle", 0.08, 0, 0.15); },
  ember() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, "triangle", 0.09, 0, i * 0.09)); },
  relic() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.4, "sine", 0.1, 0, i * 0.11)); },
  coin() { tone(988, 0.09, "square", 0.05); tone(1319, 0.16, "square", 0.05, 0, 0.07); },
  potion() { tone(400, 0.2, "sine", 0.09, 300); noise(0.2, 0.05, 1800); },
  steal() { tone(880, 0.25, "sawtooth", 0.06, -440); noise(0.2, 0.08, 3000); },
  death() { tone(220, 0.7, "sawtooth", 0.09, -160); noise(0.5, 0.1, 400); },
  victory() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.5, "triangle", 0.1, 0, i * 0.14)); },
  click() { tone(660, 0.05, "triangle", 0.05); },
  turn() { tone(440, 0.08, "sine", 0.05); },
};

const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33];
let step = 0;
export function startMusic() {
  if (!ctx || musicTimer) return;
  const tick = () => {
    if (!muted) {
      const s = step++;
      if (s % 16 === 0) tone(bossMode ? 98 : 110, 3.6, "sine", 0.07);
      if (s % 16 === 8) tone(bossMode ? 73.4 : 82.4, 3.6, "sine", 0.06);
      const pat = bossMode ? [0, 3, 6, 3, 7, 6, 3, 1] : [0, 2, 4, 7, 4, 2, 5, 4];
      if (s % 2 === 0) tone(SCALE[pat[(s / 2) % 8] % SCALE.length] * (bossMode ? 1 : 2), 0.5, "triangle", 0.028);
      if (bossMode && s % 4 === 2) tone(55, 0.3, "square", 0.05);
    }
    musicTimer = setTimeout(tick, bossMode ? 300 : 380);
  };
  tick();
}
export function stopMusic() { if (musicTimer) { clearTimeout(musicTimer); musicTimer = null; } }
