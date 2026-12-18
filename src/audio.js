// GLOWDEEP — procedural Web Audio: a slow deep-sea music box, underwater ambience, and crystal SFX.

export class GlowAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.buses = {};
    this.vol = { music: 55, sfx: 70, amb: 45, ui: 50 };
    this.muted = false;
    this.scene = 'landing';
    this.timer = null;
    this.step = 0;
    this.nextTime = 0;
    this.ambNodes = null;
    this.nextBubble = 0;
  }

  init() {
    if (this.ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { this.ctx = new AC(); } catch { return false; }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
    this.master.connect(comp); comp.connect(ctx.destination);
    for (const [name, cal] of [['music', 0.5], ['sfx', 0.85], ['amb', 0.7], ['ui', 0.6]]) {
      const g = ctx.createGain();
      g.gain.value = ((this.vol[name] || 0) / 100) * cal;
      g.connect(this.master);
      this.buses[name] = g;
    }
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    return true;
  }

  unlock() {
    if (!this.init()) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (!this.timer) {
      this.nextTime = this.ctx.currentTime + 0.08;
      this.timer = setInterval(() => this._scheduler(), 70);
    }
    this._startAmbience();
  }

  setVolumes(vols) {
    Object.assign(this.vol, vols);
    if (!this.ctx) return;
    const cal = { music: 0.5, sfx: 0.85, amb: 0.7, ui: 0.6 };
    for (const k of Object.keys(cal)) {
      const v = Math.max(0, Math.min(1, (this.vol[k] || 0) / 100));
      const target = v * cal[k];
      this.buses[k].gain.cancelScheduledValues(this.ctx.currentTime);
      this.buses[k].gain.setTargetAtTime(target, this.ctx.currentTime, 0.03);
    }
  }

  setMuted(m) {
    this.muted = !!m;
    if (!this.ctx) return;
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.04);
  }

  setScene(scene) {
    this.scene = scene;
    if (!this.ctx || !this.ambNodes) return;
    const target = scene === 'game' ? 1 : scene === 'landing' ? 0.45 : 0.2;
    this.ambNodes.fade.gain.setTargetAtTime(target, this.ctx.currentTime, 0.5);
  }

  // ---------------------------------------------------------------------------
  // Voices
  // ---------------------------------------------------------------------------
  _tone({ f = 440, f2 = null, type = 'sine', dur = 0.15, gain = 0.15, when = 0, attack = 0.005, bus = 'sfx', pan = 0 }) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f), t0);
    if (f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let node = g;
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
    osc.connect(g);
    node.connect(this.buses[bus] || this.buses.sfx);
    osc.start(t0); osc.stop(t0 + dur + 0.03);
  }

  _noise({ dur = 0.2, gain = 0.15, type = 'bandpass', freq = 1200, f2 = null, q = 1, when = 0, attack = 0.004, bus = 'sfx' }) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf; src.loop = true;
    const flt = ctx.createBiquadFilter();
    flt.type = type; flt.frequency.setValueAtTime(freq, t0); flt.Q.value = q;
    if (f2) flt.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt); flt.connect(g); g.connect(this.buses[bus] || this.buses.sfx);
    src.start(t0, Math.random()); src.stop(t0 + dur + 0.03);
  }

  _pluck(f, when = 0, gain = 0.1, bus = 'sfx', dur = 0.26) {
    if (!this.ctx) return;
    this._tone({ f, type: 'triangle', dur, gain, when, bus, attack: 0.004 });
    this._tone({ f: f * 2, type: 'sine', dur: dur * 0.55, gain: gain * 0.32, when, bus, attack: 0.003 });
  }

  _glass(f, when = 0, gain = 0.09, bus = 'sfx', dur = 0.34) {
    if (!this.ctx) return;
    this._tone({ f, type: 'sine', dur, gain, when, bus, attack: 0.003 });
    this._tone({ f: f * 2.01, type: 'sine', dur: dur * 0.6, gain: gain * 0.4, when, bus, attack: 0.002 });
    this._tone({ f: f * 3.02, type: 'sine', dur: dur * 0.35, gain: gain * 0.16, when, bus, attack: 0.002 });
  }

  duck(amount = 0.45, hold = 0.35) {
    if (!this.ctx || !this.buses.music) return;
    const g = this.buses.music.gain;
    const v = Math.max(0, Math.min(1, (this.vol.music || 0) / 100)) * 0.5;
    const now = this.ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(v * amount, now + 0.06);
    g.setTargetAtTime(v, now + hold, 0.35);
  }

  // ---------------------------------------------------------------------------
  // Music + ambience
  // ---------------------------------------------------------------------------
  _scheduler() {
    if (!this.ctx) return;
    if (this.ctx.state !== 'running') {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const STEP = 60 / 66 / 2; // eighth notes at 66 bpm
    if (this.nextTime < this.ctx.currentTime - 0.5) this.nextTime = this.ctx.currentTime + 0.05;
    while (this.nextTime < this.ctx.currentTime + 0.24) {
      if (!this.muted) this._musicStep(this.step, this.nextTime);
      this.step = (this.step + 1) % 32;
      this.nextTime += STEP;
    }
    if (!this.muted && this.ctx.currentTime > this.nextBubble) {
      this.nextBubble = this.ctx.currentTime + 0.7 + Math.random() * 1.6;
      const f = 360 + Math.random() * 380;
      this._tone({ f, f2: f * 2.1, type: 'sine', dur: 0.09, gain: 0.022, bus: 'amb', pan: (Math.random() - 0.5) * 1.2 });
    }
  }

  _musicStep(step, t0) {
    const ctx = this.ctx;
    const bar = Math.floor(step / 8);
    const s = step % 8;
    const bus = this.buses.music;
    if (!bus) return;
    const play = (f, type, dur, gain, slide = 0) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(bus);
      o.start(t0); o.stop(t0 + dur + 0.05);
    };
    const bass = [73.42, 58.27, 87.31, 65.41];
    const chords = [
      [146.83, 220.0, 329.63, 349.23],
      [116.54, 174.61, 220.0, 293.66],
      [174.61, 261.63, 329.63, 440.0],
      [130.81, 196.0, 293.66, 329.63],
    ];
    const scale = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1318.51];
    const phrases = [
      [0, -1, -1, 2, -1, 1, -1, -1, 3, -1, 2, -1, -1, 0, -1, -1, 1, -1, -1, 3, -1, 2, -1, -1, 4, -1, 3, -1, 2, -1, -1, -1],
      [2, -1, 1, -1, -1, 3, -1, -1, 4, -1, -1, 2, -1, 0, -1, -1, 1, -1, 2, -1, -1, 3, -1, -1, 5, -1, 4, -1, 3, -1, 2, -1],
      [0, -1, -1, -1, 2, -1, 3, -1, -1, 1, -1, -1, 0, -1, -1, -1, 2, -1, -1, 4, -1, 3, -1, -1, 2, -1, 1, -1, -1, 0, -1, -1],
    ];
    if (s === 0) {
      play(bass[bar], 'sine', 1.9, 0.2);
      play(bass[bar] * 2, 'triangle', 1.2, 0.05);
      for (const f of chords[bar]) play(f, 'sine', 3.4, 0.024);
    }
    if (s === 4) play(bass[bar], 'sine', 1.1, 0.11);
    const loopIdx = Math.floor(this.step / 32) % 3;
    const noteIdx = phrases[loopIdx][step];
    if (noteIdx >= 0) {
      const f = scale[noteIdx % scale.length];
      play(f, 'triangle', 0.5, 0.05);
      play(f * 2, 'sine', 0.22, 0.016);
    }
  }

  _startAmbience() {
    if (!this.ctx || this.ambNodes) return;
    const ctx = this.ctx;
    // deep rumble
    const rum = ctx.createBufferSource(); rum.buffer = this.noiseBuf; rum.loop = true;
    const rl = ctx.createBiquadFilter(); rl.type = 'lowpass'; rl.frequency.value = 170; rl.Q.value = 0.6;
    const rg = ctx.createGain(); rg.gain.value = 0.075;
    rum.connect(rl); rl.connect(rg);
    // slow water swell
    const sw = ctx.createBufferSource(); sw.buffer = this.noiseBuf; sw.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.5;
    const sg = ctx.createGain(); sg.gain.value = 0.03;
    sw.connect(bp); bp.connect(sg);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.018;
    lfo.connect(lfoG); lfoG.connect(sg.gain);
    const fade = ctx.createGain(); fade.gain.value = 0;
    rg.connect(fade); sg.connect(fade); fade.connect(this.buses.amb);
    rum.start(); sw.start(); lfo.start();
    this.ambNodes = { fade, rum, sw, lfo };
    this.setScene(this.scene);
  }

  // ---------------------------------------------------------------------------
  // UI + board SFX
  // ---------------------------------------------------------------------------
  uiClick() { this._tone({ f: 620, f2: 800, type: 'sine', dur: 0.06, gain: 0.08, bus: 'ui' }); this._noise({ dur: 0.03, gain: 0.02, freq: 4200, bus: 'ui' }); }
  uiBack() { this._tone({ f: 520, f2: 380, type: 'sine', dur: 0.07, gain: 0.07, bus: 'ui' }); }
  select() { this._glass(659.25, 0, 0.08, 'ui', 0.2); }
  deselect() { this._tone({ f: 392, f2: 294, type: 'triangle', dur: 0.08, gain: 0.05, bus: 'ui' }); }
  invalid() { this._tone({ f: 150, f2: 110, type: 'square', dur: 0.11, gain: 0.045 }); }
  place() {
    this._tone({ f: 196, f2: 130, type: 'sine', dur: 0.1, gain: 0.1 });
    this._glass(880, 0.01, 0.07, 'sfx', 0.24);
    this._noise({ dur: 0.05, gain: 0.035, freq: 2600, q: 1.4 });
  }
  flip() { this._glass(740, 0, 0.06, 'sfx', 0.16); this._glass(988, 0.05, 0.06, 'sfx', 0.2); }
  remove() { this._tone({ f: 520, f2: 760, type: 'sine', dur: 0.1, gain: 0.06 }); this._noise({ dur: 0.05, gain: 0.03, freq: 1800, f2: 3200 }); }
  clear() { this._noise({ dur: 0.16, gain: 0.05, type: 'bandpass', freq: 1600, f2: 500, q: 1 }); this._tone({ f: 440, f2: 300, type: 'sine', dur: 0.14, gain: 0.05 }); }
  fire() {
    this.duck(0.55, 0.5);
    this._tone({ f: 92, f2: 48, type: 'sine', dur: 0.34, gain: 0.2 });
    this._noise({ dur: 0.5, gain: 0.1, type: 'bandpass', freq: 420, f2: 3600, q: 0.9 });
    this._glass(1318.5, 0.03, 0.07, 'sfx', 0.5);
    this._glass(1760, 0.1, 0.05, 'sfx', 0.5);
  }
  beamTick(i = 0) { this._tone({ f: 1200 + (i % 5) * 90, type: 'sine', dur: 0.035, gain: 0.018, bus: 'sfx' }); }
  split() { this._glass(1046.5, 0, 0.07, 'sfx', 0.3); this._glass(1568, 0.04, 0.055, 'sfx', 0.34); this._noise({ dur: 0.12, gain: 0.03, type: 'highpass', freq: 5200 }); }
  wake(combo = 0) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1568.0];
    const f = scale[Math.min(combo, scale.length - 1)];
    this._glass(f, 0, 0.11, 'sfx', 0.42);
    this._tone({ f: f / 2, type: 'triangle', dur: 0.2, gain: 0.05 });
  }
  reveal() { this._tone({ f: 660, f2: 1320, type: 'sine', dur: 0.22, gain: 0.06 }); this._noise({ dur: 0.2, gain: 0.03, type: 'highpass', freq: 4200 }); }
  mismatch() { this._tone({ f: 220, f2: 160, type: 'triangle', dur: 0.14, gain: 0.07 }); this._noise({ dur: 0.06, gain: 0.03, freq: 500, type: 'lowpass' }); }
  rock() { this._tone({ f: 110, f2: 70, type: 'sine', dur: 0.16, gain: 0.12 }); this._noise({ dur: 0.08, gain: 0.05, freq: 320, type: 'lowpass' }); }
  tunnel() { this._noise({ dur: 0.22, gain: 0.07, type: 'bandpass', freq: 700, f2: 2400, q: 1.6 }); }
  fade() { this._tone({ f: 660, f2: 330, type: 'sine', dur: 0.24, gain: 0.05 }); }
  spend() { this._noise({ dur: 0.16, gain: 0.07, type: 'highpass', freq: 3600 }); this._glass(1760, 0, 0.05, 'sfx', 0.2); this._glass(2349, 0.03, 0.035, 'sfx', 0.18); }
  refund() { this._glass(880, 0, 0.07, 'sfx', 0.24); this._glass(1174.66, 0.06, 0.07, 'sfx', 0.28); }
  serve() {
    this.duck(0.4, 0.6);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, i) => this._glass(f, i * 0.07, 0.1, 'sfx', 0.42));
    this._noise({ dur: 0.6, gain: 0.04, type: 'highpass', freq: 5600, when: 0.06 });
    this._tone({ f: 65.41, type: 'sine', dur: 0.6, gain: 0.12 });
  }
  criticSting() {
    this.duck(0.55, 0.9);
    this._tone({ f: 98, type: 'sawtooth', dur: 0.7, gain: 0.045 });
    this._tone({ f: 164.8, type: 'sine', dur: 0.9, gain: 0.08 });
    this._tone({ f: 174.6, type: 'sine', dur: 0.9, gain: 0.055 });
    this._glass(659.25, 0.06, 0.06, 'sfx', 0.6);
  }
  draft() { [0, 0.07, 0.14].forEach((w, i) => this._glass([659.25, 783.99, 987.77][i], w, 0.06, 'ui', 0.3)); }
  charmPick() { this._glass(783.99, 0, 0.09, 'sfx', 0.3); this._glass(1174.66, 0.07, 0.09, 'sfx', 0.36); this._noise({ dur: 0.25, gain: 0.035, type: 'highpass', freq: 5000, when: 0.04 }); }
  stamp() { this._glass(1046.5, 0, 0.08, 'ui', 0.3); this._glass(1568, 0.07, 0.08, 'ui', 0.4); }
  win() {
    this.duck(0.3, 1.6);
    const seq = [[523.25, 0], [659.25, 0.12], [783.99, 0.24], [1046.5, 0.36], [987.77, 0.56], [1046.5, 0.68], [1318.51, 0.84], [1568, 0.98]];
    seq.forEach(([f, w]) => { this._glass(f, w, 0.11, 'sfx', 0.6); this._tone({ f: f / 2, type: 'triangle', dur: 0.5, gain: 0.06, when: w }); });
    this._noise({ dur: 1.3, gain: 0.04, type: 'highpass', freq: 5200, when: 0.36 });
    this._tone({ f: 65.41, type: 'sine', dur: 1.4, gain: 0.14 });
  }
  lose() {
    this.duck(0.4, 1.0);
    const seq = [[329.63, 0], [261.63, 0.22], [220, 0.44], [164.81, 0.68]];
    seq.forEach(([f, w]) => { this._tone({ f, type: 'triangle', dur: 0.5, gain: 0.12, when: w }); this._tone({ f: f / 2, type: 'sine', dur: 0.6, gain: 0.07, when: w }); });
    this._noise({ dur: 0.8, gain: 0.04, type: 'lowpass', freq: 300, when: 0.1 });
  }
}
