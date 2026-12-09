/**
 * DriveReady AU — Pro Web Audio API Automotive Sound & ADAS Chime Engine
 *
 * Features:
 * - Warm dual-oscillator 4-cylinder engine with automatic 3-speed RPM shift curve
 * - Subtle speed-scaled cabin road/tyre wind ambience
 * - Realistic mechanical turn-signal relay click-clack
 * - Modern ADAS harmonic cabin chimes for mirror/head checks, speed & hazard warnings
 * - Dual-tone filtered Australian car horn & ABS-modulated tyre brake scrub
 */

export class DrivingSoundEngine {
  private ctx: AudioContext | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineHarmOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private roadNoiseSrc: AudioBufferSourceNode | null = null;
  private roadFilter: BiquadFilterNode | null = null;
  private roadGain: GainNode | null = null;
  private muted = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopEngine();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state !== "running" && this.ctx.state !== "closed") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  /**
   * Starts a realistic 4-cylinder automatic engine purr + soft tyre/road noise bed.
   */
  startEngine(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.engineSubOsc) return;
    try {
      const now = ctx.currentTime;

      // Primary fundamental + 2nd harmonic warmth
      const subOsc = ctx.createOscillator();
      subOsc.type = "triangle";
      subOsc.frequency.setValueAtTime(56, now);

      const harmOsc = ctx.createOscillator();
      harmOsc.type = "sawtooth";
      harmOsc.frequency.setValueAtTime(112, now);

      const harmGain = ctx.createGain();
      harmGain.gain.setValueAtTime(0.32, now);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(210, now);
      filter.Q.setValueAtTime(1.4, now);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.linearRampToValueAtTime(0.055, now + 0.25);

      subOsc.connect(filter);
      harmOsc.connect(harmGain);
      harmGain.connect(filter);
      filter.connect(masterGain);
      masterGain.connect(ctx.destination);

      subOsc.start(now);
      harmOsc.start(now);

      // Soft looping road/tyre ambience noise
      const noiseLen = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < noiseLen; i++) {
        const white = Math.random() * 2 - 1;
        // Soft brown/pink roll-off for realistic cabin tyre hum
        lastOut = (lastOut + 0.04 * white) / 1.04;
        ch[i] = lastOut * 2.5;
      }

      const roadSrc = ctx.createBufferSource();
      roadSrc.buffer = noiseBuf;
      roadSrc.loop = true;

      const roadFilter = ctx.createBiquadFilter();
      roadFilter.type = "bandpass";
      roadFilter.frequency.setValueAtTime(260, now);
      roadFilter.Q.setValueAtTime(0.9, now);

      const roadGain = ctx.createGain();
      roadGain.gain.setValueAtTime(0.0001, now);

      roadSrc.connect(roadFilter);
      roadFilter.connect(roadGain);
      roadGain.connect(ctx.destination);
      roadSrc.start(now);

      this.engineSubOsc = subOsc;
      this.engineHarmOsc = harmOsc;
      this.engineFilter = filter;
      this.engineGain = masterGain;
      this.roadNoiseSrc = roadSrc;
      this.roadFilter = roadFilter;
      this.roadGain = roadGain;
    } catch {
      // Ignore audio errors
    }
  }

  updateEngine(speedKmh: number): void {
    if (
      this.muted ||
      !this.ctx ||
      !this.engineSubOsc ||
      !this.engineHarmOsc ||
      !this.engineGain ||
      !this.engineFilter
    ) {
      return;
    }
    try {
      const clamped = Math.max(0, Math.min(90, speedKmh));
      // Simulate smooth 3-gear automatic RPM progression
      let rpmNorm: number;
      if (clamped < 22) {
        rpmNorm = clamped / 22;
      } else if (clamped < 44) {
        rpmNorm = 0.28 + ((clamped - 22) / 22) * 0.65;
      } else {
        rpmNorm = 0.34 + ((clamped - 44) / 46) * 0.66;
      }

      const baseFreq = 52 + rpmNorm * 68;
      const filterFreq = 185 + rpmNorm * 340;
      const engGain = 0.045 + rpmNorm * 0.035;

      const now = this.ctx.currentTime;
      this.engineSubOsc.frequency.setTargetAtTime(baseFreq, now, 0.09);
      this.engineHarmOsc.frequency.setTargetAtTime(baseFreq * 2.0, now, 0.09);
      this.engineFilter.frequency.setTargetAtTime(filterFreq, now, 0.09);
      this.engineGain.gain.setTargetAtTime(engGain, now, 0.09);

      if (this.roadGain && this.roadFilter) {
        const roadVol = Math.max(0.0001, (clamped / 80) * 0.022);
        this.roadGain.gain.setTargetAtTime(roadVol, now, 0.12);
        this.roadFilter.frequency.setTargetAtTime(
          220 + clamped * 4.5,
          now,
          0.12
        );
      }
    } catch {
      // ignore
    }
  }

  stopEngine(): void {
    try {
      this.engineSubOsc?.stop();
      this.engineHarmOsc?.stop();
      this.roadNoiseSrc?.stop();
      this.engineSubOsc?.disconnect();
      this.engineHarmOsc?.disconnect();
      this.engineFilter?.disconnect();
      this.engineGain?.disconnect();
      this.roadNoiseSrc?.disconnect();
      this.roadFilter?.disconnect();
      this.roadGain?.disconnect();
    } catch {
      // ignore
    } finally {
      this.engineSubOsc = null;
      this.engineHarmOsc = null;
      this.engineFilter = null;
      this.engineGain = null;
      this.roadNoiseSrc = null;
      this.roadFilter = null;
      this.roadGain = null;
    }
  }

  private playWarmChime(
    freq: number,
    durationMs: number,
    volume = 0.04,
    delaySec = 0,
    overtoneRatio = 2.0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + delaySec;
      const end = start + durationMs / 1000;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = "sine";
      osc1.frequency.setValueAtTime(freq, start);

      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(freq * overtoneRatio, start);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.22, start);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2800, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);

      osc1.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(start);
      osc2.start(start);
      osc1.stop(end + 0.02);
      osc2.stop(end + 0.02);
    } catch {
      // ignore
    }
  }

  /** Realistic mechanical turn-signal relay click-clack */
  playIndicatorTick(onPhase: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * 0.018);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.exp(-i / (len * 0.22));
        data[i] = (Math.random() * 2 - 1) * env;
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(onPhase ? 1450 : 980, now);
      bp.Q.setValueAtTime(3.2, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(onPhase ? 0.08 : 0.055, now);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);

      // Subtle low relay body thump
      this.playWarmChime(onPhase ? 420 : 310, 22, 0.018, 0, 1.5);
    } catch {
      // ignore
    }
  }

  /** Modern ADAS confirmation chime for Mirror Glance */
  playMirrorCheck(): void {
    this.playWarmChime(587.3, 95, 0.035, 0);
    this.playWarmChime(880.0, 130, 0.032, 0.06);
  }

  /** Crisp shoulder-check radar chime */
  playHeadCheck(): void {
    this.playWarmChime(659.2, 85, 0.038, 0);
    this.playWarmChime(987.8, 135, 0.035, 0.055);
  }

  /** Refined modern cabin ADAS speed warning chime */
  playSpeedWarning(): void {
    this.playWarmChime(880, 100, 0.048, 0, 1.5);
    this.playWarmChime(1174.7, 130, 0.05, 0.11, 1.5);
  }

  /** Smooth ADAS caution ping (solid line / corner speed / blind spot) */
  playCautionAlert(): void {
    this.playWarmChime(698.5, 115, 0.046, 0, 1.5);
    this.playWarmChime(523.3, 145, 0.044, 0.12, 1.5);
  }

  /** Reversing SUV sonar beep for HPT */
  playReverseBeep(): void {
    this.playWarmChime(1280, 95, 0.034, 0, 1.0);
    this.playWarmChime(1280, 95, 0.034, 0.18, 1.0);
  }

  /** Authentic filtered dual-tone Australian car horn (Ab4 + C5 major third) */
  playHorn(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const dur = 0.28;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1450, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.048, now + 0.02);
      gain.gain.setValueAtTime(0.045, now + dur - 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      filter.connect(gain);
      gain.connect(ctx.destination);

      for (const freq of [415.3, 523.25]) {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now);
        osc.connect(filter);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      }
    } catch {
      // ignore
    }
  }

  /** Realistic filtered tyre brake scrub */
  playBrakeScreech(durationMs = 220): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const sampleRate = ctx.sampleRate;
      const frameCount = Math.floor((sampleRate * durationMs) / 1000);
      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i++) {
        const t = i / sampleRate;
        const absPulse = 0.72 + 0.28 * Math.sin(t * 2 * Math.PI * 16);
        data[i] = (Math.random() * 2 - 1) * 0.45 * absPulse;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = "bandpass";
      bandpass.frequency.setValueAtTime(1350, ctx.currentTime);
      bandpass.Q.setValueAtTime(3.2, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.045, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        ctx.currentTime + durationMs / 1000
      );

      source.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(ctx.destination);
      source.start();
    } catch {
      // ignore
    }
  }

  /** Warm harmonic chime for clean turn / checkpoint / optimal HPT reaction */
  playSuccessChime(): void {
    this.playWarmChime(587.3, 120, 0.042, 0);
    this.playWarmChime(784.0, 140, 0.042, 0.08);
    this.playWarmChime(1174.7, 220, 0.04, 0.16);
  }

  /** Rich celebratory chord for passing a run */
  playPassFanfare(): void {
    this.playWarmChime(523.25, 160, 0.042, 0);
    this.playWarmChime(659.25, 180, 0.042, 0.09);
    this.playWarmChime(783.99, 220, 0.044, 0.18);
    this.playWarmChime(1046.5, 360, 0.048, 0.28);
  }

  /** Gentle low double-thud for false alarm */
  playFalseAlarm(): void {
    this.playWarmChime(246.9, 130, 0.038, 0, 1.5);
    this.playWarmChime(196.0, 160, 0.038, 0.12, 1.5);
  }

  /** Impact thud + clean descending fail alert */
  playCrashAlarm(): void {
    this.playBrakeScreech(180);
    this.playWarmChime(130.8, 260, 0.075, 0, 1.5);
    this.playWarmChime(440.0, 160, 0.048, 0.14, 1.5);
    this.playWarmChime(293.7, 300, 0.05, 0.3, 1.5);
  }
}
