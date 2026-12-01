// All sound is generated with WebAudio - no audio files.
export class Sound {
  constructor() { this.ok = false; }
  init() {
    if (this.ok) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(c.destination);
    // shared noise buffer (2 s white noise)
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    // brown-ish noise for wind
    const bb = c.createBuffer(1, len, c.sampleRate), bd = bb.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = last * 3.5; }
    this.brown = bb;
    // static channel
    this.staticGain = c.createGain(); this.staticGain.gain.value = 0; this.staticGain.connect(this.master);
    const sn = this.loopNoise(this.noise); const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    sn.connect(hp); hp.connect(this.staticGain);
    // wind
    const w = this.loopNoise(this.brown), wl = c.createBiquadFilter(); wl.type = 'lowpass'; wl.frequency.value = 400;
    this.windGain = c.createGain(); this.windGain.gain.value = 0.10; w.connect(wl); wl.connect(this.windGain); this.windGain.connect(this.master);
    // cricket bed: band-passed noise, amplitude-modulated
    const cr = this.loopNoise(this.noise), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 4700; bp.Q.value = 18;
    const am = c.createGain(); am.gain.value = 0; const lfo = c.createOscillator(); lfo.frequency.value = 22; const lg = c.createGain(); lg.gain.value = 0.6;
    lfo.connect(lg); lg.connect(am.gain); lfo.start();
    this.insectGain = c.createGain(); this.insectGain.gain.value = 0.5;
    cr.connect(bp); bp.connect(am); am.connect(this.insectGain); this.insectGain.connect(this.master);
    // second cricket layer slow pulse
    const cr2 = this.loopNoise(this.noise), bp2 = c.createBiquadFilter(); bp2.type = 'bandpass'; bp2.frequency.value = 6300; bp2.Q.value = 25;
    const am2 = c.createGain(); am2.gain.value = 0; const l2 = c.createOscillator(); l2.type = 'square'; l2.frequency.value = 3.1; const lg2 = c.createGain(); lg2.gain.value = 0.35;
    l2.connect(lg2); lg2.connect(am2.gain); l2.start(); cr2.connect(bp2); bp2.connect(am2); am2.connect(this.insectGain);
    this.ok = true; this.t = 0; this.nextFrog = 1; this.nextCrackle = 0; this.nextBeat = 0;
  }
  loopNoise(b) { const s = this.ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = Math.random(); s.start(0, Math.random() * 1.5); return s; }
  env(g, t, a, peak, dcy) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dcy); }
  noiseHit(t, freq, q, peak, dur, type = 'bandpass', dest = this.master) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); s.connect(f); f.connect(g); g.connect(dest); this.env(g, t, 0.005, peak, dur); s.start(t, Math.random()); s.stop(t + dur + 0.1);
  }
  tone(t, f0, f1, peak, dur, type = 'sine', dest = this.master) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(g); g.connect(dest); this.env(g, t, 0.01, peak, dur); o.start(t); o.stop(t + dur + 0.1);
  }
  step(road, sprint) {
    if (!this.ok) return; const t = this.ctx.currentTime;
    if (road) this.noiseHit(t, 1400 + Math.random() * 400, 1.2, sprint ? 0.35 : 0.22, 0.07);
    else { this.noiseHit(t, 600 + Math.random() * 300, 0.8, sprint ? 0.4 : 0.26, 0.12); this.noiseHit(t + 0.02, 3000, 2, 0.05, 0.08); }
  }
  frog() {
    const c = this.ctx, t = c.currentTime, n = 2 + (Math.random() * 4 | 0), f = 180 + Math.random() * 220, pan = c.createStereoPanner ? c.createStereoPanner() : null;
    const out = c.createGain(); out.gain.value = 0.15 + Math.random() * 0.2; if (pan) { pan.pan.value = Math.random() * 2 - 1; out.connect(pan); pan.connect(this.master); } else out.connect(this.master);
    for (let i = 0; i < n; i++) this.tone(t + i * 0.16, f * 1.3, f, 0.5, 0.09, 'square', out);
  }
  pageSting() { if (!this.ok) return; const t = this.ctx.currentTime; this.tone(t, 70, 40, 0.8, 2.2, 'sawtooth'); this.tone(t, 72.5, 41, 0.5, 2.2, 'sine'); this.noiseHit(t, 300, 0.7, 0.5, 1.6, 'lowpass'); }
  boom() { if (!this.ok) return; const t = this.ctx.currentTime; this.tone(t, 55, 30, 0.9, 1.4, 'sine'); this.noiseHit(t, 120, 0.5, 0.6, 1.0, 'lowpass'); }
  click() { if (!this.ok) return; this.noiseHit(this.ctx.currentTime, 2500, 3, 0.25, 0.03); }
  scream() {
    if (!this.ok) return; const c = this.ctx, t = c.currentTime;
    for (const f of [380, 452, 617]) { this.tone(t, f, f * 0.55, 0.35, 1.5, 'sawtooth'); }
    this.noiseHit(t, 2000, 0.4, 1.0, 1.6, 'bandpass'); this.tone(t, 90, 40, 1.0, 1.6, 'square');
  }
  update(dt, s) { // s: {static, near(0..1), outdoor}
    if (!this.ok) return; const c = this.ctx, t = c.currentTime;
    this.staticGain.gain.setTargetAtTime(Math.pow(s.static, 1.4) * 0.55, t, 0.05);
    this.insectGain.gain.setTargetAtTime(0.42 * (1 - s.near * 0.9), t, 0.5);
    this.nextFrog -= dt; if (this.nextFrog < 0 && s.near < 0.6) { this.frog(); this.nextFrog = 0.6 + Math.random() * 4; }
    this.nextCrackle -= dt;
    if (s.static > 0.08 && this.nextCrackle < 0) { this.noiseHit(t, 1500 + Math.random() * 5000, 3, 0.15 + s.static * 0.6, 0.02 + Math.random() * 0.04); this.nextCrackle = Math.random() * (0.25 - s.static * 0.2); }
    if (s.near > 0.05) {
      this.nextBeat -= dt;
      if (this.nextBeat < 0) { const v = 0.3 + s.near * 0.9; this.tone(t, 60, 38, v, 0.18); this.tone(t + 0.22, 55, 36, v * 0.7, 0.18); this.nextBeat = 1.15 - s.near * 0.75; }
    }
  }
  setMuted(m) { if (this.ok) this.master.gain.value = m ? 0 : 0.9; }
}
