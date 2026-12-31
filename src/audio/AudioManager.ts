/**
 * 100% Procedural Web Audio API Synthesizer & Dynamic BGM Sequencer for Neo-Street Court 3D.
 * - Cyber-Hip-Hop / Synthwave Trap BGM (105 BPM normal -> 122 BPM + extra bass intensity in CLUTCH TIME!)
 * - Full synthesized streetball & brawler SFX + filtered crowd roar swell
 * - Zero external audio files, zero loading failures, instant Mute/Unmute control.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isMuted = false;
  private volumeScale = 1.0;
  private isPaused = false;
  private bgmActive = false;
  private isClutchTime = false;
  private schedulerId: number | null = null;
  private nextNoteTime = 0;
  private currentStep = 0; // 0..31 (2-bar 16th-note Cyber-Trap loop)

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.88 * this.volumeScale;
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.44;
      this.bgmGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.95;
      this.sfxGain.connect(this.masterGain);

      this.noiseBuffer = this.createWhiteNoiseBuffer(this.ctx, 1.5);
    }

    if (this.ctx.state === 'suspended' && !this.isMuted) {
      void this.ctx.resume();
    }

    return this.isMuted ? null : this.ctx;
  }

  private createWhiteNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.88 * this.volumeScale, now, 0.025);
      if (!muted && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    }
  }

  public setVolumeScale(scale: number): void {
    this.volumeScale = Math.min(1, Math.max(0.1, scale));
    if (this.ctx && this.masterGain && !this.isMuted) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.88 * this.volumeScale, now, 0.03);
    }
  }

  public getVolumeScale(): number {
    return this.volumeScale;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  // ============================================================================
  // DYNAMIC CYBER-HIP-HOP / SYNTHWAVE TRAP BGM SEQUENCER
  // ============================================================================

  public startMatchBGM(): void {
    const ctx = this.ensureContext() ?? this.ctx;
    if (!ctx) return;

    if (this.bgmActive) return;
    this.bgmActive = true;
    this.isClutchTime = false;
    this.currentStep = 0;
    this.nextNoteTime = ctx.currentTime + 0.06;

    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
    }
    this.schedulerId = window.setInterval(() => this.scheduleBGM(), 35);
  }

  public stopMatchBGM(): void {
    this.bgmActive = false;
    this.isClutchTime = false;
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  /** Automatically shifts BGM tempo (105 -> 122 BPM) & boosts sub-bass intensity in final 30s / Overtime! */
  public setClutchMode(clutch: boolean): void {
    if (this.isClutchTime === clutch) return;
    this.isClutchTime = clutch;
    if (clutch && this.bgmActive) {
      this.playClutchPulse();
    }
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (this.ctx && this.bgmGain) {
      const now = this.ctx.currentTime;
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setTargetAtTime(paused ? 0.08 : 0.44, now, 0.04);
    }
  }

  private scheduleBGM(): void {
    if (!this.bgmActive || !this.ctx || !this.bgmGain) return;
    if (this.isMuted || this.isPaused) {
      this.nextNoteTime = this.ctx.currentTime + 0.08;
      return;
    }

    const bpm = this.isClutchTime ? 122 : 105;
    const stepDur = 60 / bpm / 4; // 16th note duration
    const lookahead = 0.11;

    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      this.triggerBGMStep(this.currentStep, this.nextNoteTime, stepDur);
      this.nextNoteTime += stepDur;
      this.currentStep = (this.currentStep + 1) % 32;
    }
  }

  private triggerBGMStep(step: number, time: number, stepDur: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const s16 = step % 16;

    // 1. 808 Cyber Trap Kick Pattern (syncopated hip-hop bounce)
    const isKick =
      s16 === 0 || s16 === 3 || s16 === 7 || s16 === 10 || (this.isClutchTime && s16 === 14);
    if (isKick) {
      this.synthKick808(time, this.isClutchTime ? 0.42 : 0.34);
    }

    // 2. Crisp Trap Snare / Clap on backbeats (step 4 & 12)
    if (s16 === 4 || s16 === 12) {
      this.synthTrapSnare(time, this.isClutchTime ? 0.24 : 0.19);
    }

    // 3. Trap Hi-Hats (every 8th note, plus rapid 16th/triplet rolls on fills & Clutch Time!)
    const isHatRoll = s16 === 6 || s16 === 14 || s16 === 15 || (this.isClutchTime && s16 % 2 === 1);
    if (s16 % 2 === 0 || isHatRoll) {
      this.synthHiHat(time, s16 === 10, isHatRoll ? 0.07 : 0.095);
    }

    // 4. Deep Synthwave Reese Sub-Bass (D minor streetball progression: D1 -> F1 -> G1 -> A1/Bb1)
    const bassTriggers: Record<number, number> = {
      0: 36.71,  // D1
      3: 36.71,  // D1
      6: 43.65,  // F1
      10: 49.0,  // G1
      14: 55.0,  // A1
      16: 36.71, // D1
      19: 36.71, // D1
      22: 58.27, // Bb1
      26: 55.0,  // A1
      30: 49.0,  // G1
    };
    const bassFreq = bassTriggers[step];
    if (bassFreq) {
      this.synthReeseBass(time, bassFreq, stepDur * 2.4, this.isClutchTime);
    }

    // 5. Cyberpunk Minor Pentatonic Synth Pluck Lead
    const leadPattern: Record<number, number> = {
      0: 293.66,  // D4
      4: 349.23,  // F4
      7: 392.0,   // G4
      10: 440.0,  // A4
      12: 349.23, // F4
      16: 293.66, // D4
      20: 466.16, // Bb4
      23: 440.0,  // A4
      26: 392.0,  // G4
      29: 587.33, // D5 (Clutch high octave accent)
    };
    const leadFreq = leadPattern[step];
    if (leadFreq && (step !== 29 || this.isClutchTime)) {
      this.synthCyberPluck(time, leadFreq, stepDur * 1.6);
    }
  }

  private synthKick808(time: number, vol: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(41, time + 0.11);

    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.24);

    osc.connect(gain);
    gain.connect(this.bgmGain!);
    osc.start(time);
    osc.stop(time + 0.25);
  }

  private synthTrapSnare(time: number, vol: number): void {
    const ctx = this.ctx!;
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2100, time);
      filter.Q.value = 0.9;

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(vol, time);
      nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.bgmGain!);
      noise.start(time);
      noise.stop(time + 0.15);
    }

    const body = ctx.createOscillator();
    const bGain = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(195, time);
    body.frequency.exponentialRampToValueAtTime(95, time + 0.07);
    bGain.gain.setValueAtTime(vol * 0.7, time);
    bGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
    body.connect(bGain);
    bGain.connect(this.bgmGain!);
    body.start(time);
    body.stop(time + 0.09);
  }

  private synthHiHat(time: number, open: boolean, vol: number): void {
    const ctx = this.ctx!;
    if (!this.noiseBuffer) return;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(7600, time);

    const dur = open ? 0.14 : 0.042;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    noise.connect(hp);
    hp.connect(gain);
    gain.connect(this.bgmGain!);
    noise.start(time);
    noise.stop(time + dur + 0.01);
  }

  private synthReeseBass(time: number, freq: number, dur: number, clutchBoost: boolean): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * (clutchBoost ? 2 : 1), time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(clutchBoost ? 460 : 260, time);
    filter.frequency.exponentialRampToValueAtTime(110, time + dur);
    filter.Q.value = clutchBoost ? 3.5 : 1.8;

    const vol = clutchBoost ? 0.21 : 0.14;
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain!);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private synthCyberPluck(time: number, freq: number, dur: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = this.isClutchTime ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, time);
    filter.frequency.exponentialRampToValueAtTime(420, time + dur);

    gain.gain.setValueAtTime(this.isClutchTime ? 0.09 : 0.065, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain!);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  // ============================================================================
  // PROCEDURAL GAMEPLAY & BROADCAST UI SFX
  // ============================================================================

  private get outNode(): AudioNode {
    return this.sfxGain ?? this.ctx!.destination;
  }

  public playUIHover(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.045);

    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.outNode);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playUIConfirm(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [440, 660, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.03);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + idx * 0.03 + 0.16);

      gain.gain.setValueAtTime(0.075, now + idx * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.03 + 0.18);

      osc.connect(gain);
      gain.connect(this.outNode);
      osc.start(now + idx * 0.03);
      osc.stop(now + idx * 0.03 + 0.2);
    });
  }

  public playThemeSwitch(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.12);

    gain.gain.setValueAtTime(0.038, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.outNode);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /** Tight rubbery asphalt basketball dribble thump */
  public playDribbleBounce(intensity = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(50, now + 0.085);

    const vol = Math.min(0.15, 0.09 * intensity);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(this.outNode);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  /** Perfect Green Release high-energy chime */
  public playPerfectGreenRelease(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [880, 1318.5, 1760].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.025);
      gain.gain.setValueAtTime(0.075, now + i * 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.025 + 0.22);
      osc.connect(gain);
      gain.connect(this.outNode);
      osc.start(now + i * 0.025);
      osc.stop(now + i * 0.025 + 0.24);
    });
  }

  /** Crisp white-noise filtered net swish + score chord + streetball crowd cheer swell! */
  public playNetSwish(points: 1 | 2): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2550, now);
      filter.frequency.exponentialRampToValueAtTime(920, now + 0.21);
      filter.Q.value = 1.45;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.outNode);
      noise.start(now);
      noise.stop(now + 0.24);
    }

    const notes = points === 2 ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 783.99];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + 0.04 + idx * 0.04);
      g.gain.setValueAtTime(0.065, now + 0.04 + idx * 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28 + idx * 0.04);
      osc.connect(g);
      g.connect(this.outNode);
      osc.start(now + 0.04 + idx * 0.04);
      osc.stop(now + 0.3 + idx * 0.04);
    });

    this.playCrowdCheer(points === 2 ? 1.0 : 0.6);
  }

  /** Filtered dual-band noise swell simulating roaring streetball crowd */
  public playCrowdCheer(intensity = 0.85): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const dur = 0.95 + intensity * 0.45;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(620, now);
    bandpass.frequency.linearRampToValueAtTime(1180, now + dur * 0.35);
    bandpass.frequency.exponentialRampToValueAtTime(540, now + dur);
    bandpass.Q.value = 0.85;

    const gain = ctx.createGain();
    const peak = Math.min(0.16, 0.11 * intensity);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(this.outNode);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  /** Metallic orange-neon steel rim clank on missed shot */
  public playRimClank(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [375, 592].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.13);

      gain.gain.setValueAtTime(i === 0 ? 0.065 : 0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(gain);
      gain.connect(this.outNode);
      osc.start(now);
      osc.stop(now + 0.15);
    });
  }

  /** Rim-shattering sub-bass boom + swish + full crowd roar for Kinetic Slam Dunk */
  public playSlamDunkBoom(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.36);

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(440, now);

    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    osc.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(this.outNode);
    osc.start(now);
    osc.stop(now + 0.4);

    this.playNetSwish(1);
    this.playCrowdCheer(1.1);
  }

  /** Kinetic Strike / Shoulder Check punchy cyber impact */
  public playKineticStrike(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(198, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.13);

    gain.gain.setValueAtTime(0.17, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.outNode);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /** Guard Break shield shatter + heavy bass drop + crowd reaction */
  public playGuardBreak(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [940, 620, 138].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 2 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(freq, now + idx * 0.02);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.38, now + 0.24);

      gain.gain.setValueAtTime(idx === 2 ? 0.19 : 0.07, now + idx * 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

      osc.connect(gain);
      gain.connect(this.outNode);
      osc.start(now + idx * 0.02);
      osc.stop(now + 0.28);
    });
    this.playCrowdCheer(0.75);
  }

  /** Fast neon Dribble Dash whoosh */
  public playDashWhoosh(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.17);

    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.outNode);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  /** Ankle Breaker electric whoosh + synth sting + crowd hype */
  public playAnkleBreaker(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.playDashWhoosh();
    const now = ctx.currentTime;
    [587.33, 880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.03);
      gain.gain.setValueAtTime(0.075, now + i * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.03 + 0.2);
      osc.connect(gain);
      gain.connect(this.outNode);
      osc.start(now + i * 0.03);
      osc.stop(now + i * 0.03 + 0.22);
    });
    this.playCrowdCheer(0.85);
  }

  /** Aerial Jump Block crisp palm swat + crowd roar */
  public playJumpBlockSwat(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(430, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.16);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.outNode);
    osc.start(now);
    osc.stop(now + 0.19);

    this.playCrowdCheer(0.9);
  }

  /** Signature Kinetic Overdrive power-up synth surge */
  public playOverdriveActivate(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [220, 329.63, 440, 659.25, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq * 0.85, now + idx * 0.035);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.15, now + idx * 0.035 + 0.28);

      gain.gain.setValueAtTime(0.07, now + idx * 0.035);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.035 + 0.32);

      osc.connect(gain);
      gain.connect(this.outNode);
      osc.start(now + idx * 0.035);
      osc.stop(now + idx * 0.035 + 0.34);
    });
    this.playCrowdCheer(0.95);
  }

  /** Tense cyber-siren alert when entering final 30s Clutch Time */
  public playClutchPulse(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [440, 554.37].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.11);
      g.gain.setValueAtTime(0.08, now + idx * 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.18);
      osc.connect(g);
      g.connect(this.outNode);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.2);
    });
  }

  /** Match end / Overtime arcade horn buzzer */
  public playBuzzer(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [146.8, 155.6].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
      osc.connect(gain);
      gain.connect(this.outNode);
      osc.start(now);
      osc.stop(now + 0.7);
    });
  }
}

export const audioManager = new AudioManager();
