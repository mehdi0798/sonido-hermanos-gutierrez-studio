import type {
  ActiveHandState,
  ChordDiagram,
  FxSettings,
  LoopRange,
  PickingStyle,
  ScheduledNoteEvent,
  SongData,
} from '../types/music';
import {
  compileSongTimeline,
  getSongTotalBeats,
  getSongTotalMeasures,
} from '../utils/musicTheory';
import { audioEngine, DEFAULT_FX_SETTINGS } from './audioEngine';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

const LOOKAHEAD_INTERVAL_MS = 25;
const SCHEDULE_AHEAD_SEC = 0.12;
const PLAY_START_LEAD_IN_SEC = 0.055;
const UPCOMING_WINDOW_BEATS = 2.0;
const RECENT_PLUCK_WINDOW_BEATS = 0.75;

export class PlaybackController {
  private onStateChange: (state: ActiveHandState) => void;

  private song: SongData | null = null;
  private events: ScheduledNoteEvent[] = [];
  private leadEvents: ScheduledNoteEvent[] = [];
  private rhythmEvents: ScheduledNoteEvent[] = [];
  private measureChords: string[] = [];
  private measureSections: string[] = [];

  private beatsPerMeasure = 4;
  private totalMeasures = 1;
  private totalBeats = 4;

  private handFocus: 'lead' | 'rhythm' = 'lead';
  private speed = 1.0;
  private loop: LoopRange = { enabled: false, startMeasure: 1, endMeasure: 1 };
  private fx: FxSettings = { ...DEFAULT_FX_SETTINGS };

  private isPlaying = false;
  private currentBeat = 0;
  private previewChordState: ChordDiagram | null = null;

  // Web Audio clock anchoring & lookahead scheduling frontier
  private anchorBeat = 0;
  private anchorAudioTime = 0;
  private frontierBeat = 0;
  private frontierAudioTime = 0;
  private songEndAudioTime: number | null = null;

  private schedulerTimer: number | null = null;
  private rafId: number | null = null;
  private playSessionId = 0;
  private auditionToken = 0;
  private lastState: ActiveHandState;

  constructor(onStateChange: (state: ActiveHandState) => void) {
    this.onStateChange = onStateChange;
    this.lastState = this.buildState(0);
  }

  public loadSong(song: SongData): void {
    this.stopTimers();
    this.playSessionId++;
    this.auditionToken++;
    this.isPlaying = false;
    audioEngine.stopAllNotes();

    this.song = song;
    const compiled = compileSongTimeline(song);
    this.events = compiled.events;
    this.leadEvents = compiled.leadEvents;
    this.rhythmEvents = compiled.rhythmEvents;
    this.measureChords = compiled.measureChords;
    this.measureSections = compiled.measureSections;

    this.beatsPerMeasure = Math.max(1, song.timeSignature[0]);
    this.totalMeasures = Math.max(1, getSongTotalMeasures(song));
    this.totalBeats = Math.max(this.beatsPerMeasure, getSongTotalBeats(song));

    this.currentBeat = 0;
    this.anchorBeat = 0;
    this.frontierBeat = 0;
    this.songEndAudioTime = null;
    this.previewChordState = null;
    this.loop = {
      enabled: false,
      startMeasure: 1,
      endMeasure: this.totalMeasures,
    };

    this.emitState();
  }

  public setHandFocus(focus: 'lead' | 'rhythm'): void {
    if (this.handFocus === focus) return;
    this.handFocus = focus;
    this.emitState();
  }

  public setSpeed(rate: number): void {
    const clamped = clamp(rate, 0.25, 1.25);
    if (Math.abs(clamped - this.speed) < 1e-4) return;

    if (this.isPlaying && this.song) {
      const heardNow = this.getHeardAudioTime();
      if (heardNow < this.anchorAudioTime) {
        // Still inside lead-in or count-in before beat rolls
        this.speed = clamped;
      } else {
        const curBeat = this.computeVisualBeat(heardNow);
        const oldBps = (this.song.bpm * this.speed) / 60;
        const aheadBeats = Math.max(0, (this.frontierAudioTime - heardNow) * oldBps);

        this.speed = clamped;
        const newSecPerBeat = 60 / (this.song.bpm * this.speed);

        this.anchorBeat = curBeat;
        this.anchorAudioTime = heardNow;
        this.frontierAudioTime = heardNow + aheadBeats * newSecPerBeat;

        if (this.songEndAudioTime !== null) {
          const remainingBeats = Math.max(0, this.totalBeats - curBeat);
          this.songEndAudioTime = heardNow + remainingBeats * newSecPerBeat;
        }
      }
    } else {
      this.speed = clamped;
    }
  }

  public setLoop(loop: LoopRange): void {
    const startM = clamp(Math.floor(loop.startMeasure), 1, this.totalMeasures);
    const endM = clamp(Math.floor(loop.endMeasure), startM, this.totalMeasures);
    const nextLoop: LoopRange = {
      enabled: Boolean(loop.enabled),
      startMeasure: startM,
      endMeasure: endM,
    };

    this.loop = nextLoop;

    if (this.isPlaying && this.song) {
      const heardNow = this.getHeardAudioTime();
      const curBeat = this.computeVisualBeat(heardNow);
      const loopEndBeat = this.getLoopEndBeat();
      const loopStartBeat = this.getLoopStartBeat();

      if (nextLoop.enabled && curBeat >= loopEndBeat) {
        this.seekWhilePlaying(loopStartBeat);
        return;
      }

      if (heardNow >= this.anchorAudioTime) {
        this.anchorBeat = curBeat;
        this.anchorAudioTime = heardNow;
      }

      if (nextLoop.enabled) {
        this.songEndAudioTime = null;
      }
    }
  }

  public setFx(fx: FxSettings): void {
    this.fx = { ...fx };
    audioEngine.applyFx(this.fx);
  }

  public async play(): Promise<void> {
    if (!this.song || this.isPlaying) return;

    this.previewChordState = null;
    this.auditionToken++;
    const session = ++this.playSessionId;
    this.isPlaying = true;

    if (this.currentBeat >= this.totalBeats - 0.02) {
      this.currentBeat = 0;
    }

    if (this.isLoopActive()) {
      const loopStart = this.getLoopStartBeat();
      const loopEnd = this.getLoopEndBeat();
      if (this.currentBeat < loopStart || this.currentBeat >= loopEnd - 0.01) {
        this.currentBeat = loopStart;
      }
    }

    this.emitState();

    // Always finish unlocking & resuming AudioContext BEFORE capturing playStartAudioTime
    // so Beat 0 is never dropped or desynced on a cold browser load.
    await audioEngine.unlock();

    if (session !== this.playSessionId || !this.isPlaying || !this.song) {
      return;
    }

    audioEngine.applyFx(this.fx);

    const playStartAudioTime = audioEngine.getCurrentTime();
    const secPerBeat = 60 / (this.song.bpm * this.speed);

    let songStartAudioTime = playStartAudioTime + PLAY_START_LEAD_IN_SEC;

    if (this.fx.countInEnabled) {
      for (let i = 0; i < this.beatsPerMeasure; i++) {
        audioEngine.playMetronomeClick(
          playStartAudioTime + PLAY_START_LEAD_IN_SEC + i * secPerBeat,
          i === 0
        );
      }
      songStartAudioTime =
        playStartAudioTime +
        PLAY_START_LEAD_IN_SEC +
        this.beatsPerMeasure * secPerBeat;
    }

    this.anchorBeat = this.currentBeat;
    this.anchorAudioTime = songStartAudioTime;
    this.frontierBeat = this.currentBeat;
    this.frontierAudioTime = songStartAudioTime;
    this.songEndAudioTime = null;

    this.schedulerTick();
    this.startTimers();
  }

  public pause(): void {
    this.playSessionId++;
    if (!this.isPlaying) return;

    if (this.song) {
      this.currentBeat = this.computeVisualBeat(this.getHeardAudioTime());
    }

    this.stopTimers();
    this.isPlaying = false;
    audioEngine.stopAllNotes();
    this.emitState();
  }

  public async togglePlay(): Promise<void> {
    if (this.isPlaying) {
      this.pause();
    } else {
      await this.play();
    }
  }

  public stop(): void {
    this.playSessionId++;
    this.auditionToken++;
    this.stopTimers();
    this.isPlaying = false;
    this.currentBeat = 0;
    this.anchorBeat = 0;
    this.frontierBeat = 0;
    this.songEndAudioTime = null;
    this.previewChordState = null;
    audioEngine.stopAllNotes();
    this.emitState();
  }

  public seekToBeat(beat: number, auditionWhenPaused = true): void {
    if (!this.song) return;
    this.previewChordState = null;
    const clamped = clamp(beat, 0, Math.max(0, this.totalBeats - 0.001));

    if (this.isPlaying) {
      this.seekWhilePlaying(clamped);
    } else {
      this.currentBeat = clamped;
      this.anchorBeat = clamped;
      this.frontierBeat = clamped;
      if (auditionWhenPaused) {
        this.auditionNotesAtBeat(clamped);
      }
      this.emitState();
    }
  }

  public seekToMeasure(measureIndex: number): void {
    const m = clamp(Math.floor(measureIndex), 1, this.totalMeasures);
    this.seekToBeat((m - 1) * this.beatsPerMeasure, true);
  }

  public stepBeat(deltaBeats: number): void {
    if (!this.song) return;
    this.previewChordState = null;

    if (this.isPlaying) {
      this.pause();
    }

    const snapped = Math.round(this.currentBeat * 2) / 2;
    const maxStepBeat = Math.max(0, this.totalBeats - 0.5);
    const nextBeat = clamp(snapped + deltaBeats, 0, maxStepBeat);

    this.currentBeat = nextBeat;
    this.anchorBeat = nextBeat;
    this.frontierBeat = nextBeat;

    this.auditionNotesAtBeat(nextBeat);
    this.emitState();
  }

  public previewChord(chord: ChordDiagram | null): void {
    if (chord) {
      if (this.isPlaying) {
        this.pause();
      }
      this.previewChordState = chord;
      const tuning = this.song?.tuning ?? 'standard';
      const token = ++this.auditionToken;
      void audioEngine.unlock().then(() => {
        if (token !== this.auditionToken) return;
        audioEngine.applyFx(this.fx);
        audioEngine.stopAllNotes();
        audioEngine.playChord(chord, tuning);
      });
      this.emitState();
    } else {
      if (this.previewChordState === null) return;
      this.previewChordState = null;
      this.emitState();
    }
  }

  public getState(): ActiveHandState {
    return this.lastState;
  }

  public dispose(): void {
    this.playSessionId++;
    this.auditionToken++;
    this.stopTimers();
    this.isPlaying = false;
    audioEngine.stopAllNotes();
  }

  // ---------------------------------------------------------------------------
  // Internal Scheduling, Latency Compensation & Visual Clock Helpers
  // ---------------------------------------------------------------------------

  /**
   * Returns the Web Audio schedule timestamp currently reaching the speakers,
   * accounting for AudioContext outputLatency + baseLatency (clamped 0..0.12s).
   */
  private getHeardAudioTime(): number {
    return audioEngine.getCurrentTime() - audioEngine.getOutputLatencySec();
  }

  private auditionNotesAtBeat(targetBeat: number): void {
    if (!this.song) return;
    const notesAtBeat = this.events.filter(
      (ev) => Math.abs(ev.globalBeat - targetBeat) <= 0.08
    );
    if (notesAtBeat.length === 0) return;

    const songRef = this.song;
    const effectiveBpm = songRef.bpm * this.speed;
    const token = ++this.auditionToken;

    void audioEngine.unlock().then(() => {
      if (token !== this.auditionToken || this.isPlaying) return;
      audioEngine.applyFx(this.fx);
      audioEngine.stopAllNotes();
      const t = audioEngine.getCurrentTime() + 0.012;
      notesAtBeat.forEach((ev) => {
        audioEngine.playNote(ev.note, ev.track, songRef.tuning, t, effectiveBpm);
      });
    });
  }

  private isLoopActive(): boolean {
    return (
      this.loop.enabled &&
      this.loop.startMeasure >= 1 &&
      this.loop.endMeasure >= this.loop.startMeasure &&
      this.loop.endMeasure <= this.totalMeasures
    );
  }

  private getLoopStartBeat(): number {
    return (this.loop.startMeasure - 1) * this.beatsPerMeasure;
  }

  private getLoopEndBeat(): number {
    return this.loop.endMeasure * this.beatsPerMeasure;
  }

  private seekWhilePlaying(targetBeat: number): void {
    audioEngine.stopAllNotes();
    const now = audioEngine.getCurrentTime();
    const startAudio = now + 0.035;

    this.currentBeat = targetBeat;
    this.anchorBeat = targetBeat;
    this.anchorAudioTime = startAudio;
    this.frontierBeat = targetBeat;
    this.frontierAudioTime = startAudio;
    this.songEndAudioTime = null;

    this.schedulerTick();
    this.emitState();
  }

  private startTimers(): void {
    this.stopTimers();

    this.schedulerTimer = window.setInterval(() => {
      this.schedulerTick();
    }, LOOKAHEAD_INTERVAL_MS);

    const tickVisual = () => {
      if (!this.isPlaying) return;
      this.visualFrame();
      this.rafId = window.requestAnimationFrame(tickVisual);
    };
    this.rafId = window.requestAnimationFrame(tickVisual);
  }

  private stopTimers(): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /**
   * Lookahead Web Audio clock scheduler (25ms cadence, 120ms lookahead horizon).
   */
  private schedulerTick(): void {
    if (!this.isPlaying || !this.song) return;

    const now = audioEngine.getCurrentTime();
    const horizon = now + SCHEDULE_AHEAD_SEC;
    const effectiveBpm = this.song.bpm * this.speed;
    const secPerBeat = 60 / effectiveBpm;
    const loopActive = this.isLoopActive();
    const loopStartBeat = this.getLoopStartBeat();
    const loopEndBeat = this.getLoopEndBeat();
    const endBound = loopActive ? loopEndBeat : this.totalBeats;

    let guard = 0;
    while (this.frontierAudioTime < horizon && guard < 16) {
      guard++;

      if (!loopActive && this.songEndAudioTime !== null) {
        break;
      }

      const remainingSec = horizon - this.frontierAudioTime;
      const maxAdvanceBeats = Math.max(0.0001, remainingSec / secPerBeat);
      const segStartBeat = this.frontierBeat;
      const segEndBeat = Math.min(segStartBeat + maxAdvanceBeats, endBound);
      const segBeats = segEndBeat - segStartBeat;

      if (segBeats > 1e-6) {
        this.scheduleNotesInSlice(
          segStartBeat,
          segEndBeat,
          this.frontierAudioTime,
          secPerBeat,
          effectiveBpm
        );

        if (this.fx.metronomeEnabled) {
          this.scheduleMetronomeInSlice(
            segStartBeat,
            segEndBeat,
            this.frontierAudioTime,
            secPerBeat
          );
        }

        this.frontierAudioTime += segBeats * secPerBeat;
        this.frontierBeat = segEndBeat;
      }

      if (this.frontierBeat >= endBound - 1e-6) {
        if (loopActive) {
          this.frontierBeat = loopStartBeat;
        } else {
          this.songEndAudioTime = this.frontierAudioTime;
          break;
        }
      }
    }
  }

  private scheduleNotesInSlice(
    startBeat: number,
    endBeat: number,
    sliceStartAudioTime: number,
    secPerBeat: number,
    effectiveBpm: number
  ): void {
    if (!this.song) return;
    const eps = 1e-6;
    const tuning = this.song.tuning;

    let lo = 0;
    let hi = this.events.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (this.events[mid].globalBeat < startBeat - eps) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }

    for (let i = lo; i < this.events.length; i++) {
      const ev = this.events[i];
      if (ev.globalBeat >= endBeat - eps) break;
      if (ev.globalBeat < startBeat - eps) continue;

      const offsetBeats = Math.max(0, ev.globalBeat - startBeat);
      const whenSec = sliceStartAudioTime + offsetBeats * secPerBeat;
      audioEngine.playNote(ev.note, ev.track, tuning, whenSec, effectiveBpm);
    }
  }

  private scheduleMetronomeInSlice(
    startBeat: number,
    endBeat: number,
    sliceStartAudioTime: number,
    secPerBeat: number
  ): void {
    const eps = 1e-6;
    const firstIntBeat = Math.ceil(startBeat - eps);
    for (let b = firstIntBeat; b < endBeat - eps; b++) {
      const offsetBeats = Math.max(0, b - startBeat);
      const whenSec = sliceStartAudioTime + offsetBeats * secPerBeat;
      const isDownbeat =
        ((b % this.beatsPerMeasure) + this.beatsPerMeasure) % this.beatsPerMeasure === 0;
      audioEngine.playMetronomeClick(whenSec, isDownbeat);
    }
  }

  private computeVisualBeat(heardAudioSec: number): number {
    if (!this.song) return 0;

    // During lead-in or count-in, hold steady at anchorBeat until Beat 0 hits the speakers
    if (heardAudioSec < this.anchorAudioTime) {
      return this.anchorBeat;
    }

    const bps = (this.song.bpm * this.speed) / 60;
    const unwrapped = this.anchorBeat + (heardAudioSec - this.anchorAudioTime) * bps;

    if (this.isLoopActive()) {
      const loopStart = this.getLoopStartBeat();
      const loopEnd = this.getLoopEndBeat();
      const loopLen = Math.max(0.001, loopEnd - loopStart);
      if (unwrapped >= loopEnd) {
        return loopStart + ((unwrapped - loopStart) % loopLen);
      }
      return clamp(unwrapped, 0, loopEnd);
    }

    return clamp(unwrapped, 0, this.totalBeats);
  }

  private visualFrame(): void {
    if (!this.isPlaying || !this.song) return;

    const heardNow = this.getHeardAudioTime();

    // End naturally once the final heard beat reaches songEndAudioTime (let spring reverb tail ring!)
    if (
      !this.isLoopActive() &&
      this.songEndAudioTime !== null &&
      heardNow >= this.songEndAudioTime
    ) {
      this.stopTimers();
      this.isPlaying = false;
      this.currentBeat = 0;
      this.anchorBeat = 0;
      this.frontierBeat = 0;
      this.songEndAudioTime = null;
      this.emitState();
      return;
    }

    this.currentBeat = this.computeVisualBeat(heardNow);
    this.emitState();
  }

  private buildState(beat: number): ActiveHandState {
    const safeBeat = clamp(beat, 0, Math.max(0, this.totalBeats));
    const measureIdx = clamp(
      Math.floor(safeBeat / this.beatsPerMeasure) + 1,
      1,
      this.totalMeasures
    );

    const currentSection = this.measureSections[measureIdx - 1] ?? 'Intro';
    const currentChord =
      this.previewChordState?.name ??
      this.measureChords[measureIdx - 1] ??
      this.song?.key ??
      '—';

    const pickingStyle: PickingStyle =
      this.song?.tracks[this.handFocus]?.pickingStyle ?? 'fingerstyle';

    const focusedEvents =
      this.handFocus === 'lead' ? this.leadEvents : this.rhythmEvents;

    const activeNotes: ScheduledNoteEvent[] = [];
    const upcomingNotes: ScheduledNoteEvent[] = [];
    const recentPlucks: Array<{ event: ScheduledNoteEvent; ageBeats: number }> = [];

    const eps = 0.02;
    for (let i = 0; i < focusedEvents.length; i++) {
      const ev = focusedEvents[i];

      if (ev.globalBeat <= safeBeat + eps && ev.endGlobalBeat > safeBeat - 0.005) {
        activeNotes.push(ev);
      }

      if (
        ev.globalBeat > safeBeat + eps &&
        ev.globalBeat <= safeBeat + UPCOMING_WINDOW_BEATS
      ) {
        upcomingNotes.push(ev);
      }

      const age = safeBeat - ev.globalBeat;
      if (age >= -eps && age <= RECENT_PLUCK_WINDOW_BEATS) {
        recentPlucks.push({
          event: ev,
          ageBeats: Math.max(0, age),
        });
      }
    }

    if (this.isLoopActive()) {
      const loopStart = this.getLoopStartBeat();
      const loopEnd = this.getLoopEndBeat();
      const overflow = safeBeat + UPCOMING_WINDOW_BEATS - loopEnd;
      if (overflow > 0) {
        for (let i = 0; i < focusedEvents.length; i++) {
          const ev = focusedEvents[i];
          if (ev.globalBeat >= loopStart && ev.globalBeat <= loopStart + overflow) {
            upcomingNotes.push(ev);
          }
        }
      }
    }

    return {
      currentBeat: safeBeat,
      currentMeasure: measureIdx,
      currentSection,
      currentChord,
      isPlaying: this.isPlaying,
      handFocus: this.handFocus,
      pickingStyle,
      activeNotes,
      upcomingNotes,
      recentPlucks,
      previewChord: this.previewChordState,
    };
  }

  private emitState(): void {
    const state = this.buildState(this.currentBeat);
    this.lastState = state;
    this.onStateChange(state);
  }
}
