// Tumbleyard — tiny synthesized sound effects. No audio files at all:
// every thud, click and boom is an oscillator shaped by WebAudio, so the
// game stays a handful of static files with zero network requests.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastThud = 0;
  }

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  tone(freq, dur, type, gain, slideTo) {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  thud(speed) {
    const now = performance.now();
    if (now - this.lastThud < 70) return; // impacts arrive in bursts; thin them out
    this.lastThud = now;
    const vol = Math.min(0.25, 0.05 + speed / 4000);
    this.tone(90 + Math.random() * 40, 0.12, 'sine', vol, 55);
  }

  click() { this.tone(660, 0.06, 'triangle', 0.12); }

  pop() { this.tone(320, 0.09, 'square', 0.1, 640); }

  boom() {
    this.tone(70, 0.5, 'sine', 0.35, 32);
    this.tone(180, 0.25, 'sawtooth', 0.12, 60);
  }

  win() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.18, 'triangle', 0.15), i * 110);
    });
  }
}
