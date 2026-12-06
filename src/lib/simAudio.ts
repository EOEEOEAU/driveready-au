/**
 * DriveReady AU — Web Audio API Synthesized Driving SFX & Warning Alert Engine
 * Zero external audio assets required; respects user mute toggle and browser autoplay policy.
 */

export class DrivingSoundEngine {
  private ctx: AudioContext | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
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
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  /**
   * Starts a subtle continuous engine purr whose pitch scales smoothly with vehicle km/h.
   */
  startEngine(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.engineOsc) return;
    try {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(52, ctx.currentTime);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(180, ctx.currentTime);

      gain.gain.setValueAtTime(0.014, ctx.currentTime);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();

      this.engineOsc = osc;
      this.engineFilter = filter;
      this.engineGain = gain;
    } catch {
      // Ignore audio errors
    }
  }

  updateEngine(speedKmh: number): void {
    if (this.muted || !this.ctx || !this.engineOsc || !this.engineGain || !this.engineFilter) {
      return;
    }
    try {
      const clamped = Math.max(0, Math.min(90, speedKmh));
      const targetFreq = 48 + clamped * 1.35;
      const targetFilter = 150 + clamped * 4.2;
      const targetGain = 0.012 + (clamped / 90) * 0.018;
      const now = this.ctx.currentTime;
      this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
      this.engineFilter.frequency.setTargetAtTime(targetFilter, now, 0.08);
      this.engineGain.gain.setTargetAtTime(targetGain, now, 0.08);
    } catch {
      // ignore
    }
  }

  stopEngine(): void {
    try {
      if (this.engineOsc) {
        this.engineOsc.stop();
        this.engineOsc.disconnect();
      }
      this.engineFilter?.disconnect();
      this.engineGain?.disconnect();
    } catch {
      // ignore
    } finally {
      this.engineOsc = null;
      this.engineFilter = null;
      this.engineGain = null;
    }
  }

  private playTone(
    freq: number,
    durationMs: number,
    type: OscillatorType = "sine",
    volume = 0.045,
    delaySec = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + delaySec;
      const end = start + durationMs / 1000;

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(end + 0.01);
    } catch {
      // ignore
    }
  }

  /** Crisp mechanical relay tick-tock for Left/Right indicators */
  playIndicatorTick(onPhase: boolean): void {
    this.playTone(onPhase ? 860 : 620, 26, "square", 0.022);
  }

  /** Tactile swoosh/chime for Mirror Glance (M) */
  playMirrorCheck(): void {
    this.playTone(620, 65, "sine", 0.032, 0);
    this.playTone(820, 80, "sine", 0.028, 0.055);
  }

  /** Crisp radar sweep chime for Blind-Spot Head Check (Space/H) */
  playHeadCheck(): void {
    this.playTone(760, 60, "triangle", 0.038, 0);
    this.playTone(1040, 95, "triangle", 0.035, 0.05);
  }

  /** Urgent dual-beep speeding / zone alert */
  playSpeedWarning(): void {
    this.playTone(960, 95, "square", 0.045, 0);
    this.playTone(1220, 120, "square", 0.048, 0.11);
  }

  /** Hazard / solid-line / blind-spot caution radar ping */
  playCautionAlert(): void {
    this.playTone(740, 110, "triangle", 0.048, 0);
    this.playTone(580, 130, "triangle", 0.045, 0.12);
  }

  /** Reversing SUV warning beep ("beep-beep") for HPT */
  playReverseBeep(): void {
    this.playTone(1320, 110, "sine", 0.036, 0);
    this.playTone(1320, 110, "sine", 0.036, 0.19);
  }

  /** Dual-tone Australian car horn for imminent collision / cut-in */
  playHorn(): void {
    this.playTone(392, 260, "sawtooth", 0.042, 0);
    this.playTone(494, 260, "sawtooth", 0.038, 0);
  }

  /** Filtered white-noise tyre brake screech for hard braking */
  playBrakeScreech(durationMs = 240): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const sampleRate = ctx.sampleRate;
      const frameCount = Math.floor((sampleRate * durationMs) / 1000);
      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.5;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = "bandpass";
      bandpass.frequency.setValueAtTime(1650, ctx.currentTime);
      bandpass.Q.setValueAtTime(4.5, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.055, ctx.currentTime);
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

  /** Checkpoint or optimal reaction positive chime */
  playSuccessChime(): void {
    this.playTone(659, 95, "triangle", 0.045, 0);
    this.playTone(880, 120, "triangle", 0.045, 0.085);
    this.playTone(1174, 170, "triangle", 0.042, 0.175);
  }

  /** Pass run celebratory chord */
  playPassFanfare(): void {
    this.playTone(523, 120, "triangle", 0.045, 0);
    this.playTone(659, 120, "triangle", 0.045, 0.11);
    this.playTone(784, 140, "triangle", 0.045, 0.22);
    this.playTone(1046, 260, "triangle", 0.05, 0.34);
  }

  /** False alarm low buzz */
  playFalseAlarm(): void {
    this.playTone(230, 140, "sawtooth", 0.04, 0);
    this.playTone(195, 160, "sawtooth", 0.04, 0.12);
  }

  /** Collision impact thud + Instant Fail descending alarm */
  playCrashAlarm(): void {
    this.playBrakeScreech(180);
    this.playTone(145, 220, "sawtooth", 0.075, 0);
    this.playTone(520, 140, "square", 0.055, 0.14);
    this.playTone(340, 260, "square", 0.055, 0.3);
  }
}
