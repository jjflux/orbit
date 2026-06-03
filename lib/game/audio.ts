/**
 * Tiny Web Audio synth. All sounds are generated at runtime — no downloaded
 * assets. Browsers require an AudioContext to be created/resumed from a user
 * gesture, so call `resume()` from the click/tap that starts the game.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private muted = false;

  // Ambient pad nodes, kept around so we can stop them.
  private ambient: {
    oscillators: OscillatorNode[];
    lfo: OscillatorNode;
    gain: GainNode;
  } | null = null;

  /** Lazily create the context (must run after a user gesture). */
  private ensure(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      this.master.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  resume() {
    const ctx = this.ensure();
    if (ctx && ctx.state === "suspended") void ctx.resume();
  }

  get isMuted() {
    return this.muted;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.02);
    }
  }

  /** Bright ascending blip for collecting an orb. */
  pickup() {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(523, t);
    osc.frequency.exponentialRampToValueAtTime(1175, t + 0.09);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.3, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  /** Descending saw + noise burst on death. */
  death() {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.55);
    oscGain.gain.setValueAtTime(0.0001, t);
    oscGain.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    osc.connect(oscGain).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.62);

    // Short filtered noise burst for impact.
    const noise = this.makeNoise(0.3);
    if (noise) {
      const filter = ctx.createBiquadFilter();
      const nGain = ctx.createGain();
      filter.type = "bandpass";
      filter.frequency.value = 900;
      nGain.gain.setValueAtTime(0.4, t);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      noise.connect(filter).connect(nGain).connect(this.master);
      noise.start(t);
      noise.stop(t + 0.3);
    }
  }

  /** Soft pulsing ambient pad while playing. */
  startAmbient() {
    const ctx = this.ensure();
    if (!ctx || !this.master || this.ambient) return;
    const t = ctx.currentTime;

    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    gain.connect(this.master);

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = "sine";
    oscB.type = "sine";
    oscA.frequency.value = 55;
    oscB.frequency.value = 82.5; // a fifth above
    oscA.connect(gain);
    oscB.connect(gain);

    // Slow LFO breathing the pad in and out.
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.18;
    lfoGain.gain.value = 0.035;
    lfo.connect(lfoGain).connect(gain.gain);

    oscA.start(t);
    oscB.start(t);
    lfo.start(t);
    this.ambient = { oscillators: [oscA, oscB], lfo, gain };
  }

  stopAmbient() {
    if (!this.ctx || !this.ambient) return;
    const t = this.ctx.currentTime;
    const { oscillators, lfo, gain } = this.ambient;
    gain.gain.setTargetAtTime(0, t, 0.1);
    oscillators.forEach((o) => o.stop(t + 0.4));
    lfo.stop(t + 0.4);
    this.ambient = null;
  }

  /** Fully release audio resources. */
  dispose() {
    this.stopAmbient();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.master = null;
    }
  }

  private makeNoise(duration: number): AudioBufferSourceNode | null {
    if (!this.ctx) return null;
    const frames = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, frames, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    return src;
  }
}
