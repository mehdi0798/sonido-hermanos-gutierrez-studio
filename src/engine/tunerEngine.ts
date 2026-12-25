import type { StringNumber, TuningId } from '../types/music';
import { getTuningSpec, midiToNoteName } from '../utils/musicTheory';
import { audioEngine } from './audioEngine';

export interface TunerReading {
  frequency: number | null;
  noteName: string;
  targetString: StringNumber | null;
  cents: number;
  clarity: number;
  isInTune: boolean;
}

const EMPTY_READING: TunerReading = {
  frequency: null,
  noteName: '--',
  targetString: null,
  cents: 0,
  clarity: 0,
  isInTune: false,
};

const MIN_GUITAR_HZ = 65;
const MAX_GUITAR_HZ = 420;
const RMS_GATE = 0.008;
const YIN_THRESHOLD = 0.16;
const YIN_FALLBACK_MAX = 0.3;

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

export class GuitarTunerEngine {
  private tuning: TuningId = 'standard';
  private onReading: ((reading: TunerReading) => void) | null = null;

  private micStream: MediaStream | null = null;
  private micCtx: AudioContext | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private timeBuffer: Float32Array<ArrayBuffer> | null = null;
  private yinBuffer: Float32Array<ArrayBuffer> | null = null;

  private rafId: number | null = null;
  private isRunning = false;

  // Pitch smoothing state
  private recentFreqs: number[] = [];
  private smoothedFreq: number | null = null;
  private silentFrames = 0;

  public async startMic(
    tuning: TuningId,
    onReading: (reading: TunerReading) => void
  ): Promise<void> {
    this.stopMic();

    this.tuning = tuning;
    this.onReading = onReading;
    this.recentFreqs = [];
    this.smoothedFreq = null;
    this.silentFrames = 0;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Microphone access is not supported in this browser.');
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });

    const AudioCtx = getAudioContextConstructor();
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 4096;
    analyser.smoothingTimeConstant = 0;

    source.connect(analyser);

    this.micStream = stream;
    this.micCtx = ctx;
    this.sourceNode = source;
    this.analyser = analyser;
    this.timeBuffer = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
    this.yinBuffer = new Float32Array(new ArrayBuffer((analyser.fftSize >> 1) * 4));
    this.isRunning = true;

    const loop = () => {
      if (!this.isRunning) return;
      this.analyzeFrame();
      this.rafId = window.requestAnimationFrame(loop);
    };
    this.rafId = window.requestAnimationFrame(loop);
  }

  public stopMic(): void {
    this.isRunning = false;

    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    if (this.sourceNode) {
      try {
        this.sourceNode.disconnect();
      } catch {
        // ignore disconnect errors
      }
      this.sourceNode = null;
    }

    if (this.analyser) {
      try {
        this.analyser.disconnect();
      } catch {
        // ignore
      }
      this.analyser = null;
    }

    if (this.micStream) {
      this.micStream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      this.micStream = null;
    }

    if (this.micCtx) {
      void this.micCtx.close().catch(() => {});
      this.micCtx = null;
    }

    this.timeBuffer = null;
    this.yinBuffer = null;
    this.recentFreqs = [];
    this.smoothedFreq = null;
    this.silentFrames = 0;

    if (this.onReading) {
      this.onReading({ ...EMPTY_READING });
    }
    this.onReading = null;
  }

  public setTuning(tuning: TuningId): void {
    this.tuning = tuning;
  }

  public playReferenceString(stringNum: StringNumber, tuning: TuningId): void {
    void audioEngine.unlock().then(() => {
      audioEngine.playSingleFret(stringNum, 0, tuning);
    });
  }

  private analyzeFrame(): void {
    if (
      !this.analyser ||
      !this.micCtx ||
      !this.timeBuffer ||
      !this.yinBuffer ||
      !this.onReading
    ) {
      return;
    }

    this.analyser.getFloatTimeDomainData(this.timeBuffer);
    const detected = this.detectPitchYIN(
      this.timeBuffer,
      this.yinBuffer,
      this.micCtx.sampleRate
    );

    if (!detected) {
      this.silentFrames++;
      // Hold reading briefly (~14 frames) so display stays calm during decay
      if (this.silentFrames > 14) {
        this.recentFreqs = [];
        this.smoothedFreq = null;
        this.onReading({ ...EMPTY_READING });
      }
      return;
    }

    this.silentFrames = 0;

    // 5-frame median filter suppresses single-frame harmonic/octave glitches
    this.recentFreqs.push(detected.frequency);
    if (this.recentFreqs.length > 5) {
      this.recentFreqs.shift();
    }
    const sorted = [...this.recentFreqs].sort((a, b) => a - b);
    const medianFreq = sorted[Math.floor(sorted.length / 2)];

    // Exponential smoothing with instant snap when switching to another string
    if (this.smoothedFreq === null) {
      this.smoothedFreq = medianFreq;
    } else {
      const semitoneJump = Math.abs(12 * Math.log2(medianFreq / this.smoothedFreq));
      if (semitoneJump > 1.2) {
        this.smoothedFreq = medianFreq;
      } else {
        this.smoothedFreq = this.smoothedFreq * 0.68 + medianFreq * 0.32;
      }
    }

    const reading = this.buildReading(this.smoothedFreq, detected.clarity);
    this.onReading(reading);
  }

  /**
   * Normalized YIN (Cumulative Mean Normalized Difference Function) pitch detector
   * with parabolic interpolation, optimized for acoustic/electro-acoustic guitar (65–420 Hz).
   */
  private detectPitchYIN(
    buf: Float32Array,
    yin: Float32Array,
    sampleRate: number
  ): { frequency: number; clarity: number } | null {
    const size = buf.length;
    const halfSize = yin.length;

    // 1. Compute DC offset & RMS amplitude
    let mean = 0;
    for (let i = 0; i < size; i++) {
      mean += buf[i];
    }
    mean /= size;

    let sumSq = 0;
    for (let i = 0; i < size; i++) {
      const v = buf[i] - mean;
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / size);
    if (rms < RMS_GATE) {
      return null;
    }

    const minTau = Math.max(2, Math.floor(sampleRate / MAX_GUITAR_HZ));
    const maxTau = Math.min(halfSize - 2, Math.ceil(sampleRate / MIN_GUITAR_HZ));
    if (minTau >= maxTau) return null;

    // 2. Difference function d(tau) & 3. Cumulative Mean Normalized Difference Function
    yin[0] = 1;
    let runningSum = 0;

    for (let tau = 1; tau <= maxTau; tau++) {
      let diffSum = 0;
      for (let i = 0; i < halfSize; i++) {
        const delta = buf[i] - buf[i + tau];
        diffSum += delta * delta;
      }
      runningSum += diffSum;
      yin[tau] = runningSum > 0 ? (diffSum * tau) / runningSum : 1;
    }

    // 4. Absolute threshold search: first valley below threshold avoids octave errors
    let bestTau = -1;
    for (let tau = minTau; tau < maxTau; tau++) {
      if (yin[tau] < YIN_THRESHOLD) {
        while (tau + 1 < maxTau && yin[tau + 1] < yin[tau]) {
          tau++;
        }
        bestTau = tau;
        break;
      }
    }

    // Fallback to global minimum in guitar range if clarity is still reasonable
    if (bestTau === -1) {
      let minVal = YIN_FALLBACK_MAX;
      for (let tau = minTau; tau < maxTau; tau++) {
        if (yin[tau] < minVal) {
          minVal = yin[tau];
          bestTau = tau;
        }
      }
    }

    if (bestTau === -1) {
      return null;
    }

    // 5. Parabolic interpolation around bestTau for sub-cent precision
    const yPrev = yin[bestTau - 1];
    const yCurr = yin[bestTau];
    const yNext = yin[bestTau + 1];
    const denom = 2 * (yPrev - 2 * yCurr + yNext);
    let refinedTau = bestTau;
    if (Math.abs(denom) > 1e-9) {
      const shift = (yPrev - yNext) / denom;
      if (Math.abs(shift) <= 1) {
        refinedTau = bestTau + shift;
      }
    }

    const frequency = sampleRate / refinedTau;
    if (frequency < MIN_GUITAR_HZ || frequency > MAX_GUITAR_HZ) {
      return null;
    }

    const clarity = clamp(1 - yCurr, 0, 1);
    return { frequency, clarity };
  }

  private buildReading(frequency: number, clarity: number): TunerReading {
    const spec = getTuningSpec(this.tuning);
    const detectedMidi = 69 + 12 * Math.log2(frequency / 440);
    const noteName = midiToNoteName(Math.round(detectedMidi));

    // Find closest open string in current tuning (midi[0] = string 6, midi[5] = string 1)
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < spec.midi.length; i++) {
      const dist = Math.abs(detectedMidi - spec.midi[i]);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }

    const targetString = (6 - bestIdx) as StringNumber;
    const targetMidi = spec.midi[bestIdx];
    const cents = Math.round((detectedMidi - targetMidi) * 100);
    const isInTune = Math.abs(cents) <= 5 && clarity >= 0.72;

    return {
      frequency: Math.round(frequency * 10) / 10,
      noteName,
      targetString,
      cents,
      clarity: Math.round(clarity * 100) / 100,
      isInTune,
    };
  }
}
