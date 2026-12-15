// All sound is synthesized with WebAudio: no audio files, no network.
// A soft pentatonic chime climbs with the combo; wrong clicks buzz low.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, { type = "sine", dur = 0.18, gain = 0.16, delay = 0, slide = 0 } = {}) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  click() { this.tone(660, { type: "triangle", dur: 0.07, gain: 0.08 }); }

  find(combo) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
    const base = scale[Math.min(combo, scale.length - 1)];
    this.tone(base, { dur: 0.22, gain: 0.18 });
    this.tone(base * 1.5, { dur: 0.26, gain: 0.12, delay: 0.06 });
    this.tone(base * 2, { dur: 0.3, gain: 0.07, delay: 0.12 });
  }

  wrong() {
    this.tone(160, { type: "sawtooth", dur: 0.22, gain: 0.1, slide: -70 });
    this.tone(113, { type: "square", dur: 0.2, gain: 0.05, delay: 0.02 });
  }

  hint() {
    [1567.98, 2093, 2637].forEach((f, i) =>
      this.tone(f, { dur: 0.35, gain: 0.06, delay: i * 0.07 }));
  }

  tick() { this.tone(980, { type: "square", dur: 0.05, gain: 0.045 }); }

  win() {
    [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.51].forEach((f, i) =>
      this.tone(f, { type: "triangle", dur: 0.34, gain: 0.16, delay: i * 0.11 }));
  }

  lose() {
    [392, 349.23, 311.13, 261.63].forEach((f, i) =>
      this.tone(f, { type: "triangle", dur: 0.32, gain: 0.13, delay: i * 0.16 }));
  }
}
