// Neon Courier — every sound is synthesized with WebAudio: no audio files.
// A low engine hum follows the scooter's speed; short blips mark each action.

export class SoundEngine {
  constructor() {
    this.context = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineOsc2 = null;
    this.engineGain = null;
    this.engineFilter = null;
  }

  /** Create the audio context on the first user gesture; safe to call repeatedly. */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = this.context.createGain();
    gain.gain.value = 0;
    const osc = this.context.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 55;
    const osc2 = this.context.createOscillator();
    osc2.type = 'square';
    osc2.frequency.value = 82;
    const gain2 = this.context.createGain();
    gain2.gain.value = 0.4;
    osc.connect(filter);
    osc2.connect(gain2);
    gain2.connect(filter);
    filter.connect(gain);
    gain.connect(this.context.destination);
    osc.start();
    osc2.start();
    this.engineOsc = osc;
    this.engineOsc2 = osc2;
    this.engineGain = gain;
    this.engineFilter = filter;
  }

  /** Set the engine hum from 0 (idling) to 1 (full speed). */
  setEngine(amount, running) {
    if (!this.context || !this.engineGain) return;
    const target = !running || this.muted ? 0 : 0.05 + amount * 0.05;
    this.engineGain.gain.setTargetAtTime(target, this.context.currentTime, 0.1);
    const base = 52 + amount * 46;
    this.engineOsc.frequency.setTargetAtTime(base, this.context.currentTime, 0.1);
    this.engineOsc2.frequency.setTargetAtTime(base * 1.5, this.context.currentTime, 0.1);
    this.engineFilter.frequency.setTargetAtTime(320 + amount * 700, this.context.currentTime, 0.1);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.context) this.setEngine(0, false);
    return this.muted;
  }

  /** A short tone that slides from `from` to `to` hertz. */
  tone(from, to, duration, type, volume, delay = 0) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + delay;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(this.context.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  /** A burst of filtered noise (crashes, skids). */
  noise(duration, volume, frequency = 1200) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime;
    const length = Math.floor(this.context.sampleRate * duration);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.context.destination);
    source.start(start);
  }

  pickup() {
    this.tone(520, 880, 0.12, 'sine', 0.22);
    this.tone(780, 1180, 0.1, 'sine', 0.14, 0.06);
  }

  coin() {
    this.tone(1320, 1320, 0.07, 'triangle', 0.16);
    this.tone(1760, 1760, 0.12, 'triangle', 0.16, 0.06);
  }

  deliver() {
    this.tone(523, 523, 0.1, 'triangle', 0.2);
    this.tone(659, 659, 0.1, 'triangle', 0.2, 0.09);
    this.tone(784, 784, 0.14, 'triangle', 0.2, 0.18);
    this.tone(1047, 1047, 0.22, 'triangle', 0.22, 0.27);
  }

  crash() {
    this.noise(0.35, 0.5, 900);
    this.tone(180, 40, 0.3, 'sawtooth', 0.3);
  }

  nearMiss() {
    this.noise(0.12, 0.12, 3200);
  }

  tick() {
    this.tone(980, 980, 0.06, 'square', 0.1);
  }

  powerup() {
    this.tone(440, 660, 0.09, 'sine', 0.18);
    this.tone(660, 990, 0.12, 'sine', 0.18, 0.08);
  }

  denied() {
    this.tone(220, 160, 0.16, 'square', 0.14);
  }

  win() {
    const notes = [523, 659, 784, 1047, 1319, 1568];
    notes.forEach((note, i) => this.tone(note, note, 0.24, 'triangle', 0.2, i * 0.11));
  }

  gameOver() {
    const notes = [392, 330, 262, 196];
    notes.forEach((note, i) => this.tone(note, note * 0.94, 0.26, 'triangle', 0.18, i * 0.16));
  }
}
