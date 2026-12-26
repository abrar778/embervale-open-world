/* Embervale procedural music and sound effects: pentatonic vale theme, boss intensity layer, quest, shard, coin, swing and cart engine, all offline WebAudio. */
window.EV = window.EV || {};
EV.Audio = {
  ctx: null, master: null, enabled: true, musicTimer: 0, step: 0, engine: null, engineGain: null,
  init: function () {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = this.enabled ? 0.5 : 0;
    this.master.connect(this.ctx.destination);
    this.startEngine();
  },
  setEnabled: function (on) {
    this.enabled = on;
    if (this.master) this.master.gain.linearRampToValueAtTime(on ? 0.5 : 0, this.ctx.currentTime + 0.25);
  },
  tone: function (freq, dur, type, vol, when, slideTo) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime + (when || 0);
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type || 'sine'; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol || 0.12, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.05);
  },
  chime: function () { this.tone(880, 0.5, 'sine', 0.14); this.tone(1318, 0.65, 'sine', 0.1, 0.09); this.tone(1760, 0.8, 'triangle', 0.07, 0.18); },
  coin: function () { this.tone(1320, 0.16, 'square', 0.045); this.tone(1980, 0.28, 'square', 0.04, 0.07); },
  shard: function () { this.tone(659, 0.4, 'triangle', 0.12); this.tone(988, 0.55, 'triangle', 0.1, 0.1); },
  hit: function () { this.tone(220, 0.18, 'sawtooth', 0.1, 0, 90); },
  hurt: function () { this.tone(160, 0.3, 'sawtooth', 0.13, 0, 70); },
  swing: function () { this.tone(720, 0.16, 'triangle', 0.05, 0, 240); },
  quest: function () { [523, 659, 784, 1046].forEach(function (f, i) { EV.Audio.tone(f, 0.7, 'triangle', 0.11, i * 0.13); }); },
  boss: function () { [98, 98, 147, 98, 185].forEach(function (f, i) { EV.Audio.tone(f, 0.85, 'sawtooth', 0.09, i * 0.24); }); },
  startEngine: function () {
    if (!this.ctx || this.engine) return;
    this.engine = this.ctx.createOscillator(); this.engine.type = 'sawtooth'; this.engine.frequency.value = 42;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 220;
    this.engineGain = this.ctx.createGain(); this.engineGain.gain.value = 0;
    this.engine.connect(filter); filter.connect(this.engineGain); this.engineGain.connect(this.master);
    this.engine.start();
  },
  setEngine: function (speed01, driving) {
    if (!this.engineGain) return;
    const target = driving ? 0.028 + Math.abs(speed01) * 0.075 : 0;
    this.engineGain.gain.linearRampToValueAtTime(target, this.ctx.currentTime + 0.12);
    this.engine.frequency.linearRampToValueAtTime(42 + Math.abs(speed01) * 74, this.ctx.currentTime + 0.12);
  },
  updateMusic: function (dt, intensity) {
    if (!this.ctx || !this.enabled) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = intensity > 0.5 ? 0.42 : 0.86;
    const scale = intensity > 0.5 ? [220, 261.6, 311.1, 392, 466.2, 622.3] : [261.6, 329.6, 392, 493.9, 587.3, 783.99];
    const note = scale[(this.step * 2 + Math.floor(this.step / 4)) % scale.length];
    this.tone(note, intensity > 0.5 ? 0.5 : 1.5, 'triangle', intensity > 0.5 ? 0.055 : 0.042);
    if (this.step % 8 === 0) this.tone(note / 2, 3.4, 'sine', 0.05);
    if (this.step % 16 === 8) this.tone(note * 1.5, 2.2, 'sine', 0.028, 0.2);
    this.step++;
  }
};
