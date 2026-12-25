import type {
  ChordDiagram,
  FxSettings,
  StringNumber,
  TabNote,
  TuningId,
} from '../types/music';
import {
  chordDiagramToTabNotes,
  midiToFrequency,
  stringFretToFrequency,
  stringFretToMidi,
} from '../utils/musicTheory';

export const DEFAULT_FX_SETTINGS: FxSettings = {
  reverbMix: 0.36,
  tremoloDepth: 0.16,
  tremoloRate: 3.6,
  delayMix: 0.18,
  piezoBlend: 0.45,
  leadVolume: 0.92,
  rhythmVolume: 0.78,
  metronomeVolume: 0.45,
  leadMuted: false,
  rhythmMuted: false,
  metronomeEnabled: false,
  countInEnabled: false,
};

interface ActiveVoice {
  stop: (atTime: number) => void;
  endTime: number;
}

interface ElectricStringProfile {
  /** Subtle nickel-steel inharmonicity coefficient B */
  inharmonicity: number;
  /** Base partial weights before magnetic pickup comb filtering [f1..f6] */
  partialWeights: [number, number, number, number, number, number];
  /** Singing electric sustain multiplier */
  sustainFactor: number;
  /** String brightness factor (plain treble vs nickel-wound bass) */
  brightnessFactor: number;
  /** Crisp metallic pick attack resonance frequency (Hz) */
  pickAttackFreq: number;
  /** Bass string fullness (0..1) */
  woundFullness: number;
}

/**
 * Physical nickel-wound electric guitar string profiles (.010" high e to .046" low E)
 * modeled for vintage Telecaster / Silvertone clean single-coil response.
 */
const STRING_PROFILES: Record<StringNumber, ElectricStringProfile> = {
  1: {
    inharmonicity: 0.000032,
    partialWeights: [1.0, 0.64, 0.42, 0.25, 0.15, 0.08],
    sustainFactor: 1.02,
    brightnessFactor: 1.22,
    pickAttackFreq: 3750,
    woundFullness: 0.08,
  },
  2: {
    inharmonicity: 0.00004,
    partialWeights: [1.0, 0.68, 0.45, 0.27, 0.16, 0.09],
    sustainFactor: 1.12,
    brightnessFactor: 1.14,
    pickAttackFreq: 3350,
    woundFullness: 0.16,
  },
  3: {
    inharmonicity: 0.000052,
    partialWeights: [1.0, 0.72, 0.48, 0.29, 0.17, 0.1],
    sustainFactor: 1.24,
    brightnessFactor: 1.06,
    pickAttackFreq: 2950,
    woundFullness: 0.32,
  },
  4: {
    inharmonicity: 0.000075,
    partialWeights: [0.96, 0.78, 0.52, 0.31, 0.18, 0.1],
    sustainFactor: 1.36,
    brightnessFactor: 0.98,
    pickAttackFreq: 2550,
    woundFullness: 0.58,
  },
  5: {
    inharmonicity: 0.000105,
    partialWeights: [0.92, 0.82, 0.56, 0.34, 0.19, 0.11],
    sustainFactor: 1.5,
    brightnessFactor: 0.9,
    pickAttackFreq: 2200,
    woundFullness: 0.8,
  },
  6: {
    inharmonicity: 0.000135,
    partialWeights: [0.88, 0.86, 0.6, 0.36, 0.21, 0.12],
    sustainFactor: 1.65,
    brightnessFactor: 0.84,
    pickAttackFreq: 1850,
    woundFullness: 1.0,
  },
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function getAudioContextConstructor(): typeof AudioContext {
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const Ctor = win.AudioContext ?? win.webkitAudioContext;
  if (!Ctor) {
    throw new Error('Web Audio API is not supported in this browser.');
  }
  return Ctor;
}

/**
 * Generates an ultra-clean vintage 12AX7 tube soft-clipping transfer curve
 * with subtle 2nd-harmonic warmth at clean headroom and zero harsh fuzz.
 */
function createCleanTubeCurve(samples = 2048): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    // Gentle asymmetric triode warmth: linear near 0, silky compression on peaks
    const drive = 1.45;
    const asym = x + 0.075 * x * x;
    curve[i] = Math.tanh(asym * drive) / Math.tanh(drive);
  }
  return curve;
}

export class GuitarAudioEngine {
  private ctx: AudioContext | null = null;
  private fx: FxSettings = { ...DEFAULT_FX_SETTINGS };
  private noiseBuffer: AudioBuffer | null = null;
  private activeVoices = new Set<ActiveVoice>();
  private readonly maxVoices = 32;

  // Dual guitar stereo buses
  private leadInput: GainNode | null = null;
  private leadGain: GainNode | null = null;
  private rhythmInput: GainNode | null = null;
  private rhythmGain: GainNode | null = null;
  private auditionInput: GainNode | null = null;

  // Single-coil Neck <-> Bridge pickup tone controls (driven by fx.piezoBlend as pickupBright)
  private neckPickupGain: GainNode | null = null;
  private bridgePickupGain: GainNode | null = null;
  private bridgeTwangPeak: BiquadFilterNode | null = null;
  private ampTrebleChime: BiquadFilterNode | null = null;

  // Hermanos Gutiérrez Desert FX Chain (Amp Tremolo, Slapback, Spring Tank)
  private tremoloGain: GainNode | null = null;
  private tremoloLfo: OscillatorNode | null = null;
  private tremoloLfoDepth: GainNode | null = null;

  private delayWetGain: GainNode | null = null;
  private reverbWetGain: GainNode | null = null;
  private dryGain: GainNode | null = null;

  private metronomeGain: GainNode | null = null;
  private masterCompressor: DynamicsCompressorNode | null = null;

  public getContext(): AudioContext {
    return this.ensureGraph();
  }

  public getCurrentTime(): number {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  /**
   * Returns total estimated audio output latency in seconds (clamped 0..0.12s)
   * so visual playhead and 3D hand plucks stay locked to the heard audio output.
   */
  public getOutputLatencySec(): number {
    if (!this.ctx) return 0;
    const ctxWithLatency = this.ctx as AudioContext & {
      outputLatency?: number;
      baseLatency?: number;
    };
    const outLat =
      typeof ctxWithLatency.outputLatency === 'number' &&
      Number.isFinite(ctxWithLatency.outputLatency) &&
      ctxWithLatency.outputLatency > 0
        ? ctxWithLatency.outputLatency
        : 0;
    const baseLat =
      typeof ctxWithLatency.baseLatency === 'number' &&
      Number.isFinite(ctxWithLatency.baseLatency) &&
      ctxWithLatency.baseLatency > 0
        ? ctxWithLatency.baseLatency
        : 0;

    return clamp(outLat + baseLat, 0, 0.12);
  }

  public async unlock(): Promise<void> {
    const ctx = this.ensureGraph();
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Browser may still require a user gesture; fail gracefully
      }
    }
  }

  public applyFx(fx: FxSettings): void {
    this.fx = { ...fx };
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const tau = 0.025;

    if (this.leadGain) {
      const target = fx.leadMuted ? 0 : clamp(fx.leadVolume, 0, 1.3);
      this.leadGain.gain.setTargetAtTime(target, now, tau);
    }

    if (this.rhythmGain) {
      const target = fx.rhythmMuted ? 0 : clamp(fx.rhythmVolume, 0, 1.3);
      this.rhythmGain.gain.setTargetAtTime(target, now, tau);
    }

    if (this.metronomeGain) {
      this.metronomeGain.gain.setTargetAtTime(
        clamp(fx.metronomeVolume, 0, 1.2),
        now,
        tau
      );
    }

    // Pickup selector blend: piezoBlend acts smoothly as pickupBright
    // 0 = Warm Neck Single-Coil, 1 = Bright Twangy Bridge Pickup
    const pickupBright = clamp(fx.piezoBlend, 0, 1);
    if (
      this.neckPickupGain &&
      this.bridgePickupGain &&
      this.bridgeTwangPeak &&
      this.ampTrebleChime
    ) {
      // Equal-power-inspired smooth crossfade keeping rich clean body across the sweep
      const neckLevel = Math.cos(pickupBright * Math.PI * 0.42);
      const bridgeLevel = 0.25 + Math.sin(pickupBright * Math.PI * 0.5) * 0.85;
      this.neckPickupGain.gain.setTargetAtTime(neckLevel, now, tau);
      this.bridgePickupGain.gain.setTargetAtTime(bridgeLevel, now, tau);
      this.bridgeTwangPeak.gain.setTargetAtTime(1.8 + pickupBright * 3.8, now, tau);
      this.ampTrebleChime.gain.setTargetAtTime(1.2 + pickupBright * 2.4, now, tau);
    }

    // Vintage Optical Tremolo (Fender Twin / Princeton optocoupler pulse)
    const depth = clamp(fx.tremoloDepth, 0, 1);
    const rate = clamp(fx.tremoloRate, 0.5, 10);
    if (this.tremoloGain && this.tremoloLfo && this.tremoloLfoDepth) {
      const modHalf = depth * 0.4;
      this.tremoloGain.gain.setTargetAtTime(1.0 - modHalf, now, tau);
      this.tremoloLfoDepth.gain.setTargetAtTime(modHalf, now, tau);
      this.tremoloLfo.frequency.setTargetAtTime(rate, now, 0.04);
    }

    // Warm Analog Slapback Delay
    const delayMix = clamp(fx.delayMix, 0, 0.85);
    if (this.delayWetGain) {
      this.delayWetGain.gain.setTargetAtTime(delayMix * 0.72, now, tau);
    }

    // Lush Stereo Vintage Spring Reverb
    const reverbMix = clamp(fx.reverbMix, 0, 1);
    if (this.reverbWetGain && this.dryGain) {
      this.reverbWetGain.gain.setTargetAtTime(reverbMix * 1.18, now, tau);
      this.dryGain.gain.setTargetAtTime(1.0 - reverbMix * 0.18, now, tau);
    }
  }

  public playNote(
    note: TabNote,
    track: 'lead' | 'rhythm',
    tuning: TuningId,
    whenSec: number,
    bpm: number
  ): void {
    const ctx = this.ensureGraph();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    if (track === 'lead' && this.fx.leadMuted) return;
    if (track === 'rhythm' && this.fx.rhythmMuted) return;

    const targetBus = track === 'lead' ? this.leadInput : this.rhythmInput;
    if (!targetBus) return;

    const startTime = Math.max(ctx.currentTime + 0.002, whenSec);
    const safeBpm = clamp(bpm, 20, 260);
    const beatSec = 60 / safeBpm;
    const nominalDurSec = Math.max(0.14, note.duration * beatSec);

    this.synthesizeElectricVoice(
      ctx,
      targetBus,
      note,
      track,
      tuning,
      startTime,
      nominalDurSec
    );
  }

  public playChord(chord: ChordDiagram, tuning: TuningId): void {
    const ctx = this.ensureGraph();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    if (!this.auditionInput) return;

    const notes = chordDiagramToTabNotes(chord);
    const baseTime = ctx.currentTime + 0.015;
    const strumStaggerSec = 0.024;

    notes.forEach((note, idx) => {
      const strumVelocity = clamp(0.84 - idx * 0.032, 0.6, 0.9);
      const auditionNote: TabNote = {
        ...note,
        technique: 'letRing',
        velocity: strumVelocity,
      };
      this.synthesizeElectricVoice(
        ctx,
        this.auditionInput!,
        auditionNote,
        'rhythm',
        tuning,
        baseTime + idx * strumStaggerSec,
        2.8
      );
    });
  }

  public playSingleFret(
    stringNum: StringNumber,
    fret: number,
    tuning: TuningId
  ): void {
    const ctx = this.ensureGraph();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    if (!this.auditionInput) return;

    const note: TabNote = {
      beat: 0,
      duration: 2.6,
      string: stringNum,
      fret: Math.max(0, fret),
      finger: fret === 0 ? 0 : 1,
      pick: stringNum >= 4 ? 'p' : 'i',
      technique: 'letRing',
      velocity: 0.86,
    };

    this.synthesizeElectricVoice(
      ctx,
      this.auditionInput,
      note,
      'lead',
      tuning,
      ctx.currentTime + 0.01,
      2.6
    );
  }

  public playMetronomeClick(whenSec: number, accent: boolean): void {
    const ctx = this.ensureGraph();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    if (!this.metronomeGain) return;

    const startTime = Math.max(ctx.currentTime + 0.002, whenSec);

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = accent ? 1180 : 840;
    osc.frequency.setValueAtTime(baseFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.52, startTime + 0.03);

    const peak = accent ? 0.55 : 0.34;
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peak, startTime + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.042);

    osc.connect(env);
    env.connect(this.metronomeGain);

    osc.start(startTime);
    osc.stop(startTime + 0.05);

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(accent ? 2900 : 2100, startTime);
      bp.Q.setValueAtTime(2.4, startTime);

      const nEnv = ctx.createGain();
      nEnv.gain.setValueAtTime(0.0001, startTime);
      nEnv.gain.linearRampToValueAtTime(accent ? 0.26 : 0.15, startTime + 0.0015);
      nEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.016);

      noise.connect(bp);
      bp.connect(nEnv);
      nEnv.connect(this.metronomeGain);
      noise.start(startTime);
      noise.stop(startTime + 0.02);
    }
  }

  public stopAllNotes(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const voice of this.activeVoices) {
      voice.stop(now);
    }
    this.activeVoices.clear();
  }

  /**
   * Builds the Vintage Clean Electric Guitar -> Fender Tube Preamp -> Blackface Tone Stack
   * -> 12" Jensen Speaker Cab -> Hermanos Gutiérrez Desert FX Rack (Tremolo, Slapback, Spring Reverb).
   */
  private ensureGraph(): AudioContext {
    if (this.ctx) return this.ctx;

    const AudioCtx = getAudioContextConstructor();
    const ctx = new AudioCtx();
    this.ctx = ctx;

    this.noiseBuffer = this.createNoiseBuffer(ctx, 0.6);

    // 1. Master Limiter / Compressor (transparent studio glue, zero clipping)
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -11;
    compressor.knee.value = 12;
    compressor.ratio.value = 5.0;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.16;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.92;
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);
    this.masterCompressor = compressor;

    // Dry Metronome Bus (bypasses guitar amp & FX completely)
    const metronomeGain = ctx.createGain();
    metronomeGain.gain.value = this.fx.metronomeVolume;
    metronomeGain.connect(compressor);
    this.metronomeGain = metronomeGain;

    // 2. Dual Electric Guitar Stereo Input Buses
    // Lead Guitar (Alejandro — Telecaster / Silvertone lead, slightly right +0.18, glassy bridge chime)
    const leadInput = ctx.createGain();
    const leadChime = ctx.createBiquadFilter();
    leadChime.type = 'peaking';
    leadChime.frequency.value = 2500;
    leadChime.Q.value = 1.0;
    leadChime.gain.value = 2.6;

    const leadPan = this.createPanner(ctx, 0.18);
    const leadGain = ctx.createGain();
    leadGain.gain.value = this.fx.leadMuted ? 0 : this.fx.leadVolume;

    leadInput.connect(leadChime);
    leadChime.connect(leadPan);
    leadPan.connect(leadGain);

    // Rhythm Guitar (Estevan — warm vintage neck single-coil, slightly left -0.18, lush & round)
    const rhythmInput = ctx.createGain();
    const rhythmWarm = ctx.createBiquadFilter();
    rhythmWarm.type = 'peaking';
    rhythmWarm.frequency.value = 240;
    rhythmWarm.Q.value = 0.9;
    rhythmWarm.gain.value = 1.6;

    const rhythmTame = ctx.createBiquadFilter();
    rhythmTame.type = 'highshelf';
    rhythmTame.frequency.value = 3100;
    rhythmTame.gain.value = -2.2;

    const rhythmPan = this.createPanner(ctx, -0.18);
    const rhythmGain = ctx.createGain();
    rhythmGain.gain.value = this.fx.rhythmMuted ? 0 : this.fx.rhythmVolume;

    rhythmInput.connect(rhythmWarm);
    rhythmWarm.connect(rhythmTame);
    rhythmTame.connect(rhythmPan);
    rhythmPan.connect(rhythmGain);

    // Audition bus (centered, bypasses Lead/Rhythm mute for chord & fretboard previews)
    const auditionInput = ctx.createGain();
    auditionInput.gain.value = 0.94;

    const guitarSum = ctx.createGain();
    guitarSum.gain.value = 0.88;
    leadGain.connect(guitarSum);
    rhythmGain.connect(guitarSum);
    auditionInput.connect(guitarSum);

    // 3. Magnetic Single-Coil Pickup Voicing Blend (Warm Neck <-> Twangy Bridge)
    const pickupMerge = ctx.createGain();

    // Path A: Warm Neck Single-Coil (round, glassy, hollow Tele/Strat neck tone)
    const neckBody = ctx.createBiquadFilter();
    neckBody.type = 'peaking';
    neckBody.frequency.value = 280;
    neckBody.Q.value = 1.0;
    neckBody.gain.value = 2.4;

    const neckSmooth = ctx.createBiquadFilter();
    neckSmooth.type = 'lowpass';
    neckSmooth.frequency.value = 3400;
    neckSmooth.Q.value = 0.7;

    const neckPickupGain = ctx.createGain();
    guitarSum.connect(neckBody);
    neckBody.connect(neckSmooth);
    neckSmooth.connect(neckPickupGain);
    neckPickupGain.connect(pickupMerge);

    // Path B: Bright Twangy Bridge Single-Coil (Telecaster/Silvertone resonant coil peak)
    const bridgeHP = ctx.createBiquadFilter();
    bridgeHP.type = 'highpass';
    bridgeHP.frequency.value = 135;
    bridgeHP.Q.value = 0.7;

    const bridgeTwangPeak = ctx.createBiquadFilter();
    bridgeTwangPeak.type = 'peaking';
    bridgeTwangPeak.frequency.value = 2350;
    bridgeTwangPeak.Q.value = 1.45;
    bridgeTwangPeak.gain.value = 3.6;

    const bridgeAir = ctx.createBiquadFilter();
    bridgeAir.type = 'peaking';
    bridgeAir.frequency.value = 3550;
    bridgeAir.Q.value = 1.1;
    bridgeAir.gain.value = 1.8;

    const bridgePickupGain = ctx.createGain();
    guitarSum.connect(bridgeHP);
    bridgeHP.connect(bridgeTwangPeak);
    bridgeTwangPeak.connect(bridgeAir);
    bridgeAir.connect(bridgePickupGain);
    bridgePickupGain.connect(pickupMerge);

    // 4. Vintage Fender-Style Clean Tube Amp + Tone Stack + 12" Jensen Speaker Cab
    // 4a. Tight input highpass (keeps low E clean and punchy)
    const ampInputHP = ctx.createBiquadFilter();
    ampInputHP.type = 'highpass';
    ampInputHP.frequency.value = 78;
    ampInputHP.Q.value = 0.7;

    // 4b. Gentle Clean Tube Preamp Soft-Clip Saturation (warm 2nd-harmonic glow, zero fuzz)
    const preDrive = ctx.createGain();
    preDrive.gain.value = 0.92;

    const tubeShaper = ctx.createWaveShaper();
    tubeShaper.curve = createCleanTubeCurve(2048);
    tubeShaper.oversample = '2x';

    const postTube = ctx.createGain();
    postTube.gain.value = 1.05;

    // 4c. Classic Blackface Tube Amp Tone Stack
    // Warm 120 Hz body punch
    const ampBassPunch = ctx.createBiquadFilter();
    ampBassPunch.type = 'peaking';
    ampBassPunch.frequency.value = 120;
    ampBassPunch.Q.value = 1.1;
    ampBassPunch.gain.value = 2.8;

    // Iconic Blackface clean mid scoop around 450 Hz (eliminates boxy mud!)
    const ampMidScoop = ctx.createBiquadFilter();
    ampMidScoop.type = 'peaking';
    ampMidScoop.frequency.value = 450;
    ampMidScoop.Q.value = 1.15;
    ampMidScoop.gain.value = -3.4;

    // Glassy Fender treble chime
    const ampTrebleChime = ctx.createBiquadFilter();
    ampTrebleChime.type = 'peaking';
    ampTrebleChime.frequency.value = 2600;
    ampTrebleChime.Q.value = 0.95;
    ampTrebleChime.gain.value = 2.2;

    // 4d. Vintage 12" Jensen Open-Back Speaker Cabinet Simulation
    // Sweet speaker cone upper-mid presence + smooth roll-off above ~4.2 kHz
    const cabConeResonance = ctx.createBiquadFilter();
    cabConeResonance.type = 'peaking';
    cabConeResonance.frequency.value = 1650;
    cabConeResonance.Q.value = 0.9;
    cabConeResonance.gain.value = 1.3;

    const cabRollOff1 = ctx.createBiquadFilter();
    cabRollOff1.type = 'lowpass';
    cabRollOff1.frequency.value = 4200;
    cabRollOff1.Q.value = 0.78;

    const cabRollOff2 = ctx.createBiquadFilter();
    cabRollOff2.type = 'lowpass';
    cabRollOff2.frequency.value = 5400;
    cabRollOff2.Q.value = 0.6;

    pickupMerge.connect(ampInputHP);
    ampInputHP.connect(preDrive);
    preDrive.connect(tubeShaper);
    tubeShaper.connect(postTube);
    postTube.connect(ampBassPunch);
    ampBassPunch.connect(ampMidScoop);
    ampMidScoop.connect(ampTrebleChime);
    ampTrebleChime.connect(cabConeResonance);
    cabConeResonance.connect(cabRollOff1);
    cabRollOff1.connect(cabRollOff2);

    // 5. Hermanos Gutiérrez Desert FX Rack
    // 5a. Vintage Optical Tremolo (smooth Fender amp vibrato/tremolo)
    const tremoloGain = ctx.createGain();
    const tremoloLfo = ctx.createOscillator();
    tremoloLfo.type = 'sine';
    tremoloLfo.frequency.value = this.fx.tremoloRate;
    const tremoloLfoDepth = ctx.createGain();
    tremoloLfo.connect(tremoloLfoDepth);
    tremoloLfoDepth.connect(tremoloGain.gain);
    tremoloLfo.start();

    cabRollOff2.connect(tremoloGain);

    // Dry amp path -> Master Compressor
    const dryGain = ctx.createGain();
    tremoloGain.connect(dryGain);
    dryGain.connect(compressor);

    // 5b. Warm Analog Slapback Delay (~232ms BBD/tape echo)
    const delayNode = ctx.createDelay(1.0);
    delayNode.delayTime.value = 0.232;

    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 1850;
    delayFilter.Q.value = 0.7;

    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.28;

    const delayWetGain = ctx.createGain();

    tremoloGain.connect(delayNode);
    delayNode.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayFilter.connect(delayWetGain);
    delayWetGain.connect(compressor);

    // 5c. Lush Stereo Vintage Fender-Style Spring Reverb Tank (ConvolverNode)
    const convolver = ctx.createConvolver();
    convolver.buffer = this.createSpringReverbIR(ctx, 2.8);

    const reverbHP = ctx.createBiquadFilter();
    reverbHP.type = 'highpass';
    reverbHP.frequency.value = 170;

    const reverbLP = ctx.createBiquadFilter();
    reverbLP.type = 'lowpass';
    reverbLP.frequency.value = 3950;

    const reverbWetGain = ctx.createGain();

    tremoloGain.connect(convolver);
    // Subtle slapback feeding spring tank for cinematic desert spaciousness
    const delayToReverb = ctx.createGain();
    delayToReverb.gain.value = 0.28;
    delayWetGain.connect(delayToReverb);
    delayToReverb.connect(convolver);

    convolver.connect(reverbHP);
    reverbHP.connect(reverbLP);
    reverbLP.connect(reverbWetGain);
    reverbWetGain.connect(compressor);

    // Store references
    this.leadInput = leadInput;
    this.leadGain = leadGain;
    this.rhythmInput = rhythmInput;
    this.rhythmGain = rhythmGain;
    this.auditionInput = auditionInput;
    this.neckPickupGain = neckPickupGain;
    this.bridgePickupGain = bridgePickupGain;
    this.bridgeTwangPeak = bridgeTwangPeak;
    this.ampTrebleChime = ampTrebleChime;
    this.tremoloGain = tremoloGain;
    this.tremoloLfo = tremoloLfo;
    this.tremoloLfoDepth = tremoloLfoDepth;
    this.delayWetGain = delayWetGain;
    this.reverbWetGain = reverbWetGain;
    this.dryGain = dryGain;

    this.applyFx(this.fx);

    return ctx;
  }

  private createPanner(ctx: AudioContext, panValue: number): AudioNode {
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = panValue;
      return panner;
    }
    return ctx.createGain();
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = 0.25 * last + 0.75 * white;
      data[i] = last * 0.85;
    }
    return buffer;
  }

  /**
   * Procedurally generates a lush stereo vintage Fender long-tank Spring Reverb IR
   * with classic dispersive metallic spring drip + wide desert decay.
   */
  private createSpringReverbIR(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, length, sampleRate);

    const springTapsL = [0.012, 0.027, 0.045, 0.068, 0.094, 0.126, 0.162, 0.204];
    const springTapsR = [0.016, 0.032, 0.052, 0.075, 0.103, 0.136, 0.174, 0.218];

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      const taps = ch === 0 ? springTapsL : springTapsR;

      // 1. Dispersive coiled-spring metallic drip early reflections
      for (let t = 0; t < taps.length; t++) {
        const tapCenter = Math.floor(taps[t] * sampleRate);
        const amp = Math.pow(0.78, t) * 0.44;
        const chirpLen = Math.floor(0.019 * sampleRate);
        const sign = t % 2 === 0 ? 1 : -1;
        for (let k = 0; k < chirpLen && tapCenter + k < length; k++) {
          const u = k / chirpLen;
          const phase = 2 * Math.PI * (1900 - 820 * u) * (k / sampleRate);
          const win = Math.sin(Math.PI * u) * Math.exp(-u * 3.0);
          data[tapCenter + k] += sign * amp * Math.sin(phase) * win;
        }
      }

      // 2. Smooth stereo desert tank diffusion tail
      const preDelaySamples = Math.floor(0.01 * sampleRate);
      let lp1 = 0;
      let lp2 = 0;
      let hp = 0;
      let prevIn = 0;

      for (let i = preDelaySamples; i < length; i++) {
        const t = (i - preDelaySamples) / sampleRate;
        const env = Math.exp(-t * 2.0) * (1 - Math.exp(-t * 40));
        const noise = Math.random() * 2 - 1;

        const damp = clamp(0.16 + t * 0.22, 0.16, 0.74);
        lp1 = lp1 + (1 - damp) * (noise - lp1);
        lp2 = lp2 + (1 - damp * 0.78) * (lp1 - lp2);

        hp = 0.965 * (hp + lp2 - prevIn);
        prevIn = lp2;

        const shimmer = 1 + 0.14 * Math.sin(2 * Math.PI * (ch === 0 ? 4.8 : 5.3) * t);
        data[i] += hp * env * shimmer * 0.56;
      }
    }

    return buffer;
  }

  /**
   * Clean Vintage Electric Guitar Magnetic Single-Coil String Voice Synthesizer.
   */
  private synthesizeElectricVoice(
    ctx: AudioContext,
    destination: AudioNode,
    note: TabNote,
    track: 'lead' | 'rhythm',
    tuning: TuningId,
    startTime: number,
    nominalDurSec: number
  ): void {
    this.pruneFinishedVoices(ctx.currentTime);
    if (this.activeVoices.size >= this.maxVoices) {
      let oldest: ActiveVoice | null = null;
      for (const v of this.activeVoices) {
        if (!oldest || v.endTime < oldest.endTime) {
          oldest = v;
        }
      }
      if (oldest) {
        oldest.stop(startTime);
        this.activeVoices.delete(oldest);
      }
    }

    const tech = note.technique ?? 'normal';
    const velocity = clamp(note.velocity ?? 0.8, 0.2, 1.0);
    const profile = STRING_PROFILES[note.string] ?? STRING_PROFILES[3];

    if (tech === 'muted') {
      this.synthesizeElectricMutedScratch(ctx, destination, note, tuning, startTime, velocity);
      return;
    }

    if (tech === 'harmonic') {
      this.synthesizeElectricHarmonic(
        ctx,
        destination,
        note,
        tuning,
        startTime,
        nominalDurSec,
        velocity
      );
      return;
    }

    const baseFreq = stringFretToFrequency(note.string, note.fret, tuning);
    const fretScale = clamp(1 - note.fret * 0.016, 0.64, 1.0);
    const pickupBright = clamp(this.fx.piezoBlend, 0, 1);

    // Physical magnetic pickup position ratio along string:
    // Neck pickup ~0.23 of scale length (warm/hollow), Bridge pickup ~0.105 (twangy/crisp)
    // Lead leans slightly closer to bridge for Telecaster cut; Rhythm slightly warmer toward neck
    const trackPickupBias = track === 'lead' ? 0.12 : -0.1;
    const effectiveBright = clamp(pickupBright + trackPickupBias, 0, 1);
    const pickupPosRatio = 0.235 - effectiveBright * 0.13;

    const isLegato = tech === 'hammerOn' || tech === 'pullOff';
    const isPalmMute = tech === 'palmMute';
    const isLetRing = tech === 'letRing';
    const isPickStrum = note.pick === 'down' || note.pick === 'up';

    // Singing electric sustain (longer and cleaner than acoustic!)
    let totalDurSec: number;
    if (isPalmMute) {
      totalDurSec = clamp(Math.min(nominalDurSec * 0.62, 0.3), 0.15, 0.34);
    } else if (isLetRing) {
      totalDurSec = clamp(
        Math.max(nominalDurSec * 1.85, 2.7) * profile.sustainFactor * fretScale,
        1.9,
        5.0
      );
    } else {
      totalDurSec = clamp(
        (nominalDurSec * 1.35 + 0.52) * profile.sustainFactor * fretScale,
        0.52,
        4.0
      );
    }

    const stopTime = startTime + totalDurSec + 0.08;

    // Voice envelope & dynamic single-coil lowpass filter
    const voiceOut = ctx.createGain();
    const voiceFilter = ctx.createBiquadFilter();
    voiceFilter.type = 'lowpass';

    const attackCutoff = isPalmMute
      ? 980
      : clamp(
          baseFreq * (7.2 + effectiveBright * 4.8 + velocity * 2.4) * profile.brightnessFactor,
          1700,
          7200
        );
    const sustainCutoff = isPalmMute
      ? 430
      : clamp(
          baseFreq * (2.6 + effectiveBright * 1.6) * profile.brightnessFactor,
          850,
          3100
        );

    voiceFilter.frequency.setValueAtTime(
      isLegato ? attackCutoff * 0.72 : attackCutoff,
      startTime
    );
    voiceFilter.frequency.exponentialRampToValueAtTime(
      sustainCutoff,
      startTime + Math.min(totalDurSec * 0.62, 0.85)
    );
    // Subtle magnetic single-coil resonant Q peak for glassy clarity
    voiceFilter.Q.value = isPalmMute ? 1.15 : 1.05 + effectiveBright * 0.65;

    const trackScale = track === 'lead' ? 0.23 : 0.2;
    const peakGain = velocity * trackScale * (isLegato ? 0.82 : 1.0);
    const attackSec = isLegato ? 0.012 : 0.0028;

    voiceOut.gain.setValueAtTime(0.0001, startTime);
    voiceOut.gain.linearRampToValueAtTime(peakGain, startTime + attackSec);
    // Electric guitar singing bloom: minimal initial drop, long smooth sustain tail
    const bloomTime = Math.min(startTime + 0.12, startTime + totalDurSec * 0.28);
    voiceOut.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, peakGain * (isPalmMute ? 0.26 : 0.76)),
      bloomTime
    );
    voiceOut.gain.exponentialRampToValueAtTime(0.0001, startTime + totalDurSec);

    voiceFilter.connect(voiceOut);
    voiceOut.connect(destination);

    // Expressive pitch modulation in cents (applied coherently across all partials)
    let targetDetuneCents: number | null = null;
    let glideStart = startTime + 0.035;
    let glideEnd = startTime + 0.22;

    if (tech === 'slideUp' || tech === 'slideDown') {
      const fallbackTarget =
        tech === 'slideUp' ? note.fret + 2 : Math.max(0, note.fret - 2);
      const slideTargetFret = note.slideTo !== undefined ? note.slideTo : fallbackTarget;
      const semitones = slideTargetFret - note.fret;
      targetDetuneCents = semitones * 100;
      const glideDur = clamp(nominalDurSec * 0.35, 0.08, 0.38);
      glideStart = startTime + 0.035;
      glideEnd = Math.min(stopTime - 0.04, glideStart + glideDur);
    } else if (tech === 'bend') {
      const semitones =
        note.slideTo !== undefined && note.slideTo !== note.fret
          ? note.slideTo - note.fret
          : 2;
      targetDetuneCents = semitones * 100;
      const bendDur = clamp(nominalDurSec * 0.26, 0.07, 0.25);
      glideStart = startTime + 0.03;
      glideEnd = Math.min(stopTime - 0.04, glideStart + bendDur);
    }

    // Optional delayed weeping electric vibrato LFO (~5.5 Hz, ±17 cents)
    let vibratoOsc: OscillatorNode | null = null;
    let vibratoGain: GainNode | null = null;
    if (tech === 'vibrato') {
      vibratoOsc = ctx.createOscillator();
      vibratoOsc.type = 'sine';
      vibratoOsc.frequency.setValueAtTime(5.5, startTime);

      vibratoGain = ctx.createGain();
      vibratoGain.gain.setValueAtTime(0.0001, startTime);
      vibratoGain.gain.setValueAtTime(0.0001, startTime + 0.095);
      vibratoGain.gain.linearRampToValueAtTime(
        17,
        Math.min(stopTime - 0.05, startTime + 0.27)
      );

      vibratoOsc.connect(vibratoGain);
      vibratoOsc.start(startTime);
      vibratoOsc.stop(stopTime);
    }

    // 6-Partial Magnetic Single-Coil Plucked String Bank with Real Pickup Comb Weighting
    const oscs: OscillatorNode[] = [];
    const partialDecayMultipliers = [1.0, 0.84, 0.64, 0.45, 0.3, 0.2];
    const partialsCount = isPalmMute ? 4 : 6;

    for (let k = 0; k < partialsCount; k++) {
      const harmonicNum = k + 1;
      const inharmonicFreq =
        baseFreq *
        harmonicNum *
        Math.sqrt(1 + profile.inharmonicity * harmonicNum * harmonicNum);

      if (inharmonicFreq >= ctx.sampleRate * 0.42) break;

      // Magnetic pickup comb coloration: |sin(k * pi * pickupPosRatio)|
      // Floor at 0.28 so no harmonic completely vanishes into unnatural hollowness
      const comb = 0.28 + 0.72 * Math.abs(Math.sin(harmonicNum * Math.PI * pickupPosRatio));

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(inharmonicFreq, startTime);

      // Micro harmonic shimmer typical of vibrating nickel strings in a magnetic field
      const baseCents = k === 0 ? 0 : (k % 2 === 0 ? 0.45 : -0.45) * k;
      osc.detune.setValueAtTime(baseCents, startTime);

      if (targetDetuneCents !== null) {
        osc.detune.setValueAtTime(baseCents, glideStart);
        osc.detune.linearRampToValueAtTime(baseCents + targetDetuneCents, glideEnd);
      }

      if (vibratoGain) {
        vibratoGain.connect(osc.detune);
      }

      const pGain = ctx.createGain();
      const brightTilt = k >= 2 ? 0.78 + effectiveBright * 0.45 : 1.0;
      const weight =
        profile.partialWeights[k] *
        comb *
        brightTilt *
        (isPalmMute && k >= 2 ? 0.42 : 1.0);
      const partialDecay = Math.max(0.08, totalDurSec * partialDecayMultipliers[k]);

      pGain.gain.setValueAtTime(Math.max(0.0001, weight), startTime);
      pGain.gain.exponentialRampToValueAtTime(0.0001, startTime + partialDecay);

      osc.connect(pGain);
      pGain.connect(voiceFilter);

      osc.start(startTime);
      osc.stop(stopTime);
      oscs.push(osc);
    }

    // Crisp Metallic Nickel-String Pick Attack Transient (NO woody acoustic boom!)
    let pickNoise: AudioBufferSourceNode | null = null;
    if (this.noiseBuffer && !isLegato) {
      pickNoise = ctx.createBufferSource();
      pickNoise.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      const pickCenter =
        profile.pickAttackFreq *
        (isPickStrum ? 1.12 : 0.88) *
        (0.82 + effectiveBright * 0.36) *
        (isPalmMute ? 0.52 : 1.0);
      bp.frequency.setValueAtTime(clamp(pickCenter, 900, 4800), startTime);
      bp.Q.value = isPickStrum ? 2.1 : 1.65;

      const pEnv = ctx.createGain();
      const pickAmp =
        velocity *
        (isPickStrum ? 0.2 : 0.12) *
        (0.75 + effectiveBright * 0.45) *
        (isPalmMute ? 0.7 : 1.0);
      const pickDur = isPickStrum ? 0.013 : 0.017;

      pEnv.gain.setValueAtTime(0.0001, startTime);
      pEnv.gain.linearRampToValueAtTime(pickAmp, startTime + 0.0014);
      pEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + pickDur);

      pickNoise.connect(bp);
      bp.connect(pEnv);
      pEnv.connect(voiceOut);

      pickNoise.start(startTime, Math.random() * 0.35, pickDur + 0.008);
    }

    // Subtle single-coil magnetic attack "cluck / glass chirp" (signature Tele/Strat articulation)
    let chirpOsc: OscillatorNode | null = null;
    if (!isLegato && !isPalmMute) {
      chirpOsc = ctx.createOscillator();
      chirpOsc.type = 'sine';
      const chirpFreq = clamp(baseFreq * 3.5, 850, 3200);
      chirpOsc.frequency.setValueAtTime(chirpFreq, startTime);
      chirpOsc.frequency.exponentialRampToValueAtTime(chirpFreq * 0.72, startTime + 0.018);

      const chirpEnv = ctx.createGain();
      const chirpAmp = velocity * (0.045 + effectiveBright * 0.04);
      chirpEnv.gain.setValueAtTime(0.0001, startTime);
      chirpEnv.gain.linearRampToValueAtTime(chirpAmp, startTime + 0.0018);
      chirpEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.02);

      chirpOsc.connect(chirpEnv);
      chirpEnv.connect(voiceOut);
      chirpOsc.start(startTime);
      chirpOsc.stop(startTime + 0.024);
    }

    const voice: ActiveVoice = {
      endTime: stopTime,
      stop: (atTime: number) => {
        try {
          voiceOut.gain.cancelScheduledValues(atTime);
          voiceOut.gain.setTargetAtTime(0.0001, atTime, 0.015);
          const hardStop = atTime + 0.07;
          oscs.forEach((o) => {
            try {
              o.stop(hardStop);
            } catch {
              // already stopped
            }
          });
          if (vibratoOsc) {
            try {
              vibratoOsc.stop(hardStop);
            } catch {
              // already stopped
            }
          }
          if (pickNoise) {
            try {
              pickNoise.stop(hardStop);
            } catch {
              // already stopped
            }
          }
          if (chirpOsc) {
            try {
              chirpOsc.stop(hardStop);
            } catch {
              // already stopped
            }
          }
        } catch {
          // ignore cleanup race
        }
      },
    };

    this.activeVoices.add(voice);
    const primaryOsc = oscs[0];
    if (primaryOsc) {
      primaryOsc.onended = () => {
        this.activeVoices.delete(voice);
      };
    }
  }

  /**
   * Crisp muted electric guitar string scratch / rhythmic "chika" chop ('muted').
   */
  private synthesizeElectricMutedScratch(
    ctx: AudioContext,
    destination: AudioNode,
    note: TabNote,
    tuning: TuningId,
    startTime: number,
    velocity: number
  ): void {
    const out = ctx.createGain();
    out.gain.setValueAtTime(velocity * 0.28, startTime);
    out.connect(destination);

    const stopTime = startTime + 0.075;
    const sources: AudioScheduledSourceNode[] = [];

    if (this.noiseBuffer) {
      // Metallic muted string scrape over magnetic pickup
      const scrape = ctx.createBufferSource();
      scrape.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, startTime);
      bp.Q.value = 1.9;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(0.68, startTime + 0.0018);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.036);

      scrape.connect(bp);
      bp.connect(env);
      env.connect(out);
      scrape.start(startTime, Math.random() * 0.3, 0.048);
      sources.push(scrape);
    }

    // Tight damped magnetic coil thump
    const ghostFreq = stringFretToFrequency(note.string, Math.max(0, note.fret), tuning);
    const coilOsc = ctx.createOscillator();
    coilOsc.type = 'triangle';
    coilOsc.frequency.setValueAtTime(clamp(ghostFreq * 1.15, 110, 440), startTime);
    coilOsc.frequency.exponentialRampToValueAtTime(88, startTime + 0.038);

    const coilEnv = ctx.createGain();
    coilEnv.gain.setValueAtTime(0.0001, startTime);
    coilEnv.gain.linearRampToValueAtTime(0.35, startTime + 0.0015);
    coilEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.042);

    coilOsc.connect(coilEnv);
    coilEnv.connect(out);
    coilOsc.start(startTime);
    coilOsc.stop(stopTime);
    sources.push(coilOsc);

    const voice: ActiveVoice = {
      endTime: stopTime,
      stop: (atTime: number) => {
        out.gain.cancelScheduledValues(atTime);
        out.gain.setTargetAtTime(0.0001, atTime, 0.008);
        sources.forEach((s) => {
          try {
            s.stop(atTime + 0.025);
          } catch {
            // already stopped
          }
        });
      },
    };
    this.activeVoices.add(voice);
    coilOsc.onended = () => {
      this.activeVoices.delete(voice);
    };
  }

  /**
   * Shimmering clean electric Natural Harmonic ('harmonic').
   * Fret 12 -> +12 semitones, Fret 7/19 -> +19 semitones, Fret 5/24 -> +24 semitones.
   */
  private synthesizeElectricHarmonic(
    ctx: AudioContext,
    destination: AudioNode,
    note: TabNote,
    tuning: TuningId,
    startTime: number,
    nominalDurSec: number,
    velocity: number
  ): void {
    const openMidi = stringFretToMidi(note.string, 0, tuning);
    let harmonicOffset = 12;
    if (note.fret === 7 || note.fret === 19) {
      harmonicOffset = 19;
    } else if (note.fret === 5 || note.fret === 24) {
      harmonicOffset = 24;
    } else if (note.fret === 12) {
      harmonicOffset = 12;
    }

    const harmonicFreq = midiToFrequency(openMidi + harmonicOffset);
    const totalDur = clamp(Math.max(nominalDurSec * 1.65, 2.5), 1.7, 4.2);
    const stopTime = startTime + totalDur + 0.08;

    const voiceOut = ctx.createGain();
    const peak = velocity * 0.23;
    voiceOut.gain.setValueAtTime(0.0001, startTime);
    voiceOut.gain.linearRampToValueAtTime(peak, startTime + 0.006);
    voiceOut.gain.exponentialRampToValueAtTime(0.0001, startTime + totalDur);
    voiceOut.connect(destination);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(harmonicFreq, startTime);
    osc1.connect(voiceOut);
    osc1.start(startTime);
    osc1.stop(stopTime);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(harmonicFreq * 2, startTime);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.22, startTime);
    g2.gain.exponentialRampToValueAtTime(0.0001, startTime + totalDur * 0.4);
    osc2.connect(g2);
    g2.connect(voiceOut);
    osc2.start(startTime);
    osc2.stop(stopTime);

    if (this.noiseBuffer) {
      const chime = ctx.createBufferSource();
      chime.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(clamp(harmonicFreq * 2.0, 1800, 4600), startTime);
      bp.Q.value = 4.5;

      const cEnv = ctx.createGain();
      cEnv.gain.setValueAtTime(0.0001, startTime);
      cEnv.gain.linearRampToValueAtTime(0.15, startTime + 0.002);
      cEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.025);

      chime.connect(bp);
      bp.connect(cEnv);
      cEnv.connect(voiceOut);
      chime.start(startTime, Math.random() * 0.2, 0.032);
    }

    const voice: ActiveVoice = {
      endTime: stopTime,
      stop: (atTime: number) => {
        voiceOut.gain.cancelScheduledValues(atTime);
        voiceOut.gain.setTargetAtTime(0.0001, atTime, 0.015);
        try {
          osc1.stop(atTime + 0.06);
          osc2.stop(atTime + 0.06);
        } catch {
          // ignore
        }
      },
    };
    this.activeVoices.add(voice);
    osc1.onended = () => {
      this.activeVoices.delete(voice);
    };
  }

  private pruneFinishedVoices(now: number): void {
    for (const voice of this.activeVoices) {
      if (voice.endTime < now - 0.1) {
        this.activeVoices.delete(voice);
      }
    }
  }
}

export const audioEngine = new GuitarAudioEngine();
