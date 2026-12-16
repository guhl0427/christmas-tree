// Christmas soundscape: a music-box / celesta alternating two complete
// public-domain carols — Jingle Bells (verse + chorus, with sleigh bells)
// and Silent Night (first stanza) — over soft major-key chord swells.
// Background music sits on its own bus at a modest level and ducks briefly
// whenever the ripple sound effect plays.
const KEYS = [60, 62, 55, 53, 58, 57, 51]; // C4 D4 G3 F3 Bb3 A3 Eb3 — one major key per tree
const SCALE = [0, 2, 4, 5, 7, 9, 11];

const MUSIC_LEVEL = 0.7;
const DUCK_RATIO = 0.35;
const DUCK_HOLD_MS = 1000;

// Notes are [scale degree, beat units, octave] in the tree's major key;
// octave -1 marks the lower register (e.g. low sol under the tonic). Chords
// are semitone offsets from the tonic placed on the same unit timeline.
const JINGLE_VERSE = {
  unit: 0.36,
  notes: [
    // Dashing through the snow
    [5, 0.5],
    [3, 0.5],
    [2, 0.5],
    [1, 0.5],
    [5, 2, -1],
    // In a one-horse open sleigh
    [5, 0.5],
    [5, 0.5],
    [5, 0.5],
    [3, 0.5],
    [2, 0.5],
    [1, 0.5],
    [6, 1.5, -1],
    // O'er the fields we go
    [6, 0.5],
    [4, 0.5],
    [3, 0.5],
    [2, 0.5],
    [7, 2, -1],
    // Laughing all the way
    [5, 0.5],
    [5, 0.5],
    [4, 0.5],
    [2, 0.5],
    [3, 2],
    // Bells on bob-tail ring
    [5, 0.5],
    [3, 0.5],
    [2, 0.5],
    [1, 0.5],
    [5, 2, -1],
    // Making spirits bright
    [5, 0.5],
    [5, 0.5],
    [5, 0.5],
    [3, 0.5],
    [2, 0.5],
    [1, 0.5],
    [6, 1.5, -1],
    // What fun it is to ride and sing a sleighing song tonight
    [6, 0.5],
    [4, 0.5],
    [3, 0.5],
    [2, 0.5],
    [5, 0.5],
    [5, 0.5],
    [5, 0.5],
    [5, 0.5],
    [6, 0.5],
    [5, 0.5],
    [4, 0.5],
    [2, 0.5],
    [1, 0.5],
    [5, 2.5],
  ],
  chords: [
    { at: 0, units: 8.5, offsets: [0, 4, 7, 12] },
    { at: 8.5, units: 4, offsets: [-5, -1, 2, 5] },
    { at: 12.5, units: 4, offsets: [0, 4, 7, 12] },
    { at: 16.5, units: 8.5, offsets: [0, 4, 7, 12] },
    { at: 25, units: 3.5, offsets: [5, 9, 12, 17] },
    { at: 28.5, units: 3, offsets: [0, 4, 7, 12] },
    { at: 31.5, units: 2.5, offsets: [-5, -1, 2, 5] },
  ],
  sleigh: [0, 16.5],
};

const JINGLE_CHORUS = {
  unit: 0.36,
  notes: [
    // Jingle bells, jingle bells
    [3, 1],
    [3, 1],
    [3, 2],
    [3, 1],
    [3, 1],
    [3, 2],
    // Jingle all the way
    [3, 1],
    [5, 1],
    [8, 1],
    [9, 1],
    [10, 3],
    // Oh what fun it is to ride
    [11, 1],
    [11, 1],
    [11, 1],
    [11, 1],
    [11, 1],
    [10, 1],
    [10, 1],
    // In a one-horse open sleigh
    [10, 0.5],
    [10, 0.5],
    [9, 0.5],
    [9, 0.5],
    [10, 0.5],
    [9, 0.5],
    [5, 2.5],
  ],
  chords: [
    { at: 0, units: 15, offsets: [0, 4, 7, 12] },
    { at: 15, units: 5, offsets: [5, 9, 12, 17] },
    { at: 20, units: 2, offsets: [0, 4, 7, 12] },
    { at: 22, units: 2.5, offsets: [0, 4, 7, 12] },
    { at: 24.5, units: 3, offsets: [-5, -1, 2, 7] },
  ],
  sleigh: [0, 4, 8, 15, 22, 25],
};

// beat units of the verse, the chorus, and the short breath between them
const VERSE_UNITS = 34;
const CHORUS_UNITS = 27.5;
const CHORUS_START = VERSE_UNITS + 1.5;

// "Silent Night" first stanza (47 notes) in the same degree notation.
const SILENT_NIGHT = {
  unit: 0.46,
  notes: [
    // Silent night, holy night
    [5, 1],
    [6, 0.5],
    [5, 1],
    [3, 1.8],
    [5, 1],
    [6, 0.5],
    [5, 1],
    [3, 1.8],
    // All is calm, all is bright
    [9, 1],
    [9, 0.6],
    [7, 1.8],
    [8, 1],
    [8, 0.6],
    [5, 2.6],
    // Round yon virgin, mother and child
    [6, 0.55],
    [6, 0.55],
    [8, 1.0],
    [7, 0.5],
    [6, 0.8],
    [5, 0.5],
    [6, 0.55],
    [5, 0.55],
    [3, 2.0],
    // Holy infant so tender and mild
    [6, 0.55],
    [6, 0.55],
    [8, 1.0],
    [7, 0.5],
    [6, 0.8],
    [5, 0.5],
    [6, 0.55],
    [5, 0.55],
    [3, 2.0],
    // Sleep in heavenly peace
    [9, 1],
    [9, 0.5],
    [11, 1.2],
    [9, 0.6],
    [7, 0.8],
    [8, 1.0],
    [10, 2.0],
    // Sleep in heavenly peace
    [8, 1.0],
    [5, 0.5],
    [3, 0.5],
    [5, 0.6],
    [4, 0.6],
    [2, 0.6],
    [1, 1.4],
    [1, 3.0],
  ],
  chords: [
    { at: 0, units: 8.6, offsets: [0, 4, 7, 12] },
    { at: 8.6, units: 3.4, offsets: [-5, -1, 2, 7] },
    { at: 12, units: 4.2, offsets: [0, 4, 7, 12] },
    { at: 16.2, units: 3.4, offsets: [5, 9, 12, 17] },
    { at: 19.6, units: 3.6, offsets: [0, 4, 7, 12] },
    { at: 23.2, units: 3.4, offsets: [5, 9, 12, 17] },
    { at: 26.6, units: 3.6, offsets: [0, 4, 7, 12] },
    { at: 30.2, units: 4.1, offsets: [-5, -1, 2, 5] },
    { at: 34.3, units: 3, offsets: [0, 4, 7, 12] },
    { at: 37.3, units: 8.2, offsets: [0, 4, 7, 12] },
  ],
};

const PLAYLIST = ['jingle', 'silent'];

const CELESTA_PARTIALS = [
  [1, 1, 1],
  [2, 0.22, 0.55],
  [3, 0.06, 0.32],
  [4.02, 0.03, 0.2],
];

const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const midiToFreq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

function degreeToSemitones(degree) {
  const index = degree - 1;
  return SCALE[((index % 7) + 7) % 7] + 12 * Math.floor(index / 7);
}

export class Soundscape {
  static isSupported() {
    return Boolean(window.AudioContext || window.webkitAudioContext);
  }

  constructor() {
    this.enabled = false;
    this.style = 0;
    this.ctx = null;
    this._songCursor = 0;
    this._songTimer = 0;
    this._duckTimer = 0;
    this._suspendTimer = 0;
    this._sources = new Set();
  }

  async setEnabled(on) {
    if (!Soundscape.isSupported()) return false;
    if (on === this.enabled) return this.enabled;

    if (on) {
      try {
        if (!this.ctx) this._build();
        clearTimeout(this._suspendTimer);
        await this.ctx.resume();
        if (this.enabled) return true;
        this.enabled = true;
        this._songCursor = 0;
        this._resetMusicLevel();
        this._rampMaster(1, 0.9);
        this._playHello();
        this._scheduleSong(rand(1500, 2400));
        return true;
      } catch (error) {
        console.warn('[soundscape] audio unavailable', error);
        return false;
      }
    }

    this.enabled = false;
    clearTimeout(this._songTimer);
    clearTimeout(this._duckTimer);
    this._duckTimer = 0;
    const now = this.ctx.currentTime;
    for (const source of this._sources) {
      try {
        source.stop(now + 0.45);
      } catch {
        /* already stopped */
      }
    }
    this.musicIn.gain.cancelScheduledValues(now);
    this.musicIn.gain.setValueAtTime(MUSIC_LEVEL, now);
    this._rampMaster(0.0001, 0.4);
    this._suspendTimer = setTimeout(() => {
      if (!this.enabled && this.ctx?.state === 'running') this.ctx.suspend().catch(() => {});
    }, 650);
    return false;
  }

  // Switching trees is silent: the key of the next song cycle follows the
  // newly selected tree while the cycle already playing keeps its own key.
  setTree(style) {
    this.style = KEYS[style] !== undefined ? style : 0;
  }

  // Ascending harp-like arpeggio anchored to the horizontal position of the ripple.
  ripple(xNorm = 0.5) {
    if (!this.enabled || !this.ctx) return;
    this._duck();
    const base = Math.max(this._tonic(this.style), 60);
    const offsets = [-12, -8, -5, 0, 4, 7, 12, 16, 19];
    const x = clamp(xNorm, 0, 1);
    const start = Math.round(x * 4);
    const pan = (x * 2 - 1) * 0.65;
    const now = this.ctx.currentTime + 0.02;
    for (let i = 0; i < 5; i++) {
      this._celesta(midiToFreq(base + offsets[start + i]), {
        when: now + i * 0.075,
        gain: 0.09 - i * 0.007,
        pan: clamp(pan + (i - 2) * 0.07, -0.85, 0.85),
        decay: 2.2 + i * 0.15,
        music: false,
      });
    }
  }

  _tonic(style) {
    return KEYS[style] ?? KEYS[0];
  }

  _deg(degree, style, octave = 0) {
    return midiToFreq(this._tonic(style) + degreeToSemitones(degree) + octave * 12);
  }

  _track(source, endTime) {
    source.stop(endTime);
    this._sources.add(source);
    source.addEventListener('ended', () => this._sources.delete(source), { once: true });
  }

  _rampMaster(target, seconds) {
    const now = this.ctx.currentTime;
    const gain = this.master.gain;
    if (typeof gain.cancelAndHoldAtTime === 'function') {
      gain.cancelAndHoldAtTime(now);
    } else {
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(Math.max(0.0001, gain.value), now);
    }
    gain.linearRampToValueAtTime(target, now + seconds);
  }

  _resetMusicLevel() {
    clearTimeout(this._duckTimer);
    this._duckTimer = 0;
    if (!this.musicIn) return;
    const now = this.ctx.currentTime;
    this.musicIn.gain.cancelScheduledValues(now);
    this.musicIn.gain.setValueAtTime(MUSIC_LEVEL, now);
  }

  // Briefly lowers the background music while an effect plays, then eases back.
  _duck() {
    if (!this.ctx || !this.musicIn) return;
    const now = this.ctx.currentTime;
    const gain = this.musicIn.gain;
    clearTimeout(this._duckTimer);
    if (typeof gain.cancelAndHoldAtTime === 'function') {
      gain.cancelAndHoldAtTime(now);
    } else {
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(Math.max(0.0001, gain.value), now);
    }
    gain.linearRampToValueAtTime(MUSIC_LEVEL * DUCK_RATIO, now + 0.06);
    this._duckTimer = setTimeout(() => {
      this._duckTimer = 0;
      if (!this.enabled || !this.ctx) return;
      const t = this.ctx.currentTime;
      const g = this.musicIn.gain;
      if (typeof g.cancelAndHoldAtTime === 'function') {
        g.cancelAndHoldAtTime(t);
      } else {
        g.cancelScheduledValues(t);
        g.setValueAtTime(Math.max(0.0001, g.value), t);
      }
      g.linearRampToValueAtTime(MUSIC_LEVEL, t + 0.9);
    }, DUCK_HOLD_MS);
  }

  _build() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;
    this._sleigh = this._sleighBuffer(ctx);

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -20;
    limiter.knee.value = 24;
    limiter.ratio.value = 3;
    limiter.attack.value = 0.01;
    limiter.release.value = 0.35;
    this.master.connect(limiter);
    limiter.connect(ctx.destination);

    this.dry = ctx.createGain();
    this.dry.gain.value = 1;
    this.dry.connect(this.master);

    const convolver = ctx.createConvolver();
    convolver.buffer = this._impulse(ctx);
    this.wet = ctx.createGain();
    this.wet.gain.value = 0.5;
    convolver.connect(this.wet);
    this.wet.connect(this.master);
    this.reverbIn = ctx.createGain();
    this.reverbIn.connect(convolver);

    // Background music feeds dry and reverb through one gain so it can duck.
    this.musicIn = ctx.createGain();
    this.musicIn.gain.value = MUSIC_LEVEL;
    this.musicIn.connect(this.dry);
    this.musicIn.connect(this.reverbIn);
  }

  _playHello() {
    // winding up the music box: do–mi–sol–do
    const now = this.ctx.currentTime + 0.03;
    [1, 3, 5, 8].forEach((degree, i) => {
      this._celesta(this._deg(degree, this.style), {
        when: now + i * 0.11,
        gain: 0.07,
        pan: (i - 1.5) * 0.1,
        decay: 2.2,
        music: false,
      });
    });
  }

  _scheduleSong(delayMs) {
    clearTimeout(this._songTimer);
    this._songTimer = setTimeout(() => {
      if (!this.enabled) return;
      // _playSong returns seconds; the loop gap below is in milliseconds.
      // Only a short breath: the chord and bell tails ring across the seam.
      const lengthMs = this._playSong() * 1000;
      this._scheduleSong(lengthMs + rand(700, 1200));
    }, delayMs);
  }

  _playSong() {
    const name = PLAYLIST[this._songCursor % PLAYLIST.length];
    this._songCursor += 1;
    if (name === 'silent') return this._playSilent();
    return this._playJingle();
  }

  _playSilent() {
    const style = this.style;
    const { unit, notes, chords } = SILENT_NIGHT;
    const now = this.ctx.currentTime + 0.06;

    let cursor = 0;
    for (const [degree, units] of notes) {
      this._celesta(this._deg(degree, style), {
        when: now + cursor * unit + rand(-0.01, 0.01),
        gain: 0.075 + rand(-0.007, 0.007),
        pan: clamp((degree % 2 ? 0.12 : -0.12) + rand(-0.05, 0.05), -0.3, 0.3),
        decay: 2.1 + rand(0, 0.5),
      });
      cursor += units;
    }
    for (const chord of chords) {
      const start = now + chord.at * unit - 0.2;
      this._swell(chord.offsets, start, chord.units * unit, { gain: 0.018, style });
    }
    return cursor * unit;
  }

  _playJingle() {
    const style = this.style;
    const { unit } = JINGLE_VERSE;
    const now = this.ctx.currentTime + 0.06;

    const playPart = (part, offsetUnits) => {
      let cursor = 0;
      for (const [degree, units, octave = 0] of part.notes) {
        this._celesta(this._deg(degree, style, octave), {
          when: now + (offsetUnits + cursor) * unit + rand(-0.01, 0.01),
          gain: 0.075 + rand(-0.007, 0.007),
          pan: clamp((degree % 2 ? 0.12 : -0.12) + rand(-0.05, 0.05), -0.3, 0.3),
          decay: 2.1 + rand(0, 0.5),
        });
        cursor += units;
      }
      for (const chord of part.chords) {
        const start = now + (offsetUnits + chord.at) * unit - 0.2;
        this._swell(chord.offsets, start, chord.units * unit, { gain: 0.018, style });
      }
      for (const atUnit of part.sleigh) {
        this._jingle(now + (offsetUnits + atUnit) * unit, {
          gain: 0.05,
          pan: rand(-0.25, 0.25),
        });
      }
    };

    playPart(JINGLE_VERSE, 0);
    playPart(JINGLE_CHORUS, CHORUS_START);
    return (CHORUS_START + CHORUS_UNITS) * unit;
  }

  _celesta(freq, { when = 0, gain = 0.08, pan = 0, decay = 2.2, music = true } = {}) {
    const ctx = this.ctx;
    const start = when || ctx.currentTime;
    const panner = ctx.createStereoPanner();
    panner.pan.value = clamp(pan, -0.85, 0.85);
    panner.connect(music ? this.musicIn : this.dry);
    if (!music) panner.connect(this.reverbIn);

    for (const [ratio, amp, life] of CELESTA_PARTIALS) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq * ratio;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(gain * amp, start + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, start + decay * life);
      osc.connect(env);
      env.connect(panner);
      osc.start(start);
      this._track(osc, start + decay * life + 0.1);
    }
  }

  // Warm choir-like swell under the melody; pure sines with a soft envelope,
  // so it never buzzes or sits as a constant drone.
  _swell(offsets, when, length, { gain = 0.018, style = 0 } = {}) {
    const ctx = this.ctx;
    const start = Math.max(when, ctx.currentTime);
    const attack = Math.min(1.6, length * 0.35);
    const release = Math.max(1.8, length * 0.45);
    const holdEnd = start + length * 0.8;
    const end = holdEnd + release;

    for (const semi of offsets) {
      const freq = midiToFreq(this._tonic(style) + semi);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(gain, start + attack);
      env.gain.setValueAtTime(gain, holdEnd);
      env.gain.linearRampToValueAtTime(0.0001, end);
      env.connect(this.musicIn);

      const fundamental = ctx.createOscillator();
      fundamental.type = 'sine';
      fundamental.frequency.value = freq;
      fundamental.connect(env);
      fundamental.start(start);
      this._track(fundamental, end + 0.1);

      const octave = ctx.createOscillator();
      octave.type = 'sine';
      octave.frequency.value = freq * 2;
      const octaveGain = ctx.createGain();
      octaveGain.gain.value = 0.12;
      octave.connect(octaveGain);
      octaveGain.connect(env);
      octave.start(start);
      this._track(octave, end + 0.1);
    }
  }

  _jingle(when, { gain = 0.05, pan = 0, rate = 1 } = {}) {
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    source.buffer = this._sleigh;
    source.playbackRate.value = rate * rand(0.94, 1.06);
    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 3800;
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 7200;
    bandpass.Q.value = 0.9;
    const level = ctx.createGain();
    level.gain.value = gain;
    const panner = ctx.createStereoPanner();
    panner.pan.value = clamp(pan, -0.8, 0.8);
    source.connect(highpass);
    highpass.connect(bandpass);
    bandpass.connect(level);
    level.connect(panner);
    panner.connect(this.musicIn);
    source.start(when || ctx.currentTime);
    this._sources.add(source);
    source.addEventListener('ended', () => this._sources.delete(source), { once: true });
  }

  _sleighBuffer(ctx) {
    const seconds = 0.42;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    const bursts = [0, 0.07, 0.14, 0.22, 0.3];
    for (let i = 0; i < length; i++) {
      const t = i / ctx.sampleRate;
      let env = 0;
      for (const burst of bursts) {
        if (t >= burst) env = Math.max(env, Math.exp(-(t - burst) * 28));
      }
      data[i] = (Math.random() * 2 - 1) * env;
    }
    return buffer;
  }

  _impulse(ctx) {
    const seconds = 2.8;
    const length = Math.floor(ctx.sampleRate * seconds);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2.6);
        data[i] = (Math.random() * 2 - 1) * decay * (1 - Math.exp(-i / 400));
      }
    }
    return impulse;
  }
}
