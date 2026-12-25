export type StringNumber = 1 | 2 | 3 | 4 | 5 | 6; // 1 = high e, 6 = low E
export type FingerNumber = 0 | 1 | 2 | 3 | 4; // 0 = open string, 1 = index, 2 = middle, 3 = ring, 4 = pinky
export type PickAction = 'p' | 'i' | 'm' | 'a' | 'down' | 'up';

export type Technique =
  | 'normal'
  | 'hammerOn'
  | 'pullOff'
  | 'slideUp'
  | 'slideDown'
  | 'vibrato'
  | 'bend'
  | 'palmMute'
  | 'muted'
  | 'harmonic'
  | 'letRing';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type TrackFocus = 'lead' | 'rhythm' | 'both';
export type TuningId = 'standard' | 'dropD';
export type PickingStyle = 'fingerstyle' | 'pick';

export interface TuningSpec {
  id: TuningId;
  name: string;
  label: string;
  /** Open string note names from Low E (string 6) to High e (string 1) */
  notes: [string, string, string, string, string, string];
  /** MIDI pitches from Low E (string 6) to High e (string 1) */
  midi: [number, number, number, number, number, number];
}

export interface TabNote {
  /** 0-based beat position within the measure (strictly < beatsPerMeasure) */
  beat: number;
  /** Duration in beats */
  duration: number;
  /** Guitar string: 1 = high e, 6 = low E */
  string: StringNumber;
  /** Fret index 0..20 (0 = open string) */
  fret: number;
  /** Fretting finger: 0 = open, 1 = index, 2 = middle, 3 = ring, 4 = pinky */
  finger: FingerNumber;
  /** Picking-hand finger or strum direction */
  pick?: PickAction;
  /** Articulation / expression technique */
  technique?: Technique;
  /** Target fret for slides, or target fret pitch for bends */
  slideTo?: number;
  /** Optional index-finger barre fret spanning strings 1..barreSpan */
  barre?: number;
  /** Note velocity 0.25..1.0 */
  velocity?: number;
}

export interface Measure {
  /** 1-based measure index */
  index: number;
  /** Optional section header (e.g., 'Intro', 'Theme A', 'Bridge', 'Outro') */
  section?: string;
  /** Chord symbol active in this measure */
  chord?: string;
  /** All note events played in this measure */
  notes: TabNote[];
}

export interface GuitarTrack {
  role: 'lead' | 'rhythm';
  guitarist: string;
  label: string;
  pickingStyle: PickingStyle;
  measures: Measure[];
}

export interface ChordDiagram {
  name: string;
  /** Fret numbers from Low E (string 6) to High e (string 1). -1 = muted (X), 0 = open (O) */
  frets: [number, number, number, number, number, number];
  /** Finger numbers from Low E (string 6) to High e (string 1). 0 = open/muted, 1..4 = finger */
  fingers: [number, number, number, number, number, number];
  barre?: {
    fret: number;
    fromString: StringNumber;
    toString: StringNumber;
  };
  baseFret?: number;
}

export interface SongData {
  id: string;
  albumId: 'el-bueno-y-el-malo' | 'eternamente';
  trackNumber: number;
  title: string;
  featuredArtist?: string;
  durationLabel: string;
  key: string;
  bpm: number;
  timeSignature: [number, number];
  tuning: TuningId;
  difficulty: DifficultyLevel;
  mood: string;
  story: string;
  electroAcousticTip: string;
  chords: ChordDiagram[];
  tracks: {
    lead: GuitarTrack;
    rhythm: GuitarTrack;
  };
}

export interface AlbumData {
  id: 'el-bueno-y-el-malo' | 'eternamente';
  title: string;
  subtitle: string;
  year: number;
  label: string;
  producer: string;
  totalDuration: string;
  description: string;
  accentColor: string;
  secondaryColor: string;
  artworkVariant: 'el-bueno' | 'eternamente';
  songs: SongData[];
}

export interface ScheduledNoteEvent {
  id: string;
  track: 'lead' | 'rhythm';
  measureIndex: number; // 1-based
  section: string;
  chord: string;
  globalBeat: number;
  endGlobalBeat: number;
  note: TabNote;
}

export interface ActiveHandState {
  currentBeat: number;
  currentMeasure: number;
  currentSection: string;
  currentChord: string;
  isPlaying: boolean;
  handFocus: 'lead' | 'rhythm';
  pickingStyle: PickingStyle;
  activeNotes: ScheduledNoteEvent[];
  upcomingNotes: ScheduledNoteEvent[];
  /** Most recently triggered notes (within last ~0.35s) for string pluck vibration & right-hand motion */
  recentPlucks: Array<{
    event: ScheduledNoteEvent;
    ageBeats: number;
  }>;
  /** Optional override when user clicks a chord box to audition & inspect hand pose */
  previewChord: ChordDiagram | null;
}

export interface FxSettings {
  reverbMix: number;      // 0..1 spring reverb
  tremoloDepth: number;   // 0..1 vintage optical tremolo
  tremoloRate: number;    // 1..8 Hz
  delayMix: number;       // 0..0.7 slapback echo
  piezoBlend: number;     // 0 (warm body mic) .. 1 (crisp piezo pickup)
  leadVolume: number;     // 0..1.2
  rhythmVolume: number;   // 0..1.2
  metronomeVolume: number;// 0..1
  leadMuted: boolean;
  rhythmMuted: boolean;
  metronomeEnabled: boolean;
  countInEnabled: boolean;
}

export type CameraPresetId = 'full' | 'leftHand' | 'rightHand';

export interface LoopRange {
  enabled: boolean;
  startMeasure: number; // 1-based inclusive
  endMeasure: number;   // 1-based inclusive
}
