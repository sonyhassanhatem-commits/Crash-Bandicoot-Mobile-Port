import type { MusicTheme } from './types';

type AudioSampleKey =
  | 'spin'
  | 'tnt'
  | 'aku'
  | 'akuVanish'
  | 'whoa'
  | 'wumpa'
  | 'extraLife'
  | 'spinHit';

interface ThemeScore {
  stepSec: number;
  leadType: OscillatorType;
  harmonyType: OscillatorType;
  bassType: OscillatorType;
  leadGain: number;
  bassGain: number;
  lead: readonly number[];
  harmony: readonly number[];
  bass: readonly number[];
}

const THEME_SCORES: Record<MusicTheme, ThemeScore> = {
  beach: {
    stepSec: 0.22,
    leadType: 'triangle',
    harmonyType: 'sine',
    bassType: 'sine',
    leadGain: 0.024,
    bassGain: 0.032,
    lead: [261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 329.63, 261.63, 0, 392.0, 523.25, 440.0, 392.0, 329.63, 293.66],
    harmony: [196.0, 0, 261.63, 0, 246.94, 0, 220.0, 0, 196.0, 0, 293.66, 0, 329.63, 0, 246.94, 0],
    bass: [130.81, 0, 196.0, 0, 146.83, 0, 196.0, 164.81],
  },
  ruins: {
    stepSec: 0.205,
    leadType: 'triangle',
    harmonyType: 'triangle',
    bassType: 'sine',
    leadGain: 0.023,
    bassGain: 0.034,
    lead: [293.66, 0, 440.0, 349.23, 392.0, 0, 329.63, 293.66, 261.63, 293.66, 349.23, 0, 440.0, 392.0, 349.23, 329.63],
    harmony: [146.83, 220.0, 0, 220.0, 174.61, 0, 164.81, 0, 130.81, 0, 174.61, 220.0, 196.0, 0, 174.61, 0],
    bass: [110.0, 0, 146.83, 146.83, 98.0, 0, 130.81, 146.83],
  },
  volcano: {
    stepSec: 0.185,
    leadType: 'sawtooth',
    harmonyType: 'triangle',
    bassType: 'triangle',
    leadGain: 0.017,
    bassGain: 0.032,
    lead: [220.0, 261.63, 329.63, 0, 392.0, 349.23, 329.63, 261.63, 220.0, 246.94, 293.66, 329.63, 440.0, 392.0, 329.63, 293.66],
    harmony: [110.0, 0, 164.81, 196.0, 146.83, 0, 164.81, 0, 110.0, 0, 146.83, 164.81, 196.0, 0, 164.81, 146.83],
    bass: [110.0, 110.0, 164.81, 0, 130.81, 130.81, 146.83, 164.81],
  },
  machinery: {
    stepSec: 0.17,
    leadType: 'square',
    harmonyType: 'triangle',
    bassType: 'sawtooth',
    leadGain: 0.013,
    bassGain: 0.018,
    lead: [329.63, 0, 493.88, 329.63, 392.0, 440.0, 493.88, 0, 293.66, 0, 440.0, 293.66, 392.0, 349.23, 329.63, 246.94],
    harmony: [164.81, 246.94, 0, 164.81, 196.0, 0, 246.94, 220.0, 146.83, 220.0, 0, 146.83, 196.0, 0, 164.81, 0],
    bass: [82.41, 82.41, 164.81, 82.41, 98.0, 98.0, 146.83, 123.47],
  },
  toxic: {
    stepSec: 0.19,
    leadType: 'triangle',
    harmonyType: 'sawtooth',
    bassType: 'sawtooth',
    leadGain: 0.021,
    bassGain: 0.021,
    lead: [246.94, 261.63, 0, 369.99, 329.63, 0, 293.66, 261.63, 246.94, 0, 329.63, 392.0, 369.99, 329.63, 293.66, 246.94],
    harmony: [123.47, 0, 185.0, 0, 164.81, 0, 146.83, 0, 123.47, 130.81, 0, 196.0, 185.0, 0, 146.83, 0],
    bass: [92.5, 0, 98.0, 92.5, 110.0, 0, 123.47, 110.0],
  },
  castle: {
    stepSec: 0.195,
    leadType: 'triangle',
    harmonyType: 'square',
    bassType: 'triangle',
    leadGain: 0.022,
    bassGain: 0.032,
    lead: [293.66, 349.23, 440.0, 587.33, 523.25, 440.0, 415.3, 440.0, 293.66, 349.23, 466.16, 440.0, 392.0, 349.23, 329.63, 277.18],
    harmony: [146.83, 220.0, 293.66, 0, 261.63, 220.0, 207.65, 0, 146.83, 233.08, 293.66, 0, 220.0, 0, 174.61, 138.59],
    bass: [73.42, 146.83, 110.0, 146.83, 87.31, 146.83, 103.83, 138.59],
  },
  arctic: {
    stepSec: 0.21,
    leadType: 'sine',
    harmonyType: 'triangle',
    bassType: 'sine',
    leadGain: 0.024,
    bassGain: 0.029,
    lead: [523.25, 0, 659.25, 783.99, 698.46, 659.25, 587.33, 523.25, 493.88, 0, 587.33, 659.25, 783.99, 659.25, 587.33, 493.88],
    harmony: [261.63, 392.0, 0, 329.63, 293.66, 0, 349.23, 0, 246.94, 392.0, 0, 329.63, 261.63, 0, 293.66, 0],
    bass: [130.81, 0, 196.0, 164.81, 146.83, 0, 196.0, 146.83],
  },
  sky: {
    stepSec: 0.195,
    leadType: 'triangle',
    harmonyType: 'sine',
    bassType: 'triangle',
    leadGain: 0.025,
    bassGain: 0.026,
    lead: [392.0, 493.88, 587.33, 0, 659.25, 587.33, 493.88, 587.33, 440.0, 523.25, 659.25, 0, 783.99, 659.25, 587.33, 493.88],
    harmony: [196.0, 0, 293.66, 392.0, 246.94, 0, 293.66, 0, 220.0, 0, 329.63, 440.0, 261.63, 0, 329.63, 0],
    bass: [196.0, 0, 146.83, 196.0, 220.0, 0, 164.81, 196.0],
  },
  crystal: {
    stepSec: 0.225,
    leadType: 'sine',
    harmonyType: 'square',
    bassType: 'triangle',
    leadGain: 0.023,
    bassGain: 0.03,
    lead: [369.99, 440.0, 554.37, 0, 659.25, 554.37, 493.88, 440.0, 329.63, 440.0, 554.37, 739.99, 659.25, 554.37, 440.0, 369.99],
    harmony: [185.0, 0, 277.18, 0, 220.0, 329.63, 0, 246.94, 164.81, 0, 277.18, 0, 185.0, 0, 220.0, 277.18],
    bass: [92.5, 185.0, 110.0, 185.0, 82.41, 164.81, 110.0, 138.59],
  },
  boss: {
    stepSec: 0.155,
    leadType: 'square',
    harmonyType: 'sawtooth',
    bassType: 'sawtooth',
    leadGain: 0.015,
    bassGain: 0.022,
    lead: [220.0, 0, 329.63, 293.66, 261.63, 246.94, 220.0, 329.63, 440.0, 0, 392.0, 349.23, 329.63, 293.66, 246.94, 196.0],
    harmony: [110.0, 164.81, 0, 164.81, 130.81, 0, 146.83, 164.81, 220.0, 0, 196.0, 174.61, 164.81, 0, 123.47, 0],
    bass: [110.0, 110.0, 164.81, 110.0, 130.81, 146.83, 164.81, 196.0],
  },
  island: {
    stepSec: 0.25,
    leadType: 'triangle',
    harmonyType: 'sine',
    bassType: 'sine',
    leadGain: 0.021,
    bassGain: 0.028,
    lead: [261.63, 0, 329.63, 392.0, 440.0, 0, 392.0, 329.63, 293.66, 0, 349.23, 392.0, 329.63, 0, 293.66, 261.63],
    harmony: [130.81, 196.0, 0, 261.63, 174.61, 0, 220.0, 0, 146.83, 196.0, 0, 246.94, 196.0, 0, 164.81, 0],
    bass: [130.81, 0, 196.0, 0, 174.61, 0, 196.0, 146.83],
  },
};

const INTRO_AUDIO_SRC = './assets/aistudio/Crash_Bandicoot_1__Introduction_4d08277f.mp4';

const AUDIO_SAMPLES: Record<AudioSampleKey, string> = {
  spin: './assets/aistudio/crash-spin_373f0273.mp3',
  tnt: './assets/aistudio/tnt-crash-bandicoot_92933536.mp3',
  aku: './assets/aistudio/aku_aku_notification_d60245e7.mp3',
  akuVanish: './assets/aistudio/aku-aku-vanish-sound-effect-hq_4d309dac.mp3',
  whoa: './assets/aistudio/crash-bandicoot-sounds-woah_Px27tQT_49fbb797.mp3',
  wumpa: './assets/aistudio/crash-bandicoot-fruit_cb783cad.mp3',
  extraLife: './assets/aistudio/S0000003.NSF_00005_a192d18c.wav',
  spinHit: './assets/aistudio/S0000003.NSF_00035_f1a64220.wav',
};

export class RetroAudioSynth {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private comboPitchStep = 0;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicActive = false;
  private musicTheme: MusicTheme = 'beach';
  private nextNoteTime = 0;
  private userInteracted = false;
  private rawBuffers = new Map<AudioSampleKey, ArrayBuffer>();
  private blobUrls = new Map<AudioSampleKey, string>();
  private sampleBuffers = new Map<AudioSampleKey, AudioBuffer>();
  private decodingSamples = new Set<AudioSampleKey>();
  private activeSources = new Set<AudioBufferSourceNode>();
  private activeHtmlAudio = new Set<HTMLAudioElement>();
  private introMediaEl: HTMLVideoElement | null = null;
  private introWanted = false;
  private introActive = false;
  private introTargetStart = 0;

  constructor() {
    this.preloadRawSamples();
    this.prepareIntroMedia();
  }

  private preloadRawSamples(): void {
    if (typeof fetch === 'undefined') return;
    (Object.keys(AUDIO_SAMPLES) as AudioSampleKey[]).forEach((key) => {
      fetch(AUDIO_SAMPLES[key])
        .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error('HTTP ' + res.status))))
        .then((ab) => {
          this.rawBuffers.set(key, ab);
          if (typeof URL !== 'undefined' && typeof Blob !== 'undefined' && !this.blobUrls.has(key)) {
            const mime = AUDIO_SAMPLES[key].endsWith('.wav') ? 'audio/wav' : 'audio/mpeg';
            this.blobUrls.set(key, URL.createObjectURL(new Blob([ab], { type: mime })));
          }
          if (this.ctx) {
            this.decodeCachedSamples(this.ctx);
          }
        })
        .catch(() => {
          // Graceful fallback if asset unavailable
        });
    });
  }

  private decodeCachedSamples(ctx: AudioContext): void {
    (Object.keys(AUDIO_SAMPLES) as AudioSampleKey[]).forEach((key) => {
      if (this.sampleBuffers.has(key) || this.decodingSamples.has(key)) return;
      const raw = this.rawBuffers.get(key);
      if (!raw) return;
      this.decodingSamples.add(key);
      ctx
        .decodeAudioData(raw.slice(0))
        .then((decoded) => {
          this.sampleBuffers.set(key, decoded);
        })
        .catch(() => {
          this.decodingSamples.delete(key);
        });
    });
  }

  private prepareIntroMedia(): HTMLVideoElement | null {
    if (typeof document === 'undefined') return null;
    if (!this.introMediaEl) {
      const el = document.createElement('video');
      el.src = INTRO_AUDIO_SRC;
      el.preload = 'auto';
      el.playsInline = true;
      el.volume = 1;
      el.muted = this.muted;
      this.introMediaEl = el;
    }
    return this.introMediaEl;
  }

  public playIntroAudio(startSec = 0): void {
    this.introWanted = true;
    this.introTargetStart = Math.max(0, startSec);
    const el = this.prepareIntroMedia();
    if (!el) return;
    el.muted = this.muted;
    el.volume = 1;
    try {
      if (Math.abs((el.currentTime || 0) - this.introTargetStart) > 0.25 || startSec === 0) {
        el.currentTime = this.introTargetStart;
      }
    } catch {
      // Ignore seek before metadata ready; handled on loadedmetadata
      el.addEventListener(
        'loadedmetadata',
        () => {
          if (this.introWanted && this.introTargetStart > 0) {
            try {
              el.currentTime = this.introTargetStart;
            } catch {
              // Ignore seek error
            }
          }
        },
        { once: true },
      );
    }
    if (!this.muted) {
      el.play()
        .then(() => {
          this.introActive = true;
        })
        .catch(() => {
          this.introActive = false;
        });
    }
  }

  public stopIntroAudio(): void {
    this.introWanted = false;
    this.introActive = false;
    if (this.introMediaEl) {
      try {
        this.introMediaEl.pause();
        this.introMediaEl.currentTime = 0;
      } catch {
        // Ignore pause error
      }
    }
  }

  public isIntroAudioPlaying(): boolean {
    if (this.muted || !this.introWanted || !this.introMediaEl) return false;
    return this.introActive && !this.introMediaEl.paused && !this.introMediaEl.ended;
  }

  public getIntroCurrentTime(): number | null {
    if (!this.isIntroAudioPlaying() || !this.introMediaEl) return null;
    const t = this.introMediaEl.currentTime;
    return Number.isFinite(t) ? t : null;
  }

  public syncCutsceneClockFallback(elapsedSec: number): void {
    this.introTargetStart = Math.max(0, elapsedSec);
  }

  public getDebugSampleState(): {
    rawLoaded: AudioSampleKey[];
    decodedLoaded: AudioSampleKey[];
    ctxState: AudioContextState | 'none';
    introPlaying: boolean;
  } {
    return {
      rawLoaded: Array.from(this.rawBuffers.keys()),
      decodedLoaded: Array.from(this.sampleBuffers.keys()),
      ctxState: this.ctx ? this.ctx.state : 'none',
      introPlaying: this.isIntroAudioPlaying(),
    };
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.introMediaEl) {
      this.introMediaEl.muted = muted;
    }
    if (muted) {
      this.stopMusicLoop();
      this.stopActiveSamples();
    } else {
      if (this.musicActive) {
        this.startMusicLoop();
      }
      if (this.introWanted && this.introMediaEl) {
        this.playIntroAudio(this.introTargetStart);
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private stopActiveSamples(): void {
    for (const src of this.activeSources) {
      try {
        src.stop();
      } catch {
        // Ignore already stopped sources
      }
    }
    this.activeSources.clear();
    for (const el of this.activeHtmlAudio) {
      try {
        el.pause();
        el.currentTime = 0;
      } catch {
        // Ignore DOM audio stop errors
      }
    }
    this.activeHtmlAudio.clear();
  }

  private playSample(key: AudioSampleKey, gainLevel = 0.9, playbackRate = 1): boolean {
    if (this.muted) return true;
    const ctx = this.ensureContext();
    const buf = this.sampleBuffers.get(key);
    // CRITICAL: Only dispatch Web Audio buffer playback when ctx is actually RUNNING;
    // otherwise fall straight through to instant Blob-URL <audio> playback so first-keypress
    // and suspended-context sounds still play audibly instead of silently queueing!
    if (ctx && ctx.state === 'running' && buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.setValueAtTime(playbackRate, ctx.currentTime);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(gainLevel, ctx.currentTime);
      src.connect(gain).connect(ctx.destination);
      this.activeSources.add(src);
      src.onended = () => {
        this.activeSources.delete(src);
      };
      src.start(ctx.currentTime);
      return true;
    }
    if (typeof Audio !== 'undefined') {
      try {
        const srcUrl = this.blobUrls.get(key) ?? AUDIO_SAMPLES[key];
        const el = new Audio(srcUrl);
        el.volume = Math.min(1, gainLevel);
        el.playbackRate = playbackRate;
        this.activeHtmlAudio.add(el);
        el.addEventListener('ended', () => this.activeHtmlAudio.delete(el), { once: true });
        el.play().catch(() => {
          this.activeHtmlAudio.delete(el);
        });
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  public setMusicTheme(theme: MusicTheme): void {
    if (this.musicTheme === theme) return;
    this.musicTheme = theme;
    this.musicStep = 0;
    if (this.musicActive && !this.muted && this.musicTimer !== null) {
      this.stopMusicLoop();
      this.startMusicLoop();
    }
  }

  public getMusicTheme(): MusicTheme {
    return this.musicTheme;
  }

  public setMusicActive(active: boolean): void {
    if (this.musicActive === active) return;
    this.musicActive = active;
    if (active && !this.muted) {
      this.startMusicLoop();
    } else {
      this.stopMusicLoop();
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 1.0);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private scheduleMusicStep(ctx: AudioContext, step: number, time: number): void {
    const score = THEME_SCORES[this.musicTheme] ?? THEME_SCORES.beach;
    const dur = Math.max(0.11, score.stepSec * 0.68);

    const mFreq = score.lead[step % score.lead.length];
    if (mFreq > 0) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = score.leadType;
      osc.frequency.setValueAtTime(mFreq, time);
      g.gain.setValueAtTime(score.leadGain, time);
      g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
      osc.connect(g).connect(ctx.destination);
      osc.start(time);
      osc.stop(time + dur + 0.015);
    }

    const hFreq = score.harmony[step % score.harmony.length];
    if (hFreq > 0) {
      const hOsc = ctx.createOscillator();
      const hGain = ctx.createGain();
      hOsc.type = score.harmonyType;
      hOsc.frequency.setValueAtTime(hFreq, time);
      hGain.gain.setValueAtTime(0.012, time);
      hGain.gain.exponentialRampToValueAtTime(0.0008, time + dur * 0.9);
      hOsc.connect(hGain).connect(ctx.destination);
      hOsc.start(time);
      hOsc.stop(time + dur);
    }

    const bFreq = score.bass[step % score.bass.length];
    if (bFreq > 0) {
      const bOsc = ctx.createOscillator();
      const bGain = ctx.createGain();
      bOsc.type = score.bassType;
      bOsc.frequency.setValueAtTime(bFreq * 1.15, time);
      bOsc.frequency.exponentialRampToValueAtTime(bFreq * 0.78, time + Math.min(0.09, dur * 0.7));
      bGain.gain.setValueAtTime(score.bassGain, time);
      bGain.gain.exponentialRampToValueAtTime(0.001, time + dur);
      bOsc.connect(bGain).connect(ctx.destination);
      bOsc.start(time);
      bOsc.stop(time + dur + 0.01);
    }
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null || typeof window === 'undefined') return;
    if (!this.ctx || !this.userInteracted || this.ctx.state !== 'running') return;
    const score = THEME_SCORES[this.musicTheme] ?? THEME_SCORES.beach;
    const STEP_SEC = score.stepSec;
    const SCHEDULE_AHEAD_SEC = 0.2;
    this.nextNoteTime = Math.max(this.nextNoteTime, this.ctx.currentTime + 0.04);

    const runScheduler = () => {
      if (this.muted || !this.musicActive || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (this.nextNoteTime < now - 0.1) {
        this.nextNoteTime = now + 0.04;
      }
      while (this.nextNoteTime < now + SCHEDULE_AHEAD_SEC) {
        this.scheduleMusicStep(this.ctx, this.musicStep, this.nextNoteTime);
        this.nextNoteTime += STEP_SEC;
        this.musicStep = (this.musicStep + 1) % 16;
      }
    };

    runScheduler();
    this.musicTimer = window.setInterval(runScheduler, 50);
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || !this.userInteracted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicActive && this.musicTimer === null && !this.muted && this.ctx?.state === 'running') {
      this.startMusicLoop();
    }
    if (this.ctx) {
      this.decodeCachedSamples(this.ctx);
    }
    return this.ctx;
  }

  public unlock(): void {
    this.userInteracted = true;
    const ctx = this.ensureContext();
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx
          .resume()
          .then(() => {
            if (this.musicActive && this.musicTimer === null && !this.muted) {
              this.startMusicLoop();
            }
          })
          .catch(() => {});
      } else if (this.musicActive && this.musicTimer === null && !this.muted) {
        this.startMusicLoop();
      }
      this.decodeCachedSamples(ctx);
    }
    if (this.introWanted && !this.isIntroAudioPlaying() && !this.muted) {
      this.playIntroAudio(this.introTargetStart);
    }
  }

  public playJump(high = false, flip = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Classic Crash hollow springy "Bwoop-wip!"
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const base = high ? 280 : flip ? 215 : 175;
    osc.frequency.setValueAtTime(base * 0.85, now);
    osc.frequency.exponentialRampToValueAtTime(base * (flip ? 2.85 : 2.35), now + 0.12);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);

    // Subtle hollow pop overtone
    const pop = ctx.createOscillator();
    const popG = ctx.createGain();
    pop.type = 'sine';
    pop.frequency.setValueAtTime(base * 1.4, now);
    pop.frequency.exponentialRampToValueAtTime(base * 3.1, now + 0.08);
    popG.gain.setValueAtTime(0.09, now);
    popG.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    pop.connect(popG).connect(ctx.destination);
    pop.start(now);
    pop.stop(now + 0.1);

    if (flip) {
      // Soft somersault air whoosh
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(520, now);
      bp.frequency.exponentialRampToValueAtTime(1450, now + 0.14);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.08, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      src.connect(bp).connect(ng).connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.17);
    }
  }

  public playStep(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Snappy bandicoot sneaker patter
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.036);
    gain.gain.setValueAtTime(0.048, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playSpin(): void {
    if (this.playSample('spin', 0.92)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Iconic Crash 1 swirling "Wuh-wuh-wuh-whoosh!" tornado spin
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(2.6, now);
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.linearRampToValueAtTime(1550, now + 0.08);
    bp.frequency.linearRampToValueAtTime(620, now + 0.16);
    bp.frequency.linearRampToValueAtTime(1320, now + 0.24);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.22, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
    src.connect(bp).connect(nGain).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.31);

    // Pitched rotor whirr
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(185, now);
    osc.frequency.linearRampToValueAtTime(295, now + 0.14);
    osc.frequency.linearRampToValueAtTime(160, now + 0.29);

    lfo.frequency.setValueAtTime(28, now);
    lfoGain.gain.setValueAtTime(65, now);
    lfo.connect(lfoGain).connect(osc.frequency);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(980, now);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
    osc.connect(lp).connect(gain).connect(ctx.destination);
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.31);
    osc.stop(now + 0.31);
  }

  public playCrateSmash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Hollow wooden crate body punch
    const thud = ctx.createOscillator();
    const tGain = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(215, now);
    thud.frequency.exponentialRampToValueAtTime(58, now + 0.085);
    tGain.gain.setValueAtTime(0.24, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    thud.connect(tGain).connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.1);

    // 2. Crisp plank shatter crack
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1150, now);
    bp.Q.setValueAtTime(1.4, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.28, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    noise.connect(bp).connect(nGain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.14);

    // 3. Delayed double wooden splinter rattle
    const click = ctx.createOscillator();
    const cGain = ctx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime(520, now + 0.032);
    click.frequency.exponentialRampToValueAtTime(140, now + 0.09);
    cGain.gain.setValueAtTime(0.08, now + 0.032);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    click.connect(cGain).connect(ctx.destination);
    click.start(now + 0.032);
    click.stop(now + 0.1);
  }

  public playBounceCrate(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Rubbery-wood spring "Bwoooing!"
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.15);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playMetalClang(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [860, 1340, 2110].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + idx * 0.012);
      gain.gain.setValueAtTime(0.08, now + idx * 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.012);
      osc.stop(now + 0.19);
    });
  }

  public playFruit(): void {
    const rate = 0.96 + (this.comboPitchStep % 5) * 0.03;
    this.comboPitchStep = (this.comboPitchStep + 1) % 7;
    if (this.playSample('wumpa', 0.9, rate)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Classic Crash 1 hollow watery "Bloop-slurp!" rising along combo notes
    const scale = [440.0, 493.88, 554.37, 622.25, 698.46, 783.99, 880.0];
    const freq = scale[this.comboPitchStep % scale.length];
    this.comboPitchStep = (this.comboPitchStep + 1) % scale.length;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.56, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + 0.055);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.15, now + 0.095);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.105);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);

    const over = ctx.createOscillator();
    const oGain = ctx.createGain();
    over.type = 'triangle';
    over.frequency.setValueAtTime(freq * 1.1, now + 0.015);
    over.frequency.exponentialRampToValueAtTime(freq * 2.1, now + 0.075);
    oGain.gain.setValueAtTime(0.07, now + 0.015);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    over.connect(oGain).connect(ctx.destination);
    over.start(now + 0.015);
    over.stop(now + 0.09);
  }

  public playExtraLife(): void {
    if (this.playSample('extraLife', 0.96)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Joyous Crash 1 1-UP xylophone arpeggio!
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.052;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.17, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playMaskPickup(): void {
    if (this.playSample('aku', 0.95)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Iconic Aku Aku "OOGA-BOOGA!" tribal chant + heavy jungle drum hits!
    const chant = [
      { f0: 195, f1: 270, t: 0.0, d: 0.09 },
      { f0: 295, f1: 225, t: 0.08, d: 0.09 },
      { f0: 245, f1: 390, t: 0.17, d: 0.10 },
      { f0: 420, f1: 540, t: 0.26, d: 0.16 },
    ];
    for (const c of chant) {
      // Deep tribal drum body
      const drum = ctx.createOscillator();
      const dGain = ctx.createGain();
      drum.type = 'sine';
      drum.frequency.setValueAtTime(c.f0 * 0.62, now + c.t);
      drum.frequency.exponentialRampToValueAtTime(92, now + c.t + c.d);
      dGain.gain.setValueAtTime(0.22, now + c.t);
      dGain.gain.exponentialRampToValueAtTime(0.001, now + c.t + c.d + 0.04);
      drum.connect(dGain).connect(ctx.destination);
      drum.start(now + c.t);
      drum.stop(now + c.t + c.d + 0.05);

      // Resonant woody formant voice
      const voice = ctx.createOscillator();
      const bp = ctx.createBiquadFilter();
      const vGain = ctx.createGain();
      voice.type = 'sawtooth';
      voice.frequency.setValueAtTime(c.f0, now + c.t);
      voice.frequency.exponentialRampToValueAtTime(c.f1, now + c.t + c.d);
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(4.2, now + c.t);
      bp.frequency.setValueAtTime(c.f1 * 1.4, now + c.t);
      vGain.gain.setValueAtTime(0.16, now + c.t);
      vGain.gain.exponentialRampToValueAtTime(0.001, now + c.t + c.d + 0.03);
      voice.connect(bp).connect(vGain).connect(ctx.destination);
      voice.start(now + c.t);
      voice.stop(now + c.t + c.d + 0.04);
    }
  }

  public playMaskBreak(): void {
    if (this.playSample('akuVanish', 0.96)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Descending woody rattle when Tiki mask takes a hit for Crash
    [460, 320, 200, 130].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + idx * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.58, t + 0.08);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  public playCheckpoint(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playCrateSmash();
    [587.33, 739.99, 880.0, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + 0.04 + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.20);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.21);
    });
  }

  public playTntActivate(): void {
    if (!this.playSample('tnt', 0.92)) {
      this.playTntTick();
    }
  }

  public playTntTick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.03);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playExplosion(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, now);
    filter.frequency.exponentialRampToValueAtTime(64, now + 0.42);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.45);

    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.34);
    sGain.gain.setValueAtTime(0.28, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    sub.connect(sGain).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.37);
  }

  public playAcidSplash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1450, now);
    hp.frequency.exponentialRampToValueAtTime(620, now + 0.18);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    src.connect(hp).connect(g).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.21);
  }

  public playHurt(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.28);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.31);
  }

  public playSpinHit(playbackRate = 1): void {
    if (this.playSample('spinHit', 0.96, playbackRate)) return;
    this.playBossHit();
  }

  public playBossHit(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(84, now + 0.24);
    gain.gain.setValueAtTime(0.21, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playBrioDrink(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Glug-glug-glug bubbly gulp!
    [0, 0.18, 0.36, 0.56].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + offset;
      osc.frequency.setValueAtTime(240 + idx * 40, t);
      osc.frequency.exponentialRampToValueAtTime(520 + idx * 60, t + 0.11);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playBossMutate(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.48);
    osc.frequency.exponentialRampToValueAtTime(78, now + 0.82);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.86);
  }

  public playGlassShatter(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Sharp highpass glass burst
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2400, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.28, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    src.connect(hp).connect(ng).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.44);

    // Sparkling cascading crystal shard chimes
    [2200, 2950, 3400, 2600, 3900, 1950].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playKongThrow(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.16);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playLaserShot(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1020, now);
    osc.frequency.exponentialRampToValueAtTime(195, now + 0.18);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playTommyGunShot(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Crisp mechanical crack + low punch
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1750, now);
    bp.Q.setValueAtTime(1.1, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.19, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    src.connect(bp).connect(nGain).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.07);

    const punch = ctx.createOscillator();
    const pGain = ctx.createGain();
    punch.type = 'triangle';
    punch.frequency.setValueAtTime(210, now);
    punch.frequency.exponentialRampToValueAtTime(58, now + 0.055);
    pGain.gain.setValueAtTime(0.14, now);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    punch.connect(pGain).connect(ctx.destination);
    punch.start(now);
    punch.stop(now + 0.065);
  }

  public playGemCollect(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [880, 1174.66, 1567.98, 2093.0, 2637.02].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.30);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  public playVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Crash 1 N. Sanity Island Victory Marimba Fanfare!
    const notes = [392.0, 523.25, 659.25, 783.99, 659.25, 1046.5, 1174.66, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.082;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.30);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  public playMenuClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Wooden Crash menu marimba knock
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.055);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  public playSwitch(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playCrusherSlam(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.2);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playDeathPit(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Authentic Crash 1 pit-fall slide whistle + sneaker POP!
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.52);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.55);

    const shoePop = ctx.createOscillator();
    const popGain = ctx.createGain();
    const tPop = now + 0.56;
    shoePop.type = 'triangle';
    shoePop.frequency.setValueAtTime(160, tPop);
    shoePop.frequency.exponentialRampToValueAtTime(840, tPop + 0.15);
    popGain.gain.setValueAtTime(0.24, tPop);
    popGain.gain.exponentialRampToValueAtTime(0.001, tPop + 0.24);
    shoePop.connect(popGain).connect(ctx.destination);
    shoePop.start(tPop);
    shoePop.stop(tPop + 0.25);
  }

  public playDeathAngel(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.095;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.35);
    });
  }

  public playDeathWhoa(): void {
    if (this.playSample('whoa', 0.95)) return;
    this.playDeathExplosion();
  }

  public playDeathExplosion(): void {
    this.playExplosion();
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + 0.14;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(135, now + 0.34);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.37);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playDeathElectrocute(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. 1.85s 60Hz/120Hz AC static buzzing hum modulated at 20Hz skeleton flash cadence
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, now);
    harmonic.type = 'square';
    harmonic.frequency.setValueAtTime(240, now);

    lfo.type = 'square';
    lfo.frequency.setValueAtTime(20, now);
    lfoGain.gain.setValueAtTime(95, now);
    lfo.connect(lfoGain).connect(osc.frequency);
    lfo.connect(lfoGain).connect(harmonic.frequency);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1180, now);
    bp.Q.setValueAtTime(1.5, now);

    gain.gain.setValueAtTime(0.20, now);
    gain.gain.setValueAtTime(0.18, now + 1.45);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.88);
    osc.connect(bp);
    harmonic.connect(bp);
    bp.connect(gain).connect(ctx.destination);
    lfo.start(now);
    osc.start(now);
    harmonic.start(now);
    lfo.stop(now + 1.9);
    osc.stop(now + 1.9);
    harmonic.stop(now + 1.9);

    // 2. Continuous static electric crackle bed across full 1.85s shockwave
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    src.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2600, now);
    hp.Q.setValueAtTime(0.9, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.22, now);
    ng.gain.setValueAtTime(0.18, now + 1.45);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 1.86);
    src.connect(hp).connect(ng).connect(ctx.destination);
    src.start(now);
    src.stop(now + 1.88);

    // 3. Initial shockwave sub-thump
    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.36);
    sGain.gain.setValueAtTime(0.26, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    sub.connect(sGain).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.4);
  }

  // Short crisp static buzz & spark snap fired directly in sync with skeleton flash frames!
  public playElectricStaticFramePulse(showSkeleton: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const buzz = ctx.createOscillator();
    const bGain = ctx.createGain();
    buzz.type = 'sawtooth';
    buzz.frequency.setValueAtTime(showSkeleton ? 185 : 115, now);
    buzz.frequency.linearRampToValueAtTime(showSkeleton ? 245 : 92, now + 0.045);
    bGain.gain.setValueAtTime(showSkeleton ? 0.13 : 0.09, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.052);
    buzz.connect(bGain).connect(ctx.destination);
    buzz.start(now);
    buzz.stop(now + 0.055);

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(showSkeleton ? 3100 : 1900, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(showSkeleton ? 0.14 : 0.08, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
    src.connect(hp).connect(ng).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.05);
  }

  public playDeathAcid(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Sizzling corrosive fizz
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1950, now);
    bp.frequency.exponentialRampToValueAtTime(720, now + 0.9);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.20, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
    src.connect(bp).connect(ng).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.95);

    // 2. Cartoon acid bubble blops
    [0.05, 0.22, 0.42, 0.64, 0.85].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + offset;
      const base = 310 + (i % 3) * 95;
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.9, t + 0.08);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.10);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  public playDeathBurn(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Roaring flame whoosh + ember crackle
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(620, now);
    bp.frequency.linearRampToValueAtTime(1450, now + 0.45);
    bp.frequency.exponentialRampToValueAtTime(340, now + 0.95);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.98);
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start(now);
    src.stop(now + 1.0);
  }

  public playDeathSquash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Heavy pancake SPLAT thud
    const sub = ctx.createOscillator();
    const sG = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(185, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.24);
    sG.gain.setValueAtTime(0.30, now);
    sG.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    sub.connect(sG).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.28);

    // Comic rubber wobble boing
    const boing = ctx.createOscillator();
    const bG = ctx.createGain();
    boing.type = 'sine';
    boing.frequency.setValueAtTime(190, now + 0.12);
    boing.frequency.exponentialRampToValueAtTime(410, now + 0.28);
    boing.frequency.exponentialRampToValueAtTime(135, now + 0.46);
    bG.gain.setValueAtTime(0.14, now + 0.12);
    bG.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    boing.connect(bG).connect(ctx.destination);
    boing.start(now + 0.12);
    boing.stop(now + 0.5);
  }

  public playDeathSplat(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Camera lens wet slap + rubber squeak
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1600, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.22);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.32, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    src.connect(lp).connect(ng).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.27);

    // Squeaky glass slide downward
    const sq = ctx.createOscillator();
    const sqG = ctx.createGain();
    sq.type = 'sine';
    sq.frequency.setValueAtTime(1180, now + 0.45);
    sq.frequency.linearRampToValueAtTime(1420, now + 0.58);
    sq.frequency.exponentialRampToValueAtTime(640, now + 0.92);
    sqG.gain.setValueAtTime(0.11, now + 0.45);
    sqG.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    sq.connect(sqG).connect(ctx.destination);
    sq.start(now + 0.45);
    sq.stop(now + 0.98);
  }

  public playDeathCollapse(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const slide = ctx.createOscillator();
    const g = ctx.createGain();
    slide.type = 'triangle';
    slide.frequency.setValueAtTime(420, now);
    slide.frequency.exponentialRampToValueAtTime(95, now + 0.34);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    slide.connect(g).connect(ctx.destination);
    slide.start(now);
    slide.stop(now + 0.38);
  }

  public playDeathSliced(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Sharp metallic blade SHING!
    const shing = ctx.createOscillator();
    const shG = ctx.createGain();
    shing.type = 'sawtooth';
    shing.frequency.setValueAtTime(1650, now);
    shing.frequency.exponentialRampToValueAtTime(3400, now + 0.08);
    shing.frequency.exponentialRampToValueAtTime(980, now + 0.24);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, now);
    bp.Q.setValueAtTime(3.2, now);
    shG.gain.setValueAtTime(0.22, now);
    shG.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    shing.connect(bp).connect(shG).connect(ctx.destination);
    shing.start(now);
    shing.stop(now + 0.28);

    // Comic double-thud as torso drops onto stone
    const thud = ctx.createOscillator();
    const tG = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(170, now + 0.32);
    thud.frequency.exponentialRampToValueAtTime(48, now + 0.48);
    tG.gain.setValueAtTime(0.24, now + 0.32);
    tG.gain.exponentialRampToValueAtTime(0.001, now + 0.50);
    thud.connect(tG).connect(ctx.destination);
    thud.start(now + 0.32);
    thud.stop(now + 0.52);
  }

  public playDeathDrowning(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Big water splash filtered noise
    const bufLen = Math.floor(ctx.sampleRate * 0.34);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.12));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100, now);
    bp.frequency.exponentialRampToValueAtTime(360, now + 0.32);
    bp.Q.setValueAtTime(1.1, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.32, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    noise.connect(bp).connect(ng).connect(ctx.destination);
    noise.start(now);

    // Comical underwater blub-blub-blub bubbles!
    const blubStarts = [0.45, 0.72, 1.02, 1.38, 1.72, 2.25, 2.55];
    for (let i = 0; i < blubStarts.length; i++) {
      const t0 = now + blubStarts[i];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const baseF = 190 + (i % 3) * 55;
      osc.frequency.setValueAtTime(baseF, t0);
      osc.frequency.exponentialRampToValueAtTime(baseF * 1.9, t0 + 0.11);
      g.gain.setValueAtTime(0.14, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.13);
    }
  }

  public playBossRocketPop(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(1600, now + 0.85);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.92);
  }

  public playWaterfallSplash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(750, now);
    bp.frequency.exponentialRampToValueAtTime(280, now + 0.85);
    bp.Q.setValueAtTime(0.8, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.92);
  }

  public playBonusToken(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const t = now + i * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playBonusWarp(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392, 523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.06, t + 0.2);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playFlytrapBounce(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.22);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playDeathEaten(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Sharp jaw CHOMP!
    const chompOsc = ctx.createOscillator();
    const chompGain = ctx.createGain();
    chompOsc.type = 'sawtooth';
    chompOsc.frequency.setValueAtTime(240, now);
    chompOsc.frequency.exponentialRampToValueAtTime(75, now + 0.18);
    chompGain.gain.setValueAtTime(0.28, now);
    chompGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    chompOsc.connect(chompGain).connect(ctx.destination);
    chompOsc.start(now);
    chompOsc.stop(now + 0.22);

    // 2. Rhythmic muffled chew gulps
    [0.52, 0.92, 1.32, 1.72].forEach((off, idx) => {
      const t = now + off;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145 + idx * 8, t);
      osc.frequency.exponentialRampToValueAtTime(88, t + 0.14);
      g.gain.setValueAtTime(0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });

    // 3. Comical deep bass BURP! (2.25s) + shoe spit pop
    const burpT = now + 2.25;
    const burpOsc = ctx.createOscillator();
    const burpMod = ctx.createOscillator();
    const burpModGain = ctx.createGain();
    const burpFilter = ctx.createBiquadFilter();
    const burpGain = ctx.createGain();

    burpOsc.type = 'sawtooth';
    burpOsc.frequency.setValueAtTime(102, burpT);
    burpOsc.frequency.exponentialRampToValueAtTime(58, burpT + 0.48);

    burpMod.type = 'sine';
    burpMod.frequency.setValueAtTime(28, burpT);
    burpModGain.gain.setValueAtTime(22, burpT);
    burpMod.connect(burpModGain).connect(burpOsc.frequency);

    burpFilter.type = 'bandpass';
    burpFilter.frequency.setValueAtTime(340, burpT);
    burpFilter.frequency.exponentialRampToValueAtTime(175, burpT + 0.48);
    burpFilter.Q.setValueAtTime(2.6, burpT);

    burpGain.gain.setValueAtTime(0.01, burpT);
    burpGain.gain.linearRampToValueAtTime(0.32, burpT + 0.05);
    burpGain.gain.exponentialRampToValueAtTime(0.001, burpT + 0.52);

    burpOsc.connect(burpFilter).connect(burpGain).connect(ctx.destination);
    burpMod.start(burpT);
    burpOsc.start(burpT);
    burpMod.stop(burpT + 0.54);
    burpOsc.stop(burpT + 0.54);

    // 4. Popping sneakers bounce out
    const popT = now + 2.38;
    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    popOsc.type = 'triangle';
    popOsc.frequency.setValueAtTime(280, popT);
    popOsc.frequency.exponentialRampToValueAtTime(640, popT + 0.14);
    popGain.gain.setValueAtTime(0.18, popT);
    popGain.gain.exponentialRampToValueAtTime(0.001, popT + 0.16);
    popOsc.connect(popGain).connect(ctx.destination);
    popOsc.start(popT);
    popOsc.stop(popT + 0.17);
  }

  public playCutsceneCue(kind: 'castle' | 'evolvo' | 'vortex' | 'reject' | 'uhoh' | 'tawna'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (kind === 'castle') {
      [110, 130.81, 164.81, 196].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.14;
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.09, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.connect(g).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.58);
      });
    } else if (kind === 'evolvo') {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.linearRampToValueAtTime(520, now + 0.65);
      lfo.frequency.setValueAtTime(16, now);
      lfoG.gain.setValueAtTime(55, now);
      lfo.connect(lfoG).connect(osc.frequency);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      osc.connect(g).connect(ctx.destination);
      lfo.start(now);
      osc.start(now);
      lfo.stop(now + 0.74);
      osc.stop(now + 0.74);
    } else if (kind === 'vortex') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.85);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.92);
    } else if (kind === 'reject') {
      [0, 0.19].forEach((off) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(145, now + off);
        g.gain.setValueAtTime(0.16, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.15);
        osc.connect(g).connect(ctx.destination);
        osc.start(now + off);
        osc.stop(now + off + 0.16);
      });
    } else if (kind === 'uhoh') {
      [440, 330].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.12;
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.76, t + 0.14);
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(g).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.17);
      });
    } else {
      [220, 207.65, 196, 130.81].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        const t = now + i * 0.16;
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.10, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        osc.connect(g).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.48);
      });
    }
  }

  public playStopwatchStart(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((freq, i) => {
      const t = now + i * 0.052;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playTimeCrateFreeze(bonusSec: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const baseFreq = bonusSec >= 3 ? 1046.5 : bonusSec === 2 ? 880 : 783.99;
    [baseFreq, baseFreq * 1.25].forEach((freq, i) => {
      const t = now + i * 0.04;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.04, t + 0.2);
      g.gain.setValueAtTime(0.17, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public dispose(): void {
    this.stopMusicLoop();
    this.stopActiveSamples();
    this.stopIntroAudio();
    this.introMediaEl = null;
    for (const url of this.blobUrls.values()) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore URL revoke error
      }
    }
    this.blobUrls.clear();
    this.rawBuffers.clear();
    this.sampleBuffers.clear();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
