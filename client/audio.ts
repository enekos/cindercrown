/** Every sound is synthesised: FM voices, filtered noise, and a small step sequencer. No audio files. */

type Sfx = 'swing' | 'hit' | 'heavy' | 'hurt' | 'jump' | 'pickup' | 'shard' | 'ritual' | 'join' | 'quake' | 'flame' | 'storm' | 'well' | 'fall' | 'death' | 'crab' | 'clear' | 'wipe' | 'taunt' | 'boon' | 'freeze' | 'clang' | 'explode' | 'fuse' | 'cannon' | 'bell' | 'rescue' | 'break' | 'arrow' | 'warn' | 'rune' | 'equip';

// Semitone offsets from the stage root, 16 steps per bar, -1 rests. Original riffs in natural minor.
const SONGS = [
  { bpm: 132, root: 45, bass: [0, -1, 0, 0, -1, 0, 3, -1, 5, -1, 5, 5, -1, 3, 0, -1], lead: [12, -1, 15, -1, 19, -1, 17, 15, -1, 12, -1, 10, 12, -1, -1, -1] },
  { bpm: 144, root: 43, bass: [0, 0, -1, 0, 7, -1, 0, -1, 8, 8, -1, 8, 7, -1, 5, 3], lead: [19, -1, -1, 17, 15, -1, 14, -1, 15, -1, 12, -1, 14, 15, 17, -1] },
  { bpm: 120, root: 40, bass: [0, -1, 0, -1, 0, 1, 0, -1, 6, -1, 6, -1, 5, -1, 1, -1], lead: [12, 13, -1, 12, -1, 18, -1, 17, 13, -1, 12, -1, -1, 8, 7, -1] },
  { bpm: 108, root: 47, bass: [0, -1, -1, 0, -1, -1, 7, -1, 3, -1, -1, 3, -1, 5, -1, -1], lead: [19, -1, 15, -1, 12, -1, 14, -1, 15, -1, 19, -1, 22, -1, 19, -1] },
  { bpm: 152, root: 38, bass: [0, 0, 0, -1, 0, 0, 3, -1, 0, 0, 0, -1, 8, 7, 5, 3], lead: [12, -1, 12, 15, -1, 17, -1, 19, 20, -1, 19, -1, 17, 15, 14, -1] },
];

const hz = (note: number): number => 440 * 2 ** ((note - 69) / 12);

export class Audio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private song = -1;
  private stepAt = 0;
  private stepN = 0;
  private timer = 0;
  muted = false;

  /** Browsers only allow audio after a user gesture; call from a click or key handler. */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(ctx.destination);
    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = 0.32;
    this.musicGain.connect(this.master);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.timer = window.setInterval(() => this.schedule(), 40);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  music(song: number): void {
    if (song === this.song) return;
    this.song = song;
    this.stepN = 0;
    this.stepAt = this.ctx ? this.ctx.currentTime + 0.1 : 0;
  }

  private fm(dest: AudioNode, at: number, freq: number, ratio: number, depth: number, dur: number, vol: number, type: OscillatorType = 'sine', slide = 0): void {
    const ctx = this.ctx!;
    const car = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const env = ctx.createGain();
    car.type = type;
    car.frequency.setValueAtTime(freq, at);
    if (slide) car.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), at + dur);
    mod.frequency.setValueAtTime(freq * ratio, at);
    modGain.gain.setValueAtTime(depth, at);
    modGain.gain.exponentialRampToValueAtTime(Math.max(1, depth * 0.1), at + dur);
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(vol, at + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    mod.connect(modGain).connect(car.frequency);
    car.connect(env).connect(dest);
    car.start(at);
    mod.start(at);
    car.stop(at + dur + 0.02);
    mod.stop(at + dur + 0.02);
  }

  private burst(dest: AudioNode, at: number, dur: number, vol: number, freq: number, q: number, type: BiquadFilterType = 'bandpass', sweep = 0): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, at);
    if (sweep) filter.frequency.exponentialRampToValueAtTime(Math.max(30, freq * sweep), at + dur);
    filter.Q.value = q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(vol, at);
    env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(filter).connect(env).connect(dest);
    src.start(at, Math.random() * 0.5);
    src.stop(at + dur + 0.02);
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain || this.song < 0 || ctx.state !== 'running') return;
    const song = SONGS[this.song % SONGS.length];
    const stepDur = 60 / song.bpm / 4;
    if (this.stepAt < ctx.currentTime) this.stepAt = ctx.currentTime + 0.05;
    while (this.stepAt < ctx.currentTime + 0.15) {
      const i = this.stepN % 16;
      const bar = Math.floor(this.stepN / 16) % 4;
      const shift = bar === 2 ? 5 : bar === 3 ? 3 : 0;
      const at = this.stepAt;
      const bass = song.bass[i];
      if (bass >= 0) this.fm(this.musicGain, at, hz(song.root + bass + shift - 12), 1, 260, stepDur * 1.6, 0.5, 'sine');
      const lead = song.lead[i];
      if (lead >= 0 && bar !== 0) this.fm(this.musicGain, at, hz(song.root + lead + shift), 2, 420, stepDur * 1.9, 0.2, 'square');
      if (i % 8 === 0) this.fm(this.musicGain, at, 130, 0.5, 40, 0.16, 0.9, 'sine', 0.3);
      if (i % 8 === 4) this.burst(this.musicGain, at, 0.12, 0.5, 1900, 0.8);
      if (i % 2 === 0) this.burst(this.musicGain, at, 0.03, 0.14, 7000, 1, 'highpass');
      this.stepAt += stepDur;
      this.stepN++;
    }
  }

  play(name: Sfx): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const m = this.master;
    switch (name) {
      case 'swing': this.burst(m, t, 0.09, 0.25, 2400, 1.2, 'bandpass', 0.35); break;
      case 'hit': this.burst(m, t, 0.07, 0.6, 900, 0.9, 'lowpass', 0.4); this.fm(m, t, 150, 1.4, 180, 0.08, 0.5, 'square', 0.5); break;
      case 'heavy': this.burst(m, t, 0.16, 0.8, 500, 0.7, 'lowpass', 0.3); this.fm(m, t, 90, 0.5, 220, 0.2, 0.8, 'sine', 0.4); break;
      case 'hurt': this.fm(m, t, 300, 1.5, 300, 0.14, 0.45, 'sawtooth', 0.5); break;
      case 'jump': this.fm(m, t, 260, 1, 30, 0.12, 0.25, 'square', 2); break;
      case 'pickup': this.fm(m, t, 880, 2, 200, 0.08, 0.3, 'square'); this.fm(m, t + 0.07, 1320, 2, 200, 0.12, 0.3, 'square'); break;
      case 'shard': [0, 0.09, 0.18, 0.27].forEach((d, i) => this.fm(m, t + d, hz(64 + i * 6), 3.5, 700, 0.3, 0.3, 'sine')); break;
      case 'ritual': this.fm(m, t, 220, 1.01, 20, 0.7, 0.35, 'sine', 2); this.fm(m, t, 330, 1.01, 20, 0.7, 0.25, 'sine', 2); break;
      case 'join': this.fm(m, t, 660, 1.5, 300, 0.25, 0.35, 'triangle', 1.5); break;
      case 'quake': this.burst(m, t, 0.9, 1, 160, 0.5, 'lowpass', 0.4); this.fm(m, t, 55, 0.5, 90, 0.9, 0.9, 'sine', 0.5); break;
      case 'flame': this.burst(m, t, 1, 0.7, 700, 0.4, 'bandpass', 3); break;
      case 'storm': this.burst(m, t, 0.3, 1, 3000, 0.3, 'highpass', 0.2); this.fm(m, t, 70, 3.1, 900, 0.5, 0.8, 'sawtooth', 0.5); break;
      case 'well': this.fm(m, t, 60, 1.5, 200, 1.6, 0.7, 'sine', 4); break;
      case 'fall': this.fm(m, t, 900, 1, 40, 0.6, 0.35, 'triangle', 0.2); break;
      case 'death': this.fm(m, t, 220, 1.2, 300, 0.4, 0.5, 'sawtooth', 0.25); break;
      case 'crab': this.fm(m, t, 1200, 1, 60, 0.05, 0.25, 'square'); this.fm(m, t + 0.06, 1500, 1, 60, 0.05, 0.25, 'square'); this.fm(m, t + 0.12, 1200, 1, 60, 0.05, 0.25, 'square'); break;
      case 'clear': [0, 4, 7, 12].forEach((n, i) => this.fm(m, t + i * 0.12, hz(69 + n), 2, 300, 0.3, 0.35, 'square')); break;
      case 'wipe': [0, -2, -5, -9].forEach((n, i) => this.fm(m, t + i * 0.25, hz(57 + n), 1.5, 400, 0.5, 0.45, 'sawtooth')); break;
      case 'boon': [0, 7, 12, 16, 19].forEach((n, i) => this.fm(m, t + i * 0.08, hz(64 + n), 3, 500, 0.5, 0.25, 'sine')); break;
      case 'freeze': this.fm(m, t, 1800, 2.76, 900, 0.35, 0.3, 'sine', 0.6); this.burst(m, t, 0.25, 0.3, 6000, 2, 'highpass'); break;
      case 'clang': this.fm(m, t, 520, 3.53, 1400, 0.3, 0.5, 'square'); this.fm(m, t, 1130, 1.41, 600, 0.2, 0.3, 'sine'); break;
      case 'bell':
        this.fm(m, t, 523, 1.41, 410, 1.65, 0.42, 'sine');
        this.fm(m, t + 0.14, 784, 2.71, 220, 1.2, 0.25, 'sine');
        break;
      case 'rescue':
        this.burst(m, t, 0.18, 0.58, 1400, 0.8);
        [0, 4, 7, 12].forEach((n, i) => this.fm(m, t + 0.07 * i, hz(72 + n), 1.5, 80, 0.22, 0.22, 'triangle'));
        break;
      case 'cannon':
        this.burst(m, t, 0.32, 0.82, 900, 0.7, 'lowpass', 0.15);
        this.fm(m, t, 115, 1.8, 200, 0.5, 0.9, 'sine', 0.28);
        this.fm(m, t + 0.04, 680, 1, 25, 0.24, 0.17, 'triangle', 0.21);
        break;
      case 'explode': this.burst(m, t, 0.5, 1, 400, 0.5, 'lowpass', 0.2); this.fm(m, t, 70, 0.5, 200, 0.45, 0.9, 'sine', 0.3); break;
      case 'fuse': this.burst(m, t, 0.5, 0.25, 5000, 3, 'bandpass', 1.5); break;
      case 'break': this.burst(m, t, 0.14, 0.7, 1400, 0.6, 'bandpass', 0.4); this.fm(m, t, 200, 1.7, 300, 0.08, 0.4, 'square', 0.5); break;
      case 'arrow': this.burst(m, t, 0.12, 0.3, 3500, 2, 'bandpass', 0.5); this.fm(m, t, 420, 1, 20, 0.06, 0.2, 'triangle', 0.6); break;
      case 'warn': this.fm(m, t, 740, 1, 10, 0.09, 0.2, 'square'); this.fm(m, t + 0.14, 740, 1, 10, 0.09, 0.2, 'square'); break;
      case 'rune': [0, 5, 12].forEach((n, i) => this.fm(m, t + i * 0.07, hz(76 + n), 2, 300, 0.25, 0.3, 'triangle')); break;
      case 'equip': this.fm(m, t, 300, 3.1, 800, 0.18, 0.4, 'square', 1.6); this.burst(m, t, 0.1, 0.3, 4000, 1.5); break;
      case 'taunt': this.fm(m, t, 82, 2.5, 600, 1.2, 0.7, 'sawtooth', 0.7); break;
    }
  }
}
export type { Sfx };
