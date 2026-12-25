import type {
  ChordDiagram,
  FingerNumber,
  Measure,
  PickAction,
  SongData,
  StringNumber,
  TabNote,
  Technique,
} from '../../types/music';

interface NoteOpts {
  technique?: Technique;
  slideTo?: number;
  barre?: number;
  velocity?: number;
}

function n(
  beat: number,
  duration: number,
  string: StringNumber,
  fret: number,
  finger: FingerNumber,
  pick: PickAction,
  opts: NoteOpts = {}
): TabNote {
  const note: TabNote = {
    beat,
    duration,
    string,
    fret,
    finger: fret === 0 ? 0 : finger,
    pick,
    velocity: opts.velocity ?? 0.78,
  };
  if (opts.technique) note.technique = opts.technique;
  if (opts.slideTo !== undefined) note.slideTo = opts.slideTo;
  if (opts.barre !== undefined) note.barre = opts.barre;
  return note;
}

interface VoicingTone {
  s: StringNumber;
  f: number;
  fn: FingerNumber;
  b?: number;
}

interface RhythmVoicing {
  bass: VoicingTone;
  altBass: VoicingTone;
  lowMid: VoicingTone;
  mid: VoicingTone;
  high: VoicingTone;
  top?: VoicingTone;
  muteFret: number;
  muteFinger: FingerNumber;
  barre?: number;
}

/**
 * Tender Latin bolero / desert arpeggio + subtle percussive mute pulse (Esperanza style).
 */
function boleroArpeggio(
  v: RhythmVoicing,
  variant: 'intro' | 'pulse' | 'swell' | 'cadence' | 'finalRing' = 'pulse'
): TabNote[] {
  if (variant === 'finalRing') {
    const chordTones = [v.bass, v.lowMid, v.mid, v.high, ...(v.top ? [v.top] : [])];
    return chordTones.map((t, idx) =>
      n(idx * 0.08, 3.8 - idx * 0.08, t.s, t.f, t.fn, idx === 0 ? 'p' : idx === 1 ? 'i' : idx === 2 ? 'm' : 'a', {
        technique: 'letRing',
        barre: t.b,
        velocity: 0.72 - idx * 0.04,
      })
    );
  }

  if (variant === 'intro') {
    return [
      n(0, 1.0, v.bass.s, v.bass.f, v.bass.fn, 'p', { technique: 'letRing', barre: v.bass.b, velocity: 0.76 }),
      n(0.5, 0.5, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.62 }),
      n(1.0, 0.5, v.mid.s, v.mid.f, v.mid.fn, 'm', { barre: v.mid.b, velocity: 0.68 }),
      n(1.5, 0.5, v.high.s, v.high.f, v.high.fn, 'a', { barre: v.high.b, velocity: 0.66 }),
      n(2.0, 0.5, v.altBass.s, v.altBass.f, v.altBass.fn, 'p', { technique: 'palmMute', barre: v.altBass.b, velocity: 0.68 }),
      n(2.5, 0.5, v.mid.s, v.mid.f, v.mid.fn, 'm', { barre: v.mid.b, velocity: 0.62 }),
      n(3.0, 0.5, v.high.s, v.high.f, v.high.fn, 'a', { barre: v.high.b, velocity: 0.66 }),
      n(3.5, 0.5, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.58 }),
    ];
  }

  if (variant === 'swell') {
    return [
      n(0, 1.0, v.bass.s, v.bass.f, v.bass.fn, 'p', { technique: 'letRing', barre: v.bass.b, velocity: 0.82 }),
      n(0.5, 0.5, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.68 }),
      n(1.0, 0.5, v.mid.s, v.mid.f, v.mid.fn, 'm', { barre: v.mid.b, velocity: 0.74 }),
      n(1.0, 0.5, v.high.s, v.high.f, v.high.fn, 'a', { barre: v.high.b, velocity: 0.74 }),
      n(1.5, 0.5, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.62 }),
      n(2.0, 0.5, v.altBass.s, v.altBass.f, v.altBass.fn, 'p', { barre: v.altBass.b, velocity: 0.76 }),
      n(2.5, 0.5, v.mid.s, v.mid.f, v.mid.fn, 'm', { barre: v.mid.b, velocity: 0.68 }),
      n(3.0, 0.5, v.mid.s, v.mid.f, v.mid.fn, 'm', { barre: v.mid.b, velocity: 0.74 }),
      n(3.0, 0.5, v.high.s, v.high.f, v.high.fn, 'a', { barre: v.high.b, velocity: 0.76 }),
      n(3.5, 0.5, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.6 }),
    ];
  }

  if (variant === 'cadence') {
    return [
      n(0, 1.0, v.bass.s, v.bass.f, v.bass.fn, 'p', { technique: 'letRing', barre: v.bass.b, velocity: 0.8 }),
      n(0.5, 0.5, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.66 }),
      n(1.0, 0.5, v.mid.s, v.mid.f, v.mid.fn, 'm', { barre: v.mid.b, velocity: 0.7 }),
      n(1.5, 0.5, v.high.s, v.high.f, v.high.fn, 'a', { barre: v.high.b, velocity: 0.7 }),
      n(2.0, 1.5, v.bass.s, v.bass.f, v.bass.fn, 'p', { technique: 'letRing', barre: v.bass.b, velocity: 0.74 }),
      n(2.5, 1.0, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { technique: 'letRing', barre: v.lowMid.b, velocity: 0.64 }),
      n(3.0, 1.0, v.mid.s, v.mid.f, v.mid.fn, 'm', { technique: 'letRing', barre: v.mid.b, velocity: 0.68 }),
      n(3.0, 1.0, v.high.s, v.high.f, v.high.fn, 'a', { technique: 'letRing', barre: v.high.b, velocity: 0.68 }),
    ];
  }

  // Default 'pulse': bolero root bass + arpeggio + subtle percussive mute pulse on beat 2 & 3.5
  return [
    n(0, 1.0, v.bass.s, v.bass.f, v.bass.fn, 'p', { technique: 'letRing', barre: v.bass.b, velocity: 0.82 }),
    n(0.5, 0.5, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.64 }),
    n(1.0, 0.5, v.mid.s, v.mid.f, v.mid.fn, 'm', { barre: v.mid.b, velocity: 0.72 }),
    n(1.0, 0.5, v.high.s, v.high.f, v.high.fn, 'a', { barre: v.high.b, velocity: 0.72 }),
    n(1.5, 0.5, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.6 }),
    n(2.0, 0.35, v.mid.s, v.muteFret, v.muteFinger, 'i', { technique: 'muted', barre: v.barre, velocity: 0.54 }),
    n(2.0, 0.5, v.altBass.s, v.altBass.f, v.altBass.fn, 'p', { technique: 'palmMute', barre: v.altBass.b, velocity: 0.72 }),
    n(2.5, 0.5, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.64 }),
    n(3.0, 0.5, v.mid.s, v.mid.f, v.mid.fn, 'm', { barre: v.mid.b, velocity: 0.72 }),
    n(3.0, 0.5, v.high.s, v.high.f, v.high.fn, 'a', { barre: v.high.b, velocity: 0.72 }),
    n(3.5, 0.4, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.58 }),
  ];
}

/**
 * Flowing courtyard / ocean fingerpicked 8th-note arpeggio.
 */
function rollingArpeggio(
  v: RhythmVoicing,
  wave: 'rise' | 'tide' | 'crest' | 'settle' = 'tide'
): TabNote[] {
  const top = v.top ?? v.high;
  if (wave === 'settle') {
    const tones = [v.bass, v.lowMid, v.mid, v.high, ...(v.top ? [v.top] : [])];
    return tones.map((t, idx) =>
      n(idx * 0.1, 3.8 - idx * 0.1, t.s, t.f, t.fn, idx === 0 ? 'p' : idx === 1 ? 'i' : idx === 2 ? 'm' : 'a', {
        technique: 'letRing',
        barre: t.b,
        velocity: 0.72 - idx * 0.04,
      })
    );
  }
  if (wave === 'crest') {
    return [
      n(0, 1.0, v.bass.s, v.bass.f, v.bass.fn, 'p', { technique: 'letRing', barre: v.bass.b, velocity: 0.8 }),
      n(0.5, 0.5, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.68 }),
      n(1.0, 0.5, v.mid.s, v.mid.f, v.mid.fn, 'm', { barre: v.mid.b, velocity: 0.72 }),
      n(1.5, 0.5, v.high.s, v.high.f, v.high.fn, 'a', { barre: v.high.b, velocity: 0.74 }),
      n(2.0, 0.5, top.s, top.f, top.fn, 'a', { technique: 'letRing', barre: top.b, velocity: 0.78 }),
      n(2.5, 0.5, v.high.s, v.high.f, v.high.fn, 'm', { barre: v.high.b, velocity: 0.66 }),
      n(3.0, 0.5, v.mid.s, v.mid.f, v.mid.fn, 'i', { barre: v.mid.b, velocity: 0.64 }),
      n(3.5, 0.5, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'p', { barre: v.lowMid.b, velocity: 0.62 }),
    ];
  }
  if (wave === 'rise') {
    return [
      n(0, 1.0, v.bass.s, v.bass.f, v.bass.fn, 'p', { technique: 'letRing', barre: v.bass.b, velocity: 0.78 }),
      n(0.5, 0.5, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.64 }),
      n(1.0, 0.5, v.mid.s, v.mid.f, v.mid.fn, 'm', { barre: v.mid.b, velocity: 0.68 }),
      n(1.5, 0.5, v.high.s, v.high.f, v.high.fn, 'a', { barre: v.high.b, velocity: 0.72 }),
      n(2.0, 1.0, v.altBass.s, v.altBass.f, v.altBass.fn, 'p', { technique: 'letRing', barre: v.altBass.b, velocity: 0.72 }),
      n(2.5, 0.5, v.mid.s, v.mid.f, v.mid.fn, 'm', { barre: v.mid.b, velocity: 0.66 }),
      n(3.0, 0.5, v.high.s, v.high.f, v.high.fn, 'a', { barre: v.high.b, velocity: 0.7 }),
      n(3.5, 0.5, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.6 }),
    ];
  }
  // 'tide'
  return [
    n(0, 1.0, v.bass.s, v.bass.f, v.bass.fn, 'p', { technique: 'letRing', barre: v.bass.b, velocity: 0.8 }),
    n(0.5, 0.5, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.66 }),
    n(1.0, 0.5, v.mid.s, v.mid.f, v.mid.fn, 'm', { barre: v.mid.b, velocity: 0.7 }),
    n(1.5, 0.5, top.s, top.f, top.fn, 'a', { barre: top.b, velocity: 0.72 }),
    n(2.0, 0.5, v.altBass.s, v.altBass.f, v.altBass.fn, 'p', { barre: v.altBass.b, velocity: 0.72 }),
    n(2.5, 0.5, v.high.s, v.high.f, v.high.fn, 'a', { barre: v.high.b, velocity: 0.68 }),
    n(3.0, 0.5, v.mid.s, v.mid.f, v.mid.fn, 'm', { barre: v.mid.b, velocity: 0.66 }),
    n(3.5, 0.5, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.6 }),
  ];
}

/**
 * Sunlit alternating thumb bass + upbeat chord stabs (Hijos Del Sol).
 */
function sunlitGroove(v: RhythmVoicing, mode: 'groove' | 'open' | 'ring' = 'groove'): TabNote[] {
  if (mode === 'ring') {
    const tones = [v.bass, v.lowMid, v.mid, v.high];
    return tones.map((t, idx) =>
      n(idx * 0.08, 3.8 - idx * 0.08, t.s, t.f, t.fn, idx === 0 ? 'p' : idx === 1 ? 'i' : idx === 2 ? 'm' : 'a', {
        technique: 'letRing',
        barre: t.b,
        velocity: 0.76 - idx * 0.04,
      })
    );
  }
  if (mode === 'open') {
    return [
      n(0, 0.9, v.bass.s, v.bass.f, v.bass.fn, 'p', { barre: v.bass.b, velocity: 0.82 }),
      n(1.0, 0.45, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.7 }),
      n(1.0, 0.45, v.mid.s, v.mid.f, v.mid.fn, 'm', { barre: v.mid.b, velocity: 0.72 }),
      n(1.0, 0.45, v.high.s, v.high.f, v.high.fn, 'a', { barre: v.high.b, velocity: 0.72 }),
      n(2.0, 0.9, v.altBass.s, v.altBass.f, v.altBass.fn, 'p', { barre: v.altBass.b, velocity: 0.78 }),
      n(3.0, 0.5, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.7 }),
      n(3.0, 0.5, v.mid.s, v.mid.f, v.mid.fn, 'm', { barre: v.mid.b, velocity: 0.72 }),
      n(3.0, 0.5, v.high.s, v.high.f, v.high.fn, 'a', { barre: v.high.b, velocity: 0.72 }),
    ];
  }
  return [
    n(0, 0.75, v.bass.s, v.bass.f, v.bass.fn, 'p', { barre: v.bass.b, velocity: 0.84 }),
    n(1.0, 0.4, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.72 }),
    n(1.0, 0.4, v.mid.s, v.mid.f, v.mid.fn, 'm', { barre: v.mid.b, velocity: 0.74 }),
    n(1.0, 0.4, v.high.s, v.high.f, v.high.fn, 'a', { barre: v.high.b, velocity: 0.74 }),
    n(1.5, 0.4, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.62 }),
    n(2.0, 0.75, v.altBass.s, v.altBass.f, v.altBass.fn, 'p', { technique: 'palmMute', barre: v.altBass.b, velocity: 0.78 }),
    n(2.5, 0.4, v.mid.s, v.mid.f, v.mid.fn, 'm', { barre: v.mid.b, velocity: 0.66 }),
    n(3.0, 0.4, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.72 }),
    n(3.0, 0.4, v.mid.s, v.mid.f, v.mid.fn, 'm', { barre: v.mid.b, velocity: 0.75 }),
    n(3.0, 0.4, v.high.s, v.high.f, v.high.fn, 'a', { barre: v.high.b, velocity: 0.75 }),
    n(3.5, 0.4, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'i', { barre: v.lowMid.b, velocity: 0.62 }),
  ];
}

/**
 * Galloping desert shuffle rhythm with palm-muted bass + snappy strums (Western Bronco).
 */
function desertGallop(v: RhythmVoicing, mode: 'gallop' | 'drive' | 'ring' = 'gallop'): TabNote[] {
  if (mode === 'ring') {
    const tones = [v.bass, v.lowMid, v.mid, v.high];
    return tones.map((t, idx) =>
      n(idx * 0.05, 3.8 - idx * 0.05, t.s, t.f, t.fn, 'down', {
        technique: 'letRing',
        barre: t.b,
        velocity: 0.84 - idx * 0.04,
      })
    );
  }
  const strum = (beat: number, pick: PickAction, vel: number): TabNote[] => [
    n(beat, 0.4, v.lowMid.s, v.lowMid.f, v.lowMid.fn, pick, { barre: v.lowMid.b, velocity: vel - 0.04 }),
    n(beat, 0.4, v.mid.s, v.mid.f, v.mid.fn, pick, { barre: v.mid.b, velocity: vel }),
    n(beat, 0.4, v.high.s, v.high.f, v.high.fn, pick, { barre: v.high.b, velocity: vel }),
  ];

  if (mode === 'drive') {
    return [
      n(0, 0.45, v.bass.s, v.bass.f, v.bass.fn, 'down', { technique: 'palmMute', barre: v.bass.b, velocity: 0.86 }),
      n(0.5, 0.4, v.bass.s, v.bass.f, v.bass.fn, 'down', { technique: 'palmMute', barre: v.bass.b, velocity: 0.74 }),
      ...strum(1.0, 'down', 0.82),
      n(1.5, 0.4, v.altBass.s, v.altBass.f, v.altBass.fn, 'up', { technique: 'palmMute', barre: v.altBass.b, velocity: 0.72 }),
      n(2.0, 0.45, v.bass.s, v.bass.f, v.bass.fn, 'down', { technique: 'palmMute', barre: v.bass.b, velocity: 0.84 }),
      n(2.5, 0.4, v.altBass.s, v.altBass.f, v.altBass.fn, 'down', { technique: 'palmMute', barre: v.altBass.b, velocity: 0.74 }),
      ...strum(3.0, 'down', 0.82),
      ...strum(3.5, 'up', 0.68),
    ];
  }

  return [
    n(0, 0.45, v.bass.s, v.bass.f, v.bass.fn, 'down', { technique: 'palmMute', barre: v.bass.b, velocity: 0.86 }),
    n(0.5, 0.4, v.bass.s, v.bass.f, v.bass.fn, 'down', { technique: 'palmMute', barre: v.bass.b, velocity: 0.72 }),
    ...strum(1.0, 'down', 0.8),
    n(1.5, 0.4, v.bass.s, v.bass.f, v.bass.fn, 'down', { technique: 'palmMute', barre: v.bass.b, velocity: 0.7 }),
    n(2.0, 0.45, v.altBass.s, v.altBass.f, v.altBass.fn, 'down', { technique: 'palmMute', barre: v.altBass.b, velocity: 0.82 }),
    n(2.5, 0.4, v.altBass.s, v.altBass.f, v.altBass.fn, 'down', { technique: 'palmMute', barre: v.altBass.b, velocity: 0.7 }),
    ...strum(3.0, 'down', 0.8),
    n(3.5, 0.4, v.lowMid.s, v.lowMid.f, v.lowMid.fn, 'up', { barre: v.lowMid.b, velocity: 0.66 }),
  ];
}

// ============================================================================
// TRACK 1: ESPERANZA (EXACT 40-MEASURE TRANSCRIPTION — G MINOR, 176 BPM)
// ============================================================================

const ESPERANZA_CHORDS: ChordDiagram[] = [
  {
    name: 'Gm',
    frets: [3, 5, 5, 3, 3, 3],
    fingers: [1, 3, 4, 1, 1, 1],
    barre: { fret: 3, fromString: 6, toString: 1 },
    baseFret: 3,
  },
  {
    name: 'F',
    frets: [1, 3, 3, 2, 1, 1],
    fingers: [1, 3, 4, 2, 1, 1],
    barre: { fret: 1, fromString: 6, toString: 1 },
    baseFret: 1,
  },
  {
    name: 'Eb',
    frets: [-1, 6, 5, 3, 4, 3],
    fingers: [0, 4, 3, 1, 2, 1],
    barre: { fret: 3, fromString: 3, toString: 1 },
    baseFret: 3,
  },
  {
    name: 'D7',
    frets: [-1, 5, 4, 5, 3, -1],
    fingers: [0, 3, 2, 4, 1, 0],
    baseFret: 3,
  },
  {
    name: 'Cm',
    frets: [-1, 3, 5, 5, 4, 3],
    fingers: [0, 1, 3, 4, 2, 1],
    barre: { fret: 3, fromString: 5, toString: 1 },
    baseFret: 3,
  },
  {
    name: 'Bb',
    frets: [-1, 1, 3, 3, 3, 1],
    fingers: [0, 1, 2, 3, 4, 1],
    barre: { fret: 1, fromString: 5, toString: 1 },
    baseFret: 1,
  },
];

interface EspChordShape {
  full: VoicingTone[];
  bass: VoicingTone;
  altBass: VoicingTone;
  stab: [VoicingTone, VoicingTone, VoicingTone];
  muteFret: number;
  muteFinger: FingerNumber;
  barre?: number;
}

const ESP_SHAPES: Record<string, EspChordShape> = {
  Gm: {
    full: [
      { s: 6, f: 3, fn: 1, b: 3 },
      { s: 5, f: 5, fn: 3 },
      { s: 4, f: 5, fn: 4 },
      { s: 3, f: 3, fn: 1, b: 3 },
      { s: 2, f: 3, fn: 1, b: 3 },
      { s: 1, f: 3, fn: 1, b: 3 },
    ],
    bass: { s: 6, f: 3, fn: 1, b: 3 },
    altBass: { s: 5, f: 5, fn: 3 },
    stab: [
      { s: 4, f: 5, fn: 4 },
      { s: 3, f: 3, fn: 1, b: 3 },
      { s: 2, f: 3, fn: 1, b: 3 },
    ],
    muteFret: 3,
    muteFinger: 1,
    barre: 3,
  },
  F: {
    full: [
      { s: 6, f: 1, fn: 1, b: 1 },
      { s: 5, f: 3, fn: 3 },
      { s: 4, f: 3, fn: 4 },
      { s: 3, f: 2, fn: 2 },
      { s: 2, f: 1, fn: 1, b: 1 },
      { s: 1, f: 1, fn: 1, b: 1 },
    ],
    bass: { s: 6, f: 1, fn: 1, b: 1 },
    altBass: { s: 5, f: 3, fn: 3 },
    stab: [
      { s: 4, f: 3, fn: 4 },
      { s: 3, f: 2, fn: 2 },
      { s: 2, f: 1, fn: 1, b: 1 },
    ],
    muteFret: 1,
    muteFinger: 1,
    barre: 1,
  },
  Eb: {
    full: [
      { s: 5, f: 6, fn: 4 },
      { s: 4, f: 5, fn: 3 },
      { s: 3, f: 3, fn: 1, b: 3 },
      { s: 2, f: 4, fn: 2 },
      { s: 1, f: 3, fn: 1, b: 3 },
    ],
    bass: { s: 5, f: 6, fn: 4 },
    altBass: { s: 4, f: 5, fn: 3 },
    stab: [
      { s: 4, f: 5, fn: 3 },
      { s: 3, f: 3, fn: 1, b: 3 },
      { s: 2, f: 4, fn: 2 },
    ],
    muteFret: 3,
    muteFinger: 1,
    barre: 3,
  },
  D7: {
    full: [
      { s: 5, f: 5, fn: 3 },
      { s: 4, f: 4, fn: 2 },
      { s: 3, f: 5, fn: 4 },
      { s: 2, f: 3, fn: 1 },
    ],
    bass: { s: 5, f: 5, fn: 3 },
    altBass: { s: 4, f: 4, fn: 2 },
    stab: [
      { s: 4, f: 4, fn: 2 },
      { s: 3, f: 5, fn: 4 },
      { s: 2, f: 3, fn: 1 },
    ],
    muteFret: 3,
    muteFinger: 1,
    barre: 3,
  },
  Cm: {
    full: [
      { s: 5, f: 3, fn: 1, b: 3 },
      { s: 4, f: 5, fn: 3 },
      { s: 3, f: 5, fn: 4 },
      { s: 2, f: 4, fn: 2 },
      { s: 1, f: 3, fn: 1, b: 3 },
    ],
    bass: { s: 5, f: 3, fn: 1, b: 3 },
    altBass: { s: 4, f: 5, fn: 3 },
    stab: [
      { s: 4, f: 5, fn: 3 },
      { s: 3, f: 5, fn: 4 },
      { s: 2, f: 4, fn: 2 },
    ],
    muteFret: 3,
    muteFinger: 1,
    barre: 3,
  },
  Bb: {
    full: [
      { s: 5, f: 1, fn: 1, b: 1 },
      { s: 4, f: 3, fn: 2 },
      { s: 3, f: 3, fn: 3 },
      { s: 2, f: 3, fn: 4 },
      { s: 1, f: 1, fn: 1, b: 1 },
    ],
    bass: { s: 5, f: 1, fn: 1, b: 1 },
    altBass: { s: 4, f: 3, fn: 2 },
    stab: [
      { s: 4, f: 3, fn: 2 },
      { s: 3, f: 3, fn: 3 },
      { s: 2, f: 3, fn: 4 },
    ],
    muteFret: 1,
    muteFinger: 1,
    barre: 1,
  },
};

function espSwell(shape: EspChordShape): TabNote[] {
  return shape.full.map((t, idx) =>
    n(0, 4.0, t.s, t.f, t.fn, 'down', {
      technique: 'letRing',
      barre: t.b,
      velocity: 0.78 - idx * 0.03,
    })
  );
}

/**
 * Exact Estevan desert pulse for Esperanza:
 * Beat 0 (dur 1.5) bass -> Beat 1.5 (dur 0.5) triad stab -> Beat 2.0 (dur 0.5) muted X-X-X chop ->
 * Beat 2.5 (dur 0.5) altBass -> Beat 3.0 (dur 0.5) triad stab -> Beat 3.5 (dur 0.5) bass bounce.
 */
function espDesertPulse(shape: EspChordShape, intensity = 1): TabNote[] {
  const [t1, t2, t3] = shape.stab;
  return [
    n(0.0, 1.5, shape.bass.s, shape.bass.f, shape.bass.fn, 'down', {
      technique: 'letRing',
      barre: shape.bass.b,
      velocity: Math.min(0.92, 0.82 * intensity),
    }),
    n(1.5, 0.5, t1.s, t1.f, t1.fn, 'up', { barre: t1.b, velocity: 0.72 * intensity }),
    n(1.5, 0.5, t2.s, t2.f, t2.fn, 'up', { barre: t2.b, velocity: 0.74 * intensity }),
    n(1.5, 0.5, t3.s, t3.f, t3.fn, 'up', { barre: t3.b, velocity: 0.74 * intensity }),
    n(2.0, 0.5, t1.s, shape.muteFret, shape.muteFinger, 'down', {
      technique: 'muted',
      barre: shape.barre,
      velocity: 0.56,
    }),
    n(2.0, 0.5, t2.s, shape.muteFret, shape.muteFinger, 'down', {
      technique: 'muted',
      barre: shape.barre,
      velocity: 0.58,
    }),
    n(2.0, 0.5, t3.s, shape.muteFret, shape.muteFinger, 'down', {
      technique: 'muted',
      barre: shape.barre,
      velocity: 0.56,
    }),
    n(2.5, 0.5, shape.altBass.s, shape.altBass.f, shape.altBass.fn, 'down', {
      technique: 'palmMute',
      barre: shape.altBass.b,
      velocity: 0.74 * intensity,
    }),
    n(3.0, 0.5, t1.s, t1.f, t1.fn, 'down', { barre: t1.b, velocity: 0.74 * intensity }),
    n(3.0, 0.5, t2.s, t2.f, t2.fn, 'down', { barre: t2.b, velocity: 0.76 * intensity }),
    n(3.0, 0.5, t3.s, t3.f, t3.fn, 'down', { barre: t3.b, velocity: 0.76 * intensity }),
    n(3.5, 0.5, shape.bass.s, shape.bass.f, shape.bass.fn, 'up', {
      technique: 'palmMute',
      barre: shape.bass.b,
      velocity: 0.68 * intensity,
    }),
  ];
}

function espBridgeBolero(shape: EspChordShape): TabNote[] {
  const [t1, t2, t3] = shape.stab;
  return [
    n(0.0, 1.5, shape.bass.s, shape.bass.f, shape.bass.fn, 'down', {
      technique: 'letRing',
      barre: shape.bass.b,
      velocity: 0.82,
    }),
    n(1.5, 0.5, t1.s, t1.f, t1.fn, 'up', { barre: t1.b, velocity: 0.72 }),
    n(1.5, 0.5, t2.s, t2.f, t2.fn, 'up', { barre: t2.b, velocity: 0.74 }),
    n(1.5, 0.5, t3.s, t3.f, t3.fn, 'up', { barre: t3.b, velocity: 0.74 }),
    n(2.0, 1.0, shape.altBass.s, shape.altBass.f, shape.altBass.fn, 'down', {
      technique: 'letRing',
      barre: shape.altBass.b,
      velocity: 0.76,
    }),
    n(3.0, 1.0, t1.s, t1.f, t1.fn, 'down', { technique: 'letRing', barre: t1.b, velocity: 0.72 }),
    n(3.0, 1.0, t2.s, t2.f, t2.fn, 'down', { technique: 'letRing', barre: t2.b, velocity: 0.74 }),
    n(3.0, 1.0, t3.s, t3.f, t3.fn, 'down', { technique: 'letRing', barre: t3.b, velocity: 0.74 }),
  ];
}

function espSyncopatedFWalk(): TabNote[] {
  const f = ESP_SHAPES.F;
  const [t1, t2, t3] = f.stab;
  return [
    n(0.0, 1.0, f.bass.s, f.bass.f, f.bass.fn, 'down', { technique: 'letRing', barre: 1, velocity: 0.84 }),
    n(1.0, 0.5, t1.s, t1.f, t1.fn, 'up', { barre: t1.b, velocity: 0.74 }),
    n(1.0, 0.5, t2.s, t2.f, t2.fn, 'up', { barre: t2.b, velocity: 0.76 }),
    n(1.0, 0.5, t3.s, t3.f, t3.fn, 'up', { barre: t3.b, velocity: 0.76 }),
    n(1.5, 0.5, f.altBass.s, f.altBass.f, f.altBass.fn, 'down', { velocity: 0.76 }),
    n(2.0, 0.5, f.bass.s, f.bass.f, f.bass.fn, 'down', { technique: 'palmMute', barre: 1, velocity: 0.76 }),
    n(2.5, 0.5, t1.s, t1.f, t1.fn, 'up', { barre: t1.b, velocity: 0.74 }),
    n(2.5, 0.5, t2.s, t2.f, t2.fn, 'up', { barre: t2.b, velocity: 0.76 }),
    n(2.5, 0.5, t3.s, t3.f, t3.fn, 'up', { barre: t3.b, velocity: 0.76 }),
    n(3.0, 0.5, 6, 1, 1, 'down', { velocity: 0.78 }), // F2
    n(3.5, 0.5, 6, 2, 2, 'down', { velocity: 0.8 }), // F#2 walk into Gm!
  ];
}

function espOutroSoftGm(): TabNote[] {
  return [
    n(0.0, 0.75, 6, 3, 1, 'down', { technique: 'letRing', barre: 3, velocity: 0.74 }),
    n(0.5, 0.5, 5, 5, 3, 'down', { velocity: 0.66 }),
    n(1.0, 0.5, 4, 5, 4, 'down', { velocity: 0.68 }),
    n(1.5, 0.5, 3, 3, 1, 'down', { barre: 3, velocity: 0.68 }),
    n(2.0, 0.5, 2, 3, 1, 'up', { barre: 3, velocity: 0.66 }),
    n(2.5, 0.5, 3, 3, 1, 'up', { barre: 3, velocity: 0.62 }),
    n(3.0, 0.5, 4, 5, 4, 'up', { velocity: 0.6 }),
    n(3.5, 0.5, 5, 5, 3, 'up', { velocity: 0.56 }),
  ];
}

function espOstinato(
  dFret: number,
  dFn: FingerNumber,
  gFret: number,
  gFn: FingerNumber,
  bFret: number,
  bFn: FingerNumber,
  slideLastDTo?: number
): TabNote[] {
  return [
    n(0.0, 0.5, 4, dFret, dFn, 'p', { velocity: 0.82 }),
    n(0.5, 0.5, 2, bFret, bFn, 'm', { velocity: 0.78 }),
    n(1.0, 0.5, 3, gFret, gFn, 'i', { velocity: 0.74 }),
    n(1.5, 0.5, 4, dFret, dFn, 'p', { velocity: 0.8 }),
    n(2.0, 0.5, 2, bFret, bFn, 'm', { velocity: 0.78 }),
    n(2.5, 0.5, 3, gFret, gFn, 'i', { velocity: 0.74 }),
    n(3.0, 0.5, 4, dFret, dFn, 'p', {
      ...(slideLastDTo !== undefined ? { technique: 'slideDown' as Technique, slideTo: slideLastDTo } : {}),
      velocity: 0.8,
    }),
    n(3.5, 0.5, 2, bFret, bFn, 'm', { velocity: 0.76 }),
  ];
}

const ESP_FORM: Array<{
  chord: string;
  section?: string;
  rhythmMode: 'swell' | 'pulse' | 'drive' | 'walkF' | 'bolero' | 'outroSoft' | 'outroFinal';
}> = [
  // M1–M4: Intro
  { chord: 'Gm', section: 'Intro', rhythmMode: 'swell' },
  { chord: 'Gm', rhythmMode: 'swell' },
  { chord: 'F', rhythmMode: 'swell' },
  { chord: 'F', rhythmMode: 'swell' },
  // M5–M13: Verse 1 — Iconic Ostinato
  { chord: 'Gm', section: 'Verse 1 — Iconic Ostinato', rhythmMode: 'pulse' },
  { chord: 'Gm', rhythmMode: 'pulse' },
  { chord: 'F', rhythmMode: 'pulse' },
  { chord: 'F', rhythmMode: 'pulse' },
  { chord: 'Eb', rhythmMode: 'pulse' },
  { chord: 'Eb', rhythmMode: 'pulse' },
  { chord: 'D7', rhythmMode: 'pulse' },
  { chord: 'D7', rhythmMode: 'pulse' },
  { chord: 'D7', section: 'Transition', rhythmMode: 'pulse' },
  // M14–M21: Verse 1 Repeat
  { chord: 'Gm', section: 'Verse 1 Repeat', rhythmMode: 'pulse' },
  { chord: 'Gm', rhythmMode: 'pulse' },
  { chord: 'F', rhythmMode: 'pulse' },
  { chord: 'F', rhythmMode: 'pulse' },
  { chord: 'Eb', rhythmMode: 'pulse' },
  { chord: 'Eb', rhythmMode: 'pulse' },
  { chord: 'D7', rhythmMode: 'pulse' },
  { chord: 'F', section: 'Transition 2', rhythmMode: 'walkF' },
  // M22–M27: Chorus 1
  { chord: 'Gm', section: 'Chorus 1', rhythmMode: 'pulse' },
  { chord: 'Gm', rhythmMode: 'pulse' },
  { chord: 'Gm', rhythmMode: 'pulse' },
  { chord: 'F', rhythmMode: 'walkF' },
  { chord: 'Gm', rhythmMode: 'pulse' },
  { chord: 'Gm', rhythmMode: 'pulse' },
  // M28–M33: Bridge / Verse 2
  { chord: 'F', section: 'Bridge / Verse 2', rhythmMode: 'bolero' },
  { chord: 'D7', rhythmMode: 'bolero' },
  { chord: 'Cm', rhythmMode: 'bolero' },
  { chord: 'Cm', rhythmMode: 'bolero' },
  { chord: 'F', rhythmMode: 'bolero' },
  { chord: 'Bb', rhythmMode: 'bolero' },
  // M34–M38: High-Neck Solo / Climax
  { chord: 'Cm', section: 'High-Neck Solo / Climax', rhythmMode: 'drive' },
  { chord: 'F', rhythmMode: 'drive' },
  { chord: 'Cm', rhythmMode: 'drive' },
  { chord: 'D7', rhythmMode: 'drive' },
  { chord: 'Gm', rhythmMode: 'drive' },
  // M39–M40: Outro
  { chord: 'Gm', section: 'Outro', rhythmMode: 'outroSoft' },
  { chord: 'Gm', rhythmMode: 'outroFinal' },
];

const ESPERANZA_RHYTHM: Measure[] = ESP_FORM.map((bar, idx) => {
  const shape = ESP_SHAPES[bar.chord];
  let notes: TabNote[];
  switch (bar.rhythmMode) {
    case 'swell':
      notes = espSwell(shape);
      break;
    case 'walkF':
      notes = espSyncopatedFWalk();
      break;
    case 'bolero':
      notes = espBridgeBolero(shape);
      break;
    case 'drive':
      notes = espDesertPulse(shape, 1.08);
      break;
    case 'outroSoft':
      notes = espOutroSoftGm();
      break;
    case 'outroFinal':
      notes = espSwell(shape);
      break;
    default:
      notes = espDesertPulse(shape, 1.0);
  }
  return {
    index: idx + 1,
    ...(bar.section ? { section: bar.section } : {}),
    chord: bar.chord,
    notes,
  };
});

const ESPERANZA_LEAD: Measure[] = [
  // M1: Intro (Gm) — rolled D:8, G:7, B:8 + subtle shimmer B:1/3 -> e:3~
  {
    index: 1,
    section: 'Intro',
    chord: 'Gm',
    notes: [
      n(0.0, 4.0, 4, 8, 3, 'p', { technique: 'letRing', velocity: 0.74 }),
      n(0.06, 3.94, 3, 7, 2, 'i', { technique: 'letRing', velocity: 0.72 }),
      n(0.12, 2.3, 2, 8, 4, 'm', { technique: 'letRing', velocity: 0.72 }),
      n(2.5, 0.5, 2, 1, 1, 'm', { technique: 'slideUp', slideTo: 3, velocity: 0.68 }),
      n(3.0, 1.0, 1, 3, 3, 'a', { technique: 'vibrato', velocity: 0.76 }),
    ],
  },
  // M2: Intro (Gm) — re-swell D:8, G:7, B:8 + gentle B:3\1 -> e:1~
  {
    index: 2,
    chord: 'Gm',
    notes: [
      n(0.0, 2.0, 4, 8, 3, 'p', { technique: 'letRing', velocity: 0.72 }),
      n(0.06, 1.94, 3, 7, 2, 'i', { technique: 'letRing', velocity: 0.7 }),
      n(0.12, 1.88, 2, 8, 4, 'm', { technique: 'letRing', velocity: 0.7 }),
      n(2.5, 0.5, 2, 3, 3, 'm', { technique: 'slideDown', slideTo: 1, velocity: 0.68 }),
      n(3.0, 1.0, 1, 1, 1, 'a', { technique: 'vibrato', velocity: 0.74 }),
    ],
  },
  // M3: Intro (F) — rolled D:7, G:5, B:6 letRing
  {
    index: 3,
    chord: 'F',
    notes: [
      n(0.0, 4.0, 4, 7, 3, 'p', { technique: 'letRing', velocity: 0.74 }),
      n(0.06, 3.94, 3, 5, 1, 'i', { technique: 'letRing', velocity: 0.72 }),
      n(0.12, 3.88, 2, 6, 2, 'm', { technique: 'letRing', velocity: 0.72 }),
    ],
  },
  // M4: Intro (F) — D:7, G:5, B:6 letRing + lead-in D:7/8
  {
    index: 4,
    chord: 'F',
    notes: [
      n(0.0, 2.5, 4, 7, 3, 'p', { technique: 'letRing', velocity: 0.74 }),
      n(0.06, 2.44, 3, 5, 1, 'i', { technique: 'letRing', velocity: 0.72 }),
      n(0.12, 2.38, 2, 6, 2, 'm', { technique: 'letRing', velocity: 0.72 }),
      n(3.5, 0.5, 4, 7, 3, 'p', { technique: 'slideUp', slideTo: 8, velocity: 0.78 }),
    ],
  },
  // M5–M12: Verse 1 — Iconic Ostinato (Gm → F → Eb → D7)
  { index: 5, section: 'Verse 1 — Iconic Ostinato', chord: 'Gm', notes: espOstinato(8, 3, 7, 2, 8, 4) },
  { index: 6, chord: 'Gm', notes: espOstinato(8, 3, 7, 2, 8, 4, 7) },
  { index: 7, chord: 'F', notes: espOstinato(7, 3, 5, 1, 6, 2) },
  { index: 8, chord: 'F', notes: espOstinato(7, 3, 5, 1, 6, 2, 5) },
  { index: 9, chord: 'Eb', notes: espOstinato(5, 3, 3, 1, 4, 2) },
  { index: 10, chord: 'Eb', notes: espOstinato(5, 3, 3, 1, 4, 2, 4) },
  { index: 11, chord: 'D7', notes: espOstinato(4, 3, 2, 1, 3, 2) },
  { index: 12, chord: 'D7', notes: espOstinato(4, 3, 2, 1, 3, 2) },
  // M13: Transition (D7) — Iconic ascending D-string slides 4 -> 4/5 -> 5/7 -> 7/8
  {
    index: 13,
    section: 'Transition',
    chord: 'D7',
    notes: [
      n(0.0, 1.0, 4, 4, 1, 'p', { velocity: 0.8 }),
      n(1.0, 1.0, 4, 4, 1, 'p', { technique: 'slideUp', slideTo: 5, velocity: 0.82 }),
      n(2.0, 1.0, 4, 5, 1, 'p', { technique: 'slideUp', slideTo: 7, velocity: 0.84 }),
      n(3.0, 1.0, 4, 7, 2, 'p', { technique: 'slideUp', slideTo: 8, velocity: 0.86 }),
    ],
  },
  // M14–M20: Verse 1 Repeat (Gm → F → Eb → D7)
  { index: 14, section: 'Verse 1 Repeat', chord: 'Gm', notes: espOstinato(8, 3, 7, 2, 8, 4) },
  { index: 15, chord: 'Gm', notes: espOstinato(8, 3, 7, 2, 8, 4, 7) },
  { index: 16, chord: 'F', notes: espOstinato(7, 3, 5, 1, 6, 2) },
  { index: 17, chord: 'F', notes: espOstinato(7, 3, 5, 1, 6, 2, 5) },
  { index: 18, chord: 'Eb', notes: espOstinato(5, 3, 3, 1, 4, 2) },
  { index: 19, chord: 'Eb', notes: espOstinato(5, 3, 3, 1, 4, 2, 4) },
  { index: 20, chord: 'D7', notes: espOstinato(4, 3, 2, 1, 3, 2) },
  // M21: Transition 2 (F) — Soaring pickup into Chorus
  {
    index: 21,
    section: 'Transition 2',
    chord: 'F',
    notes: [
      n(0.0, 1.0, 3, 5, 1, 'i', { technique: 'slideUp', slideTo: 7, velocity: 0.84 }),
      n(1.0, 1.0, 2, 8, 3, 'm', { velocity: 0.86 }),
      n(2.0, 1.0, 3, 7, 2, 'i', { technique: 'slideDown', slideTo: 5, velocity: 0.82 }),
      n(3.0, 1.0, 2, 6, 2, 'm', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  // M22–M27: Chorus 1 (Gm with signature G:3h5p3 hammer-on motif)
  {
    index: 22,
    section: 'Chorus 1',
    chord: 'Gm',
    notes: [
      n(0.0, 0.5, 4, 5, 3, 'p', { velocity: 0.84 }),
      n(0.5, 0.5, 3, 3, 1, 'i', { barre: 3, velocity: 0.78 }),
      n(1.0, 0.5, 2, 3, 1, 'm', { barre: 3, velocity: 0.8 }),
      n(1.5, 0.5, 4, 5, 3, 'p', { velocity: 0.82 }),
      n(2.0, 0.5, 3, 3, 1, 'i', { barre: 3, velocity: 0.78 }),
      n(2.5, 0.5, 2, 3, 1, 'm', { barre: 3, velocity: 0.8 }),
      n(3.0, 0.5, 4, 5, 3, 'p', { velocity: 0.82 }),
      n(3.5, 0.5, 3, 3, 1, 'i', { barre: 3, velocity: 0.76 }),
    ],
  },
  {
    index: 23,
    chord: 'Gm',
    notes: [
      n(0.0, 0.5, 3, 3, 1, 'i', { technique: 'hammerOn', barre: 3, velocity: 0.84 }),
      n(0.5, 0.5, 3, 5, 3, 'i', { velocity: 0.84 }),
      n(1.0, 0.5, 3, 3, 1, 'i', { technique: 'pullOff', barre: 3, velocity: 0.8 }),
      n(1.5, 0.5, 4, 5, 3, 'p', { velocity: 0.82 }),
      n(2.0, 0.5, 2, 3, 1, 'm', { barre: 3, velocity: 0.8 }),
      n(2.5, 0.5, 4, 5, 3, 'p', { velocity: 0.8 }),
      n(3.0, 0.5, 3, 3, 1, 'i', { barre: 3, velocity: 0.78 }),
      n(3.5, 0.5, 2, 3, 1, 'm', { barre: 3, velocity: 0.78 }),
    ],
  },
  {
    index: 24,
    chord: 'Gm',
    notes: [
      n(0.0, 0.5, 4, 5, 3, 'p', { velocity: 0.84 }),
      n(0.5, 0.5, 3, 3, 1, 'i', { barre: 3, velocity: 0.78 }),
      n(1.0, 0.5, 2, 3, 1, 'm', { barre: 3, velocity: 0.8 }),
      n(1.5, 0.5, 3, 3, 1, 'i', { technique: 'hammerOn', barre: 3, velocity: 0.82 }),
      n(2.0, 0.5, 3, 5, 3, 'i', { velocity: 0.84 }),
      n(2.5, 0.5, 3, 3, 1, 'i', { technique: 'pullOff', barre: 3, velocity: 0.78 }),
      n(3.0, 0.5, 2, 3, 1, 'm', { barre: 3, velocity: 0.8 }),
      n(3.5, 0.5, 4, 5, 3, 'p', { velocity: 0.8 }),
    ],
  },
  {
    index: 25,
    chord: 'F',
    notes: [
      n(0.0, 1.0, 3, 3, 1, 'i', { technique: 'slideUp', slideTo: 5, velocity: 0.84 }),
      n(1.0, 1.0, 2, 8, 3, 'm', { velocity: 0.86 }),
      n(2.0, 1.0, 3, 7, 2, 'i', { technique: 'slideDown', slideTo: 5, velocity: 0.82 }),
      n(3.0, 1.0, 2, 6, 2, 'm', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  {
    index: 26,
    chord: 'Gm',
    notes: [
      n(0.0, 0.5, 4, 5, 3, 'p', { velocity: 0.84 }),
      n(0.5, 0.5, 3, 3, 1, 'i', { barre: 3, velocity: 0.78 }),
      n(1.0, 0.5, 2, 3, 1, 'm', { barre: 3, velocity: 0.8 }),
      n(1.5, 0.5, 4, 5, 3, 'p', { velocity: 0.82 }),
      n(2.0, 0.5, 3, 3, 1, 'i', { barre: 3, velocity: 0.78 }),
      n(2.5, 0.5, 2, 3, 1, 'm', { barre: 3, velocity: 0.8 }),
      n(3.0, 0.5, 4, 5, 3, 'p', { velocity: 0.82 }),
      n(3.5, 0.5, 3, 3, 1, 'i', { barre: 3, velocity: 0.76 }),
    ],
  },
  {
    index: 27,
    chord: 'Gm',
    notes: [
      n(0.0, 0.5, 3, 3, 1, 'i', { technique: 'hammerOn', barre: 3, velocity: 0.84 }),
      n(0.5, 0.5, 3, 5, 3, 'i', { velocity: 0.84 }),
      n(1.0, 0.5, 3, 3, 1, 'i', { technique: 'pullOff', barre: 3, velocity: 0.8 }),
      n(1.5, 0.5, 4, 5, 3, 'p', { velocity: 0.82 }),
      n(2.0, 0.5, 3, 3, 1, 'i', { barre: 3, velocity: 0.78 }),
      n(2.5, 0.5, 2, 3, 1, 'm', { barre: 3, velocity: 0.8 }),
      n(3.0, 0.5, 4, 5, 3, 'p', { velocity: 0.82 }),
      n(3.5, 0.5, 2, 3, 1, 'm', { barre: 3, velocity: 0.78 }),
    ],
  },
  // M28–M33: Bridge / Verse 2 (Crying G+B double-stops → Cm → F → Bb)
  {
    index: 28,
    section: 'Bridge / Verse 2',
    chord: 'F',
    notes: [
      n(0.0, 1.0, 3, 5, 1, 'i', { velocity: 0.84 }),
      n(0.0, 1.0, 2, 6, 2, 'm', { velocity: 0.84 }),
      n(1.0, 0.5, 3, 5, 1, 'i', { velocity: 0.8 }),
      n(1.0, 0.5, 2, 6, 2, 'm', { velocity: 0.8 }),
      n(1.5, 0.5, 3, 5, 1, 'i', { technique: 'slideUp', slideTo: 7, velocity: 0.84 }),
      n(1.5, 0.5, 2, 6, 2, 'm', { technique: 'slideUp', slideTo: 8, velocity: 0.84 }),
      n(2.0, 2.0, 3, 7, 1, 'i', { technique: 'vibrato', velocity: 0.86 }),
      n(2.0, 2.0, 2, 8, 2, 'm', { technique: 'vibrato', velocity: 0.86 }),
    ],
  },
  {
    index: 29,
    chord: 'D7',
    notes: [
      n(0.0, 0.5, 3, 5, 1, 'i', { velocity: 0.82 }),
      n(0.0, 0.5, 2, 6, 2, 'm', { velocity: 0.82 }),
      n(0.5, 1.0, 3, 7, 1, 'i', { technique: 'slideDown', slideTo: 5, velocity: 0.84 }),
      n(0.5, 1.0, 2, 8, 2, 'm', { technique: 'slideDown', slideTo: 6, velocity: 0.84 }),
      n(1.5, 0.5, 3, 5, 1, 'i', { technique: 'slideDown', slideTo: 2, velocity: 0.8 }),
      n(1.5, 0.5, 2, 6, 2, 'm', { technique: 'slideDown', slideTo: 3, velocity: 0.8 }),
      n(2.0, 2.0, 3, 2, 1, 'i', { technique: 'letRing', velocity: 0.8 }),
      n(2.0, 2.0, 2, 3, 2, 'm', { technique: 'letRing', velocity: 0.8 }),
    ],
  },
  {
    index: 30,
    chord: 'Cm',
    notes: [
      n(0.0, 0.5, 4, 5, 3, 'p', { velocity: 0.82 }),
      n(0.5, 0.5, 3, 5, 4, 'i', { velocity: 0.8 }),
      n(1.0, 0.5, 2, 3, 1, 'm', { velocity: 0.78 }),
      n(1.5, 0.5, 4, 5, 3, 'p', { velocity: 0.8 }),
      n(2.0, 0.5, 3, 3, 1, 'i', { velocity: 0.78 }),
      n(2.5, 0.5, 2, 4, 2, 'm', { velocity: 0.8 }),
      n(3.0, 0.5, 4, 5, 3, 'p', { velocity: 0.8 }),
      n(3.5, 0.5, 2, 4, 2, 'm', { velocity: 0.78 }),
    ],
  },
  {
    index: 31,
    chord: 'Cm',
    notes: [
      n(0.0, 0.5, 4, 5, 3, 'p', { velocity: 0.82 }),
      n(0.5, 0.5, 3, 3, 1, 'i', { velocity: 0.78 }),
      n(1.0, 0.5, 2, 4, 2, 'm', { velocity: 0.8 }),
      n(1.5, 0.5, 4, 5, 3, 'p', { velocity: 0.8 }),
      n(2.0, 0.5, 3, 3, 1, 'i', { velocity: 0.78 }),
      n(2.5, 0.5, 2, 4, 2, 'm', { velocity: 0.8 }),
      n(3.0, 0.5, 4, 5, 3, 'p', { velocity: 0.8 }),
      n(3.5, 0.5, 3, 3, 1, 'i', { technique: 'slideDown', slideTo: 2, velocity: 0.78 }),
    ],
  },
  {
    index: 32,
    chord: 'F',
    notes: [
      n(0.0, 0.5, 3, 2, 2, 'i', { velocity: 0.82 }),
      n(0.5, 0.5, 2, 1, 1, 'm', { barre: 1, velocity: 0.78 }),
      n(1.0, 0.5, 1, 1, 1, 'a', { barre: 1, velocity: 0.82 }),
      n(1.5, 0.5, 2, 1, 1, 'm', { barre: 1, velocity: 0.78 }),
      n(2.0, 0.5, 3, 2, 2, 'i', { velocity: 0.8 }),
      n(2.5, 0.5, 2, 1, 1, 'm', { barre: 1, velocity: 0.78 }),
      n(3.0, 0.5, 1, 1, 1, 'a', { barre: 1, velocity: 0.82 }),
      n(3.5, 0.5, 3, 2, 2, 'i', { technique: 'slideUp', slideTo: 3, velocity: 0.8 }),
    ],
  },
  {
    index: 33,
    chord: 'Bb',
    notes: [
      n(0.0, 0.5, 3, 3, 1, 'i', { barre: 3, velocity: 0.82 }),
      n(0.5, 0.5, 2, 3, 1, 'm', { barre: 3, velocity: 0.8 }),
      n(1.0, 0.5, 1, 3, 1, 'a', { barre: 3, velocity: 0.84 }),
      n(1.5, 0.5, 2, 3, 1, 'm', { barre: 3, velocity: 0.78 }),
      n(2.0, 0.5, 3, 3, 1, 'i', { barre: 3, velocity: 0.8 }),
      n(2.5, 0.5, 1, 3, 1, 'a', { barre: 3, velocity: 0.82 }),
      n(3.0, 0.5, 2, 3, 1, 'm', { barre: 3, velocity: 0.8 }),
      n(3.5, 0.5, 1, 1, 1, 'a', { velocity: 0.8 }),
    ],
  },
  // M34–M38: High-Neck Solo / Climax (Cm → F → Cm → D7 → Gm)
  {
    index: 34,
    section: 'High-Neck Solo / Climax',
    chord: 'Cm',
    notes: [
      n(0.0, 0.5, 3, 8, 2, 'i', { velocity: 0.86 }),
      n(0.5, 0.5, 2, 7, 1, 'm', { velocity: 0.82 }),
      n(1.0, 0.5, 1, 8, 3, 'a', { velocity: 0.88 }),
      n(1.5, 0.5, 2, 7, 1, 'm', { velocity: 0.82 }),
      n(2.0, 0.5, 3, 8, 2, 'i', { velocity: 0.84 }),
      n(2.5, 0.5, 1, 8, 3, 'a', { velocity: 0.88 }),
      n(3.0, 0.5, 2, 7, 1, 'm', { velocity: 0.82 }),
      n(3.5, 0.5, 3, 8, 2, 'i', { technique: 'slideUp', slideTo: 10, velocity: 0.86 }),
    ],
  },
  {
    index: 35,
    chord: 'F',
    notes: [
      n(0.0, 0.5, 3, 10, 3, 'i', { velocity: 0.88 }),
      n(0.5, 0.5, 1, 10, 4, 'a', { velocity: 0.9 }),
      n(1.0, 0.5, 2, 8, 1, 'm', { velocity: 0.84 }),
      n(1.5, 0.5, 3, 10, 3, 'i', { velocity: 0.84 }),
      n(2.0, 0.5, 1, 8, 1, 'a', { velocity: 0.88 }),
      n(2.5, 0.5, 2, 8, 1, 'm', { velocity: 0.84 }),
      n(3.0, 0.5, 3, 10, 3, 'i', { velocity: 0.84 }),
      n(3.5, 0.5, 3, 8, 1, 'i', { velocity: 0.82 }),
    ],
  },
  {
    index: 36,
    chord: 'Cm',
    notes: [
      n(0.0, 0.5, 3, 8, 2, 'i', { velocity: 0.86 }),
      n(0.5, 0.5, 2, 7, 1, 'm', { velocity: 0.82 }),
      n(1.0, 0.5, 1, 8, 3, 'a', { velocity: 0.88 }),
      n(1.5, 0.5, 2, 7, 1, 'm', { velocity: 0.82 }),
      n(2.0, 0.5, 3, 8, 2, 'i', { technique: 'slideDown', slideTo: 7, velocity: 0.84 }),
      n(2.5, 0.5, 3, 7, 2, 'i', { velocity: 0.82 }),
      n(3.0, 0.5, 2, 7, 3, 'm', { velocity: 0.82 }),
      n(3.5, 0.5, 1, 6, 1, 'a', { velocity: 0.86 }),
    ],
  },
  {
    index: 37,
    chord: 'D7',
    notes: [
      n(0.0, 1.0, 1, 8, 1, 'a', { technique: 'slideUp', slideTo: 10, velocity: 0.9 }),
      n(1.0, 1.0, 1, 10, 3, 'a', { technique: 'slideDown', slideTo: 8, velocity: 0.9 }),
      n(2.0, 0.5, 2, 8, 1, 'm', { velocity: 0.84 }),
      n(2.5, 1.5, 1, 8, 1, 'a', { technique: 'vibrato', velocity: 0.9 }),
    ],
  },
  {
    index: 38,
    chord: 'Gm',
    notes: [
      n(0.0, 0.5, 4, 8, 3, 'p', { velocity: 0.84 }),
      n(0.5, 0.5, 2, 8, 4, 'm', { velocity: 0.82 }),
      n(1.0, 0.5, 3, 5, 1, 'i', { technique: 'slideUp', slideTo: 7, velocity: 0.84 }),
      n(1.5, 0.5, 2, 8, 4, 'm', { velocity: 0.82 }),
      n(2.0, 0.5, 3, 5, 1, 'i', { velocity: 0.8 }),
      n(2.5, 0.5, 2, 6, 2, 'm', { velocity: 0.8 }),
      n(3.0, 0.5, 4, 5, 3, 'p', { velocity: 0.8 }),
      n(3.5, 0.5, 3, 3, 1, 'i', { velocity: 0.78 }),
    ],
  },
  // M39–M40: Outro (Gm) — tender chorus recall & final Bb3 resolution
  {
    index: 39,
    section: 'Outro',
    chord: 'Gm',
    notes: [
      n(0.0, 0.5, 4, 5, 3, 'p', { velocity: 0.78 }),
      n(0.5, 0.5, 3, 3, 1, 'i', { barre: 3, velocity: 0.74 }),
      n(1.0, 0.5, 2, 3, 1, 'm', { barre: 3, velocity: 0.76 }),
      n(1.5, 0.5, 4, 5, 3, 'p', { velocity: 0.76 }),
      n(2.0, 0.5, 3, 3, 1, 'i', { barre: 3, velocity: 0.74 }),
      n(2.5, 0.5, 3, 3, 1, 'i', { technique: 'hammerOn', barre: 3, velocity: 0.76 }),
      n(3.0, 0.5, 3, 5, 3, 'i', { velocity: 0.76 }),
      n(3.5, 0.5, 3, 3, 1, 'i', { technique: 'pullOff', barre: 3, velocity: 0.72 }),
    ],
  },
  {
    index: 40,
    chord: 'Gm',
    notes: [
      n(0.0, 0.5, 4, 5, 3, 'p', { velocity: 0.74 }),
      n(0.5, 0.5, 3, 3, 1, 'i', { barre: 3, velocity: 0.72 }),
      n(1.0, 0.5, 2, 3, 1, 'm', { barre: 3, velocity: 0.74 }),
      n(1.5, 0.5, 3, 2, 1, 'i', { technique: 'hammerOn', velocity: 0.72 }),
      n(2.0, 0.5, 3, 3, 2, 'i', { technique: 'hammerOn', velocity: 0.74 }),
      n(2.5, 0.5, 3, 5, 4, 'i', { velocity: 0.74 }),
      n(3.0, 1.0, 3, 3, 1, 'i', { technique: 'vibrato', velocity: 0.78 }),
    ],
  },
];

// ============================================================================
// TRACK 2: EL JARDÍN (EXACT SONGSTERR / UG ARRANGEMENT — 24 MEASURES, F MINOR, 95 BPM)
// ============================================================================

const EL_JARDIN_CHORDS: ChordDiagram[] = [
  {
    name: 'Fm',
    frets: [1, 3, 3, 1, 1, 1],
    fingers: [1, 3, 4, 1, 1, 1],
    barre: { fret: 1, fromString: 6, toString: 1 },
    baseFret: 1,
  },
  {
    name: 'Bbm',
    frets: [-1, 1, 3, 3, 2, 1],
    fingers: [0, 1, 3, 4, 2, 1],
    barre: { fret: 1, fromString: 5, toString: 1 },
    baseFret: 1,
  },
  {
    name: 'C',
    frets: [-1, 3, 2, 0, 1, 0],
    fingers: [0, 3, 2, 0, 1, 0],
    baseFret: 1,
  },
  {
    name: 'C7',
    frets: [-1, 3, 2, 3, 1, 0],
    fingers: [0, 3, 2, 4, 1, 0],
    baseFret: 1,
  },
];

function jardinStackedTriad(
  beat: number,
  dur: number,
  dFret: number,
  dFn: FingerNumber,
  gFret: number,
  gFn: FingerNumber,
  bFret: number,
  bFn: FingerNumber,
  vel = 0.82
): TabNote[] {
  return [
    n(beat, dur, 4, dFret, dFn, 'p', { technique: 'letRing', velocity: vel - 0.04 }),
    n(beat, dur, 3, gFret, gFn, 'i', { technique: 'letRing', velocity: vel }),
    n(beat, dur, 2, bFret, bFn, 'm', { technique: 'letRing', velocity: vel + 0.02 }),
  ];
}

function jardinTremoloPulse(
  dFret: number,
  dFn: FingerNumber,
  gFret: number,
  gFn: FingerNumber,
  vel = 0.78
): TabNote[] {
  return [
    n(0.0, 0.5, 4, dFret, dFn, 'p', { velocity: vel }),
    n(0.5, 0.5, 3, gFret, gFn, 'i', { velocity: vel - 0.04 }),
    n(1.0, 0.5, 4, dFret, dFn, 'p', { velocity: vel }),
    n(1.5, 0.5, 3, gFret, gFn, 'i', { velocity: vel - 0.04 }),
    n(2.0, 0.5, 4, dFret, dFn, 'p', { velocity: vel + 0.02 }),
    n(2.5, 0.5, 3, gFret, gFn, 'i', { velocity: vel - 0.02 }),
    n(3.0, 0.5, 4, dFret, dFn, 'p', { velocity: vel }),
    n(3.5, 0.5, 3, gFret, gFn, 'i', { velocity: vel - 0.04 }),
  ];
}

function jardinSlapFm(): TabNote[] {
  return [
    n(0.0, 0.5, 6, 1, 1, 'p', { barre: 1, velocity: 0.84 }),
    n(0.5, 0.5, 3, 1, 1, 'i', { barre: 1, velocity: 0.74 }),
    n(1.0, 0.5, 4, 3, 4, 'p', { velocity: 0.78 }),
    n(1.5, 0.4, 3, 1, 1, 'i', { technique: 'muted', barre: 1, velocity: 0.58 }),
    n(1.5, 0.4, 2, 1, 1, 'm', { technique: 'muted', barre: 1, velocity: 0.56 }),
    n(2.0, 0.5, 4, 3, 4, 'p', { velocity: 0.78 }),
    n(2.5, 0.5, 5, 3, 3, 'p', { velocity: 0.8 }),
    n(3.0, 0.5, 3, 1, 1, 'i', { barre: 1, velocity: 0.74 }),
    n(3.5, 0.4, 3, 1, 1, 'i', { technique: 'muted', barre: 1, velocity: 0.58 }),
    n(3.5, 0.4, 2, 1, 1, 'm', { technique: 'muted', barre: 1, velocity: 0.56 }),
  ];
}

function jardinSlapBbm(): TabNote[] {
  return [
    n(0.0, 0.5, 5, 1, 1, 'p', { barre: 1, velocity: 0.84 }),
    n(0.5, 0.5, 3, 3, 4, 'i', { velocity: 0.74 }),
    n(1.0, 0.5, 4, 3, 3, 'p', { velocity: 0.78 }),
    n(1.5, 0.4, 3, 1, 1, 'i', { technique: 'muted', barre: 1, velocity: 0.58 }),
    n(1.5, 0.4, 2, 1, 1, 'm', { technique: 'muted', barre: 1, velocity: 0.56 }),
    n(2.0, 0.5, 5, 1, 1, 'p', { barre: 1, velocity: 0.82 }),
    n(2.5, 0.5, 3, 3, 4, 'i', { velocity: 0.74 }),
    n(3.0, 0.5, 4, 3, 3, 'p', { velocity: 0.78 }),
    n(3.5, 0.4, 3, 1, 1, 'i', { technique: 'muted', barre: 1, velocity: 0.58 }),
    n(3.5, 0.4, 2, 1, 1, 'm', { technique: 'muted', barre: 1, velocity: 0.56 }),
  ];
}

function jardinSlapC(): TabNote[] {
  return [
    n(0.0, 0.5, 5, 3, 3, 'p', { velocity: 0.84 }),
    n(0.5, 0.5, 3, 0, 0, 'i', { velocity: 0.74 }),
    n(1.0, 0.5, 4, 2, 2, 'p', { velocity: 0.78 }),
    n(1.5, 0.4, 3, 2, 2, 'i', { technique: 'muted', velocity: 0.58 }),
    n(1.5, 0.4, 2, 1, 1, 'm', { technique: 'muted', velocity: 0.56 }),
    n(2.0, 0.5, 5, 3, 3, 'p', { velocity: 0.82 }),
    n(2.5, 0.5, 3, 0, 0, 'i', { velocity: 0.74 }),
    n(3.0, 0.5, 4, 2, 2, 'p', { velocity: 0.78 }),
    n(3.5, 0.4, 3, 2, 2, 'i', { technique: 'muted', velocity: 0.58 }),
    n(3.5, 0.4, 2, 1, 1, 'm', { technique: 'muted', velocity: 0.56 }),
  ];
}

function jardinHighBarreSlap(
  eFret: number,
  aFret: number,
  dFret: number,
  gFret: number,
  gFn: FingerNumber
): TabNote[] {
  return [
    n(0.0, 0.5, 6, eFret, 1, 'p', { barre: eFret, velocity: 0.86 }),
    n(0.5, 0.5, 3, gFret, gFn, 'i', { ...(gFn === 1 ? { barre: eFret } : {}), velocity: 0.76 }),
    n(1.0, 0.5, 4, dFret, 4, 'p', { velocity: 0.8 }),
    n(1.5, 0.4, 3, eFret, 1, 'i', { technique: 'muted', barre: eFret, velocity: 0.6 }),
    n(1.5, 0.4, 2, eFret, 1, 'm', { technique: 'muted', barre: eFret, velocity: 0.58 }),
    n(2.0, 0.5, 5, aFret, 3, 'p', { velocity: 0.82 }),
    n(2.5, 0.5, 3, gFret, gFn, 'i', { ...(gFn === 1 ? { barre: eFret } : {}), velocity: 0.76 }),
    n(3.0, 0.5, 4, dFret, 4, 'p', { velocity: 0.8 }),
    n(3.5, 0.4, 3, eFret, 1, 'i', { technique: 'muted', barre: eFret, velocity: 0.6 }),
  ];
}

function jardinFmStrum8ths(): TabNote[] {
  const out: TabNote[] = [];
  for (let i = 0; i < 8; i++) {
    const beat = i * 0.5;
    const isDown = i % 2 === 0;
    const pick: PickAction = isDown ? 'down' : 'up';
    const vel = isDown ? 0.82 : 0.68;
    if (i === 0 || i === 4) {
      out.push(n(beat, 0.45, 6, 1, 1, pick, { barre: 1, velocity: vel }));
    }
    out.push(
      n(beat, 0.45, 4, 3, 4, pick, { velocity: vel - 0.04 }),
      n(beat, 0.45, 3, 1, 1, pick, { barre: 1, velocity: vel }),
      n(beat, 0.45, 2, 1, 1, pick, { barre: 1, velocity: vel })
    );
  }
  return out;
}

function jardinFmFullRing(): TabNote[] {
  return [
    n(0.0, 4.0, 6, 1, 1, 'down', { technique: 'letRing', barre: 1, velocity: 0.82 }),
    n(0.0, 4.0, 5, 3, 3, 'down', { technique: 'letRing', velocity: 0.78 }),
    n(0.0, 4.0, 4, 3, 4, 'down', { technique: 'letRing', velocity: 0.78 }),
    n(0.0, 4.0, 3, 1, 1, 'down', { technique: 'letRing', barre: 1, velocity: 0.76 }),
    n(0.0, 4.0, 2, 1, 1, 'down', { technique: 'letRing', barre: 1, velocity: 0.74 }),
    n(0.0, 4.0, 1, 1, 1, 'down', { technique: 'letRing', barre: 1, velocity: 0.72 }),
  ];
}

const EL_JARDIN_RHYTHM: Measure[] = [
  // M1–M4: Intro — soft Fm swells into percussive slap groove
  { index: 1, section: 'Intro — Stacked Triads', chord: 'Fm', notes: jardinFmFullRing() },
  { index: 2, chord: 'Fm', notes: jardinSlapFm() },
  { index: 3, chord: 'Fm', notes: jardinSlapFm() },
  { index: 4, chord: 'Fm', notes: jardinSlapFm() },
  // M5–M10: Verse 1 — Percussive Slap Groove (Fm → Bbm → C → Fm)
  { index: 5, section: 'Verse 1 — Slap Groove', chord: 'Fm', notes: jardinSlapFm() },
  { index: 6, chord: 'Fm', notes: jardinSlapFm() },
  { index: 7, chord: 'Bbm', notes: jardinSlapBbm() },
  { index: 8, chord: 'C', notes: jardinSlapC() },
  { index: 9, chord: 'Fm', notes: jardinSlapFm() },
  { index: 10, chord: 'Fm', notes: jardinSlapFm() },
  // M11–M16: Bridge / Part B — High Barre Bass-Slap (Bbm fret 6 → Fm → C fret 8 → Fm)
  { index: 11, section: 'Bridge / Part B', chord: 'Bbm', notes: jardinHighBarreSlap(6, 8, 8, 6, 1) },
  { index: 12, chord: 'Fm', notes: jardinSlapFm() },
  { index: 13, chord: 'C', notes: jardinHighBarreSlap(8, 10, 10, 9, 2) },
  { index: 14, chord: 'Fm', notes: jardinSlapFm() },
  { index: 15, chord: 'Bbm', notes: jardinHighBarreSlap(6, 8, 8, 6, 1) },
  { index: 16, chord: 'C', notes: jardinHighBarreSlap(8, 10, 10, 9, 2) },
  // M17–M20: Stacked Triads Reprise
  { index: 17, section: 'Theme Reprise', chord: 'Fm', notes: jardinFmStrum8ths() },
  { index: 18, chord: 'Fm', notes: jardinFmStrum8ths() },
  { index: 19, chord: 'Bbm', notes: jardinSlapBbm() },
  { index: 20, chord: 'C', notes: jardinSlapC() },
  // M21–M24: Outro — Driving Fm 8ths settling into full Fm barre 1-3-3-1-1-1
  { index: 21, section: 'Outro', chord: 'Fm', notes: jardinFmStrum8ths() },
  { index: 22, chord: 'Bbm', notes: jardinHighBarreSlap(6, 8, 8, 6, 1) },
  { index: 23, chord: 'C7', notes: jardinSlapC() },
  { index: 24, chord: 'Fm', notes: jardinFmFullRing() },
];

const EL_JARDIN_LEAD: Measure[] = [
  // M1–M4: Iconic Intro Stacked Triads (5/3/5 -> 6/5/6 -> 8/6/8 -> 6/5/6 -> 5/3/5)
  {
    index: 1,
    section: 'Intro — Stacked Triads',
    chord: 'Fm',
    notes: [
      ...jardinStackedTriad(0.0, 2.0, 5, 2, 3, 1, 5, 3, 0.8),
      ...jardinStackedTriad(2.0, 2.0, 6, 2, 5, 1, 6, 3, 0.84),
    ],
  },
  {
    index: 2,
    chord: 'Fm',
    notes: [
      ...jardinStackedTriad(0.0, 2.0, 8, 3, 6, 1, 8, 4, 0.86),
      ...jardinStackedTriad(2.0, 2.0, 6, 2, 5, 1, 6, 3, 0.82),
    ],
  },
  {
    index: 3,
    chord: 'Fm',
    notes: [
      ...jardinStackedTriad(0.0, 2.0, 5, 2, 3, 1, 5, 3, 0.8),
      ...jardinStackedTriad(2.0, 2.0, 6, 2, 5, 1, 6, 3, 0.82),
    ],
  },
  {
    index: 4,
    chord: 'Fm',
    notes: [
      ...jardinStackedTriad(0.0, 1.5, 8, 3, 6, 1, 8, 4, 0.86),
      ...jardinStackedTriad(1.5, 1.0, 6, 2, 5, 1, 6, 3, 0.8),
      ...jardinStackedTriad(2.5, 1.5, 5, 2, 3, 1, 5, 3, 0.78),
    ],
  },
  // M5–M10: Shimmering high tremolo/pulsing melody (D:15 <-> G:13, D:15 <-> G:15)
  { index: 5, section: 'Verse 1 — Slap Groove', chord: 'Fm', notes: jardinTremoloPulse(15, 3, 13, 1, 0.8) },
  { index: 6, chord: 'Fm', notes: jardinTremoloPulse(15, 3, 13, 1, 0.82) },
  { index: 7, chord: 'Bbm', notes: jardinTremoloPulse(15, 2, 15, 3, 0.84) },
  { index: 8, chord: 'C', notes: jardinTremoloPulse(15, 2, 15, 3, 0.82) },
  { index: 9, chord: 'Fm', notes: jardinTremoloPulse(15, 3, 13, 1, 0.8) },
  { index: 10, chord: 'Fm', notes: jardinTremoloPulse(15, 3, 13, 1, 0.78) },
  // M11–M16: Bridge / Part B climbing shimmer (D:15/G:15 -> D:17/G:15 -> D:18/G:17)
  { index: 11, section: 'Bridge / Part B', chord: 'Bbm', notes: jardinTremoloPulse(15, 2, 15, 3, 0.84) },
  { index: 12, chord: 'Fm', notes: jardinTremoloPulse(17, 3, 15, 1, 0.86) },
  { index: 13, chord: 'C', notes: jardinTremoloPulse(18, 4, 17, 2, 0.88) },
  { index: 14, chord: 'Fm', notes: jardinTremoloPulse(17, 3, 15, 1, 0.84) },
  { index: 15, chord: 'Bbm', notes: jardinTremoloPulse(15, 2, 15, 3, 0.84) },
  { index: 16, chord: 'C', notes: jardinTremoloPulse(18, 4, 17, 2, 0.86) },
  // M17–M20: Stacked Triads Reprise after Bridge
  {
    index: 17,
    section: 'Theme Reprise',
    chord: 'Fm',
    notes: [
      ...jardinStackedTriad(0.0, 2.0, 5, 2, 3, 1, 5, 3, 0.82),
      ...jardinStackedTriad(2.0, 2.0, 6, 2, 5, 1, 6, 3, 0.84),
    ],
  },
  {
    index: 18,
    chord: 'Fm',
    notes: [
      ...jardinStackedTriad(0.0, 2.0, 8, 3, 6, 1, 8, 4, 0.88),
      ...jardinStackedTriad(2.0, 2.0, 6, 2, 5, 1, 6, 3, 0.82),
    ],
  },
  {
    index: 19,
    chord: 'Bbm',
    notes: [
      ...jardinStackedTriad(0.0, 2.0, 8, 3, 6, 1, 8, 4, 0.84),
      ...jardinStackedTriad(2.0, 2.0, 6, 2, 5, 1, 6, 3, 0.8),
    ],
  },
  {
    index: 20,
    chord: 'C',
    notes: [
      ...jardinStackedTriad(0.0, 2.0, 5, 2, 3, 1, 5, 3, 0.8),
      n(2.5, 1.5, 3, 12, 1, 'i', { technique: 'slideUp', slideTo: 13, velocity: 0.8 }),
    ],
  },
  // M21–M24: Outro — high shimmer settling to warm G:13 + D:15 letRing
  { index: 21, section: 'Outro', chord: 'Fm', notes: jardinTremoloPulse(15, 3, 13, 1, 0.82) },
  { index: 22, chord: 'Bbm', notes: jardinTremoloPulse(17, 3, 15, 1, 0.8) },
  { index: 23, chord: 'C7', notes: jardinTremoloPulse(18, 4, 17, 2, 0.78) },
  {
    index: 24,
    chord: 'Fm',
    notes: [
      n(0.0, 4.0, 4, 15, 3, 'p', { technique: 'letRing', velocity: 0.78 }),
      n(0.0, 4.0, 3, 13, 1, 'i', { technique: 'letRing', velocity: 0.78 }),
    ],
  },
];

// ============================================================================
// TRACK 3: HIJOS DEL SOL (EXACT SONGSTERR — 24 MEASURES, A MINOR, 135 BPM)
// ============================================================================

const HIJOS_CHORDS: ChordDiagram[] = [
  {
    name: 'E7#9',
    frets: [-1, 7, 6, 7, 6, 0],
    fingers: [0, 3, 1, 4, 2, 0],
    baseFret: 6,
  },
  {
    name: 'Am',
    frets: [5, 7, 7, 5, 5, 5],
    fingers: [1, 3, 4, 1, 1, 1],
    barre: { fret: 5, fromString: 6, toString: 1 },
    baseFret: 5,
  },
  {
    name: 'Dm',
    frets: [-1, -1, 0, 2, 3, 1],
    fingers: [0, 0, 0, 2, 3, 1],
    baseFret: 1,
  },
  {
    name: 'G',
    frets: [3, 5, 5, 4, 3, 3],
    fingers: [1, 3, 4, 2, 1, 1],
    barre: { fret: 3, fromString: 6, toString: 1 },
    baseFret: 3,
  },
  {
    name: 'D/F#',
    frets: [2, 0, 0, 2, 3, 2],
    fingers: [1, 0, 0, 2, 4, 3],
    baseFret: 1,
  },
  {
    name: 'F',
    frets: [1, 3, 3, 2, 1, 1],
    fingers: [1, 3, 4, 2, 1, 1],
    barre: { fret: 1, fromString: 6, toString: 1 },
    baseFret: 1,
  },
  {
    name: 'E',
    frets: [0, 2, 2, 1, 0, 0],
    fingers: [0, 2, 3, 1, 0, 0],
    baseFret: 1,
  },
];

const HIJOS_SHAPES: Record<string, EspChordShape> = {
  Am: {
    full: [
      { s: 6, f: 5, fn: 1, b: 5 },
      { s: 5, f: 7, fn: 3 },
      { s: 4, f: 7, fn: 4 },
      { s: 3, f: 5, fn: 1, b: 5 },
      { s: 2, f: 5, fn: 1, b: 5 },
      { s: 1, f: 5, fn: 1, b: 5 },
    ],
    bass: { s: 6, f: 5, fn: 1, b: 5 },
    altBass: { s: 5, f: 7, fn: 3 },
    stab: [
      { s: 4, f: 7, fn: 4 },
      { s: 3, f: 5, fn: 1, b: 5 },
      { s: 2, f: 5, fn: 1, b: 5 },
    ],
    muteFret: 5,
    muteFinger: 1,
    barre: 5,
  },
  G: {
    full: [
      { s: 6, f: 3, fn: 1, b: 3 },
      { s: 5, f: 5, fn: 3 },
      { s: 4, f: 5, fn: 4 },
      { s: 3, f: 4, fn: 2 },
      { s: 2, f: 3, fn: 1, b: 3 },
      { s: 1, f: 3, fn: 1, b: 3 },
    ],
    bass: { s: 6, f: 3, fn: 1, b: 3 },
    altBass: { s: 5, f: 5, fn: 3 },
    stab: [
      { s: 4, f: 5, fn: 4 },
      { s: 3, f: 4, fn: 2 },
      { s: 2, f: 3, fn: 1, b: 3 },
    ],
    muteFret: 3,
    muteFinger: 1,
    barre: 3,
  },
  'D/F#': {
    full: [
      { s: 6, f: 2, fn: 1 },
      { s: 4, f: 0, fn: 0 },
      { s: 3, f: 2, fn: 2 },
      { s: 2, f: 3, fn: 4 },
      { s: 1, f: 2, fn: 3 },
    ],
    bass: { s: 6, f: 2, fn: 1 },
    altBass: { s: 4, f: 0, fn: 0 },
    stab: [
      { s: 3, f: 2, fn: 2 },
      { s: 2, f: 3, fn: 4 },
      { s: 1, f: 2, fn: 3 },
    ],
    muteFret: 2,
    muteFinger: 1,
  },
  F: ESP_SHAPES.F,
  E: {
    full: [
      { s: 6, f: 0, fn: 0 },
      { s: 5, f: 2, fn: 2 },
      { s: 4, f: 2, fn: 3 },
      { s: 3, f: 1, fn: 1 },
      { s: 2, f: 0, fn: 0 },
      { s: 1, f: 0, fn: 0 },
    ],
    bass: { s: 6, f: 0, fn: 0 },
    altBass: { s: 5, f: 2, fn: 2 },
    stab: [
      { s: 4, f: 2, fn: 3 },
      { s: 3, f: 1, fn: 1 },
      { s: 2, f: 0, fn: 0 },
    ],
    muteFret: 2,
    muteFinger: 1,
  },
};

function hijosGrooveBar(shape: EspChordShape): TabNote[] {
  const [t1, t2, t3] = shape.stab;
  return [
    n(0.0, 1.0, shape.bass.s, shape.bass.f, shape.bass.fn, 'down', {
      technique: 'letRing',
      barre: shape.bass.b,
      velocity: 0.84,
    }),
    n(1.0, 0.5, t1.s, t1.f, t1.fn, 'up', { barre: t1.b, velocity: 0.74 }),
    n(1.0, 0.5, t2.s, t2.f, t2.fn, 'up', { barre: t2.b, velocity: 0.76 }),
    n(1.0, 0.5, t3.s, t3.f, t3.fn, 'up', { barre: t3.b, velocity: 0.76 }),
    n(1.5, 0.4, t1.s, shape.muteFret, shape.muteFinger, 'down', { technique: 'muted', barre: shape.barre, velocity: 0.56 }),
    n(1.5, 0.4, t2.s, shape.muteFret, shape.muteFinger, 'down', { technique: 'muted', barre: shape.barre, velocity: 0.56 }),
    n(2.0, 0.5, shape.altBass.s, shape.altBass.f, shape.altBass.fn, 'down', {
      technique: 'palmMute',
      barre: shape.altBass.b,
      velocity: 0.78,
    }),
    n(2.5, 0.5, t1.s, t1.f, t1.fn, 'up', { barre: t1.b, velocity: 0.74 }),
    n(2.5, 0.5, t2.s, t2.f, t2.fn, 'up', { barre: t2.b, velocity: 0.76 }),
    n(2.5, 0.5, t3.s, t3.f, t3.fn, 'up', { barre: t3.b, velocity: 0.76 }),
    n(3.0, 0.4, t1.s, shape.muteFret, shape.muteFinger, 'down', { technique: 'muted', barre: shape.barre, velocity: 0.56 }),
    n(3.0, 0.4, t2.s, shape.muteFret, shape.muteFinger, 'down', { technique: 'muted', barre: shape.barre, velocity: 0.56 }),
    n(3.5, 0.5, shape.bass.s, shape.bass.f, shape.bass.fn, 'up', { barre: shape.bass.b, velocity: 0.72 }),
  ];
}

function hijosClimbingTurnaround(): TabNote[] {
  // Iconic climbing F (E:1) -> G (E:3) -> G# (E:4) into Am (E:5)
  return [
    n(0.0, 0.9, 6, 1, 1, 'down', { barre: 1, velocity: 0.84 }),
    n(0.0, 0.9, 4, 3, 4, 'down', { velocity: 0.76 }),
    n(0.0, 0.9, 3, 2, 2, 'down', { velocity: 0.78 }),
    n(1.0, 0.9, 6, 3, 1, 'down', { barre: 3, velocity: 0.86 }),
    n(1.0, 0.9, 4, 5, 4, 'down', { velocity: 0.78 }),
    n(1.0, 0.9, 3, 4, 2, 'down', { velocity: 0.8 }),
    n(2.0, 1.0, 6, 4, 1, 'down', { barre: 4, velocity: 0.86 }),
    n(2.0, 1.0, 4, 6, 4, 'down', { velocity: 0.78 }),
    n(2.0, 1.0, 3, 5, 2, 'down', { velocity: 0.8 }),
    n(3.0, 1.0, 6, 4, 1, 'down', { technique: 'slideUp', slideTo: 5, barre: 4, velocity: 0.84 }),
  ];
}

const HIJOS_RHYTHM: Measure[] = [
  // M1–M4: Intro (E7#9 shimmer -> open Am arpeggio -> Dm walkup -> G into Am barre)
  {
    index: 1,
    section: 'Intro',
    chord: 'E7#9',
    notes: [
      n(0.0, 3.5, 5, 7, 3, 'down', { technique: 'letRing', velocity: 0.82 }),
      n(0.0, 3.5, 4, 6, 1, 'down', { technique: 'letRing', velocity: 0.78 }),
      n(0.0, 3.5, 3, 7, 4, 'down', { technique: 'letRing', velocity: 0.78 }),
      n(0.0, 3.5, 2, 6, 2, 'down', { technique: 'letRing', velocity: 0.76 }),
      n(0.0, 3.5, 1, 0, 0, 'down', { technique: 'letRing', velocity: 0.74 }),
    ],
  },
  {
    index: 2,
    chord: 'Am',
    notes: [
      n(0.0, 0.5, 5, 0, 0, 'down', { technique: 'letRing', velocity: 0.8 }),
      n(0.5, 0.5, 3, 2, 2, 'down', { velocity: 0.72 }),
      n(1.0, 0.5, 2, 1, 1, 'down', { velocity: 0.74 }),
      n(1.5, 0.5, 2, 0, 0, 'up', { velocity: 0.7 }),
      n(2.0, 0.5, 1, 0, 0, 'up', { velocity: 0.76 }),
      n(2.5, 0.5, 2, 0, 0, 'up', { velocity: 0.7 }),
      n(3.0, 0.5, 2, 1, 1, 'down', { velocity: 0.74 }),
      n(3.5, 0.5, 3, 2, 2, 'up', { velocity: 0.72 }),
    ],
  },
  {
    index: 3,
    chord: 'Dm',
    notes: [
      n(0.0, 0.5, 4, 0, 0, 'down', { technique: 'letRing', velocity: 0.8 }),
      n(0.5, 0.5, 3, 2, 2, 'down', { velocity: 0.74 }),
      n(1.0, 0.5, 2, 3, 3, 'down', { velocity: 0.76 }),
      n(1.5, 0.5, 1, 0, 0, 'up', { velocity: 0.74 }),
      n(2.0, 1.0, 1, 1, 1, 'down', { technique: 'letRing', velocity: 0.8 }),
      n(3.0, 0.5, 2, 3, 3, 'up', { velocity: 0.72 }),
      n(3.5, 0.5, 3, 2, 2, 'up', { velocity: 0.7 }),
    ],
  },
  {
    index: 4,
    chord: 'G',
    notes: [
      n(0.0, 1.5, 6, 3, 1, 'down', { technique: 'letRing', barre: 3, velocity: 0.82 }),
      n(0.0, 1.5, 4, 5, 4, 'down', { technique: 'letRing', velocity: 0.76 }),
      n(0.0, 1.5, 3, 4, 2, 'down', { technique: 'letRing', velocity: 0.78 }),
      n(2.0, 1.0, 6, 3, 1, 'down', { barre: 3, velocity: 0.78 }),
      n(3.0, 1.0, 6, 4, 1, 'down', { technique: 'slideUp', slideTo: 5, velocity: 0.8 }),
    ],
  },
  // M5–M10: Main Groove A (Am → G → D/F# → F → E → Am)
  { index: 5, section: 'Main Groove A', chord: 'Am', notes: hijosGrooveBar(HIJOS_SHAPES.Am) },
  { index: 6, chord: 'G', notes: hijosGrooveBar(HIJOS_SHAPES.G) },
  { index: 7, chord: 'D/F#', notes: hijosGrooveBar(HIJOS_SHAPES['D/F#']) },
  { index: 8, chord: 'F', notes: hijosGrooveBar(HIJOS_SHAPES.F) },
  { index: 9, chord: 'E', notes: hijosGrooveBar(HIJOS_SHAPES.E) },
  { index: 10, chord: 'Am', notes: hijosGrooveBar(HIJOS_SHAPES.Am) },
  // M11–M16: Middle-Neck Theme B
  { index: 11, section: 'Theme B (Middle-Neck)', chord: 'Am', notes: hijosGrooveBar(HIJOS_SHAPES.Am) },
  { index: 12, chord: 'G', notes: hijosGrooveBar(HIJOS_SHAPES.G) },
  { index: 13, chord: 'D/F#', notes: hijosGrooveBar(HIJOS_SHAPES['D/F#']) },
  { index: 14, chord: 'F', notes: hijosGrooveBar(HIJOS_SHAPES.F) },
  { index: 15, chord: 'E', notes: hijosClimbingTurnaround() },
  { index: 16, chord: 'Am', notes: hijosGrooveBar(HIJOS_SHAPES.Am) },
  // M17–M22: Climax Solo
  { index: 17, section: 'Climax Solo', chord: 'Am', notes: hijosGrooveBar(HIJOS_SHAPES.Am) },
  { index: 18, chord: 'G', notes: hijosGrooveBar(HIJOS_SHAPES.G) },
  { index: 19, chord: 'D/F#', notes: hijosGrooveBar(HIJOS_SHAPES['D/F#']) },
  { index: 20, chord: 'F', notes: hijosClimbingTurnaround() },
  { index: 21, chord: 'E', notes: hijosGrooveBar(HIJOS_SHAPES.E) },
  { index: 22, chord: 'Am', notes: hijosGrooveBar(HIJOS_SHAPES.Am) },
  // M23–M24: Outro resolving to warm open Am
  {
    index: 23,
    section: 'Outro',
    chord: 'E',
    notes: [
      n(0.0, 2.0, 6, 0, 0, 'down', { technique: 'letRing', velocity: 0.8 }),
      n(0.0, 2.0, 4, 2, 3, 'down', { technique: 'letRing', velocity: 0.74 }),
      n(0.0, 2.0, 3, 1, 1, 'down', { technique: 'letRing', velocity: 0.76 }),
      n(2.0, 2.0, 2, 0, 0, 'up', { technique: 'letRing', velocity: 0.72 }),
    ],
  },
  {
    index: 24,
    chord: 'Am',
    notes: [
      n(0.0, 4.0, 5, 0, 0, 'down', { technique: 'letRing', velocity: 0.82 }),
      n(0.0, 4.0, 4, 2, 2, 'down', { technique: 'letRing', velocity: 0.78 }),
      n(0.0, 4.0, 3, 2, 3, 'down', { technique: 'letRing', velocity: 0.78 }),
      n(0.0, 4.0, 2, 1, 1, 'down', { technique: 'letRing', velocity: 0.76 }),
      n(0.0, 4.0, 1, 0, 0, 'down', { technique: 'letRing', velocity: 0.74 }),
    ],
  },
];

const HIJOS_LEAD: Measure[] = [
  // M1–M4: Intro
  {
    index: 1,
    section: 'Intro',
    chord: 'E7#9',
    notes: [
      n(2.5, 1.5, 1, 12, 4, 'down', { technique: 'harmonic', velocity: 0.84 }), // <12> E5 harmonic accent
    ],
  },
  {
    index: 2,
    chord: 'Am',
    notes: [
      n(0.0, 1.5, 1, 5, 1, 'down', { technique: 'vibrato', velocity: 0.76 }),
      n(2.0, 2.0, 2, 5, 1, 'down', { technique: 'letRing', velocity: 0.72 }),
    ],
  },
  {
    index: 3,
    chord: 'Dm',
    notes: [
      n(0.0, 1.0, 2, 6, 2, 'down', { velocity: 0.78 }),
      n(1.0, 1.0, 1, 5, 1, 'up', { velocity: 0.78 }),
      n(2.0, 2.0, 1, 8, 4, 'down', { technique: 'vibrato', velocity: 0.82 }),
    ],
  },
  {
    index: 4,
    chord: 'G',
    notes: [
      n(0.0, 1.5, 1, 7, 2, 'down', { technique: 'vibrato', velocity: 0.82 }),
      n(2.0, 1.0, 2, 8, 3, 'down', { velocity: 0.78 }),
      n(3.0, 1.0, 2, 10, 4, 'down', { velocity: 0.82 }),
    ],
  },
  // M5–M10: Main Groove A (Exact Songsterr soaring melody)
  {
    index: 5,
    section: 'Main Groove A',
    chord: 'Am',
    notes: [
      n(0.0, 1.0, 2, 10, 3, 'down', { technique: 'vibrato', velocity: 0.86 }), // B:10
      n(1.0, 1.0, 2, 8, 1, 'up', { velocity: 0.82 }), // B:8
      n(2.0, 1.0, 3, 7, 1, 'down', { velocity: 0.8 }), // G:7
      n(3.0, 1.0, 3, 9, 3, 'down', { velocity: 0.82 }), // G:9
    ],
  },
  {
    index: 6,
    chord: 'G',
    notes: [
      n(0.0, 1.5, 2, 12, 3, 'down', { technique: 'vibrato', velocity: 0.88 }), // B:12
      n(2.0, 1.0, 1, 12, 3, 'down', { velocity: 0.88 }), // e:12
      n(3.0, 1.0, 1, 10, 1, 'up', { velocity: 0.84 }), // e:10
    ],
  },
  {
    index: 7,
    chord: 'D/F#',
    notes: [
      n(0.0, 1.0, 1, 5, 3, 'down', { velocity: 0.84 }), // e:5
      n(1.0, 1.0, 1, 3, 1, 'up', { velocity: 0.8 }), // e:3
      n(2.0, 1.0, 2, 3, 1, 'down', { velocity: 0.8 }), // B:3
      n(3.0, 1.0, 1, 2, 1, 'down', { technique: 'vibrato', velocity: 0.84 }), // e:2
    ],
  },
  {
    index: 8,
    chord: 'F',
    notes: [
      n(0.0, 1.0, 2, 5, 3, 'down', { velocity: 0.84 }), // B:5
      n(1.0, 0.5, 2, 1, 1, 'down', { technique: 'hammerOn', velocity: 0.8 }), // B:1
      n(1.5, 0.5, 2, 3, 3, 'up', { technique: 'pullOff', velocity: 0.78 }), // B:3
      n(2.0, 0.5, 2, 1, 1, 'down', { technique: 'pullOff', velocity: 0.76 }), // B:1
      n(2.5, 1.5, 2, 0, 0, 'up', { technique: 'letRing', velocity: 0.78 }), // B:0
    ],
  },
  {
    index: 9,
    chord: 'E',
    notes: [
      n(0.0, 1.5, 1, 0, 0, 'down', { technique: 'letRing', velocity: 0.82 }), // e:0
      n(2.0, 1.0, 1, 7, 1, 'down', { velocity: 0.84 }), // e:7
      n(3.0, 1.0, 1, 8, 2, 'up', { velocity: 0.86 }), // e:8
    ],
  },
  {
    index: 10,
    chord: 'Am',
    notes: [
      n(0.0, 1.5, 1, 10, 4, 'down', { technique: 'vibrato', velocity: 0.88 }), // e:10
      n(2.0, 1.0, 1, 8, 2, 'up', { velocity: 0.82 }),
      n(3.0, 1.0, 1, 5, 1, 'down', { technique: 'vibrato', velocity: 0.82 }),
    ],
  },
  // M11–M16: Middle-Neck Theme B (G:7-9-7-5 D:7 phrases)
  {
    index: 11,
    section: 'Theme B (Middle-Neck)',
    chord: 'Am',
    notes: [
      n(0.0, 0.5, 3, 7, 3, 'down', { velocity: 0.82 }), // G:7
      n(0.5, 0.5, 3, 9, 4, 'up', { technique: 'hammerOn', velocity: 0.84 }), // G:9
      n(1.0, 0.5, 3, 7, 3, 'down', { technique: 'pullOff', velocity: 0.8 }), // G:7
      n(1.5, 0.5, 3, 5, 1, 'up', { velocity: 0.78 }), // G:5
      n(2.0, 2.0, 4, 7, 3, 'down', { technique: 'vibrato', velocity: 0.84 }), // D:7
    ],
  },
  {
    index: 12,
    chord: 'G',
    notes: [
      n(0.0, 1.0, 3, 7, 2, 'down', { velocity: 0.84 }),
      n(1.0, 0.5, 3, 9, 4, 'up', { velocity: 0.82 }),
      n(1.5, 0.5, 2, 8, 3, 'down', { velocity: 0.84 }),
      n(2.0, 2.0, 3, 7, 2, 'down', { technique: 'vibrato', velocity: 0.82 }),
    ],
  },
  {
    index: 13,
    chord: 'D/F#',
    notes: [
      n(0.0, 1.0, 3, 7, 2, 'down', { technique: 'vibrato', velocity: 0.84 }),
      n(1.5, 0.5, 2, 7, 3, 'up', { velocity: 0.82 }),
      n(2.0, 2.0, 3, 7, 2, 'down', { technique: 'slideDown', slideTo: 5, velocity: 0.8 }),
    ],
  },
  {
    index: 14,
    chord: 'F',
    notes: [
      n(0.0, 1.0, 3, 5, 1, 'down', { velocity: 0.82 }),
      n(1.0, 1.0, 2, 6, 2, 'up', { velocity: 0.84 }),
      n(2.0, 2.0, 1, 5, 1, 'down', { technique: 'vibrato', velocity: 0.86 }),
    ],
  },
  {
    index: 15,
    chord: 'E',
    notes: [
      n(0.0, 1.0, 3, 9, 3, 'down', { velocity: 0.84 }),
      n(1.0, 1.0, 2, 9, 3, 'up', { velocity: 0.84 }), // G#4
      n(2.0, 1.0, 1, 7, 1, 'down', { velocity: 0.86 }),
      n(3.0, 1.0, 1, 10, 4, 'down', { technique: 'slideUp', slideTo: 12, velocity: 0.88 }),
    ],
  },
  {
    index: 16,
    chord: 'Am',
    notes: [
      n(0.0, 2.0, 1, 12, 4, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(2.5, 0.5, 2, 10, 2, 'down', { velocity: 0.8 }),
      n(3.0, 1.0, 2, 12, 4, 'up', { velocity: 0.84 }),
    ],
  },
  // M17–M22: Climax Solo (High B:12-13-15-13-12)
  {
    index: 17,
    section: 'Climax Solo',
    chord: 'Am',
    notes: [
      n(0.0, 0.5, 2, 12, 1, 'down', { velocity: 0.88 }), // B:12
      n(0.5, 0.5, 2, 13, 2, 'up', { velocity: 0.88 }), // B:13
      n(1.0, 1.0, 2, 15, 4, 'down', { technique: 'vibrato', velocity: 0.92 }), // B:15
      n(2.0, 1.0, 2, 13, 2, 'up', { velocity: 0.86 }), // B:13
      n(3.0, 1.0, 2, 12, 1, 'down', { technique: 'vibrato', velocity: 0.86 }), // B:12
    ],
  },
  {
    index: 18,
    chord: 'G',
    notes: [
      n(0.0, 1.0, 2, 15, 4, 'down', { technique: 'vibrato', velocity: 0.9 }),
      n(1.0, 1.0, 2, 12, 1, 'up', { velocity: 0.84 }),
      n(2.0, 2.0, 1, 10, 1, 'down', { technique: 'vibrato', velocity: 0.86 }),
    ],
  },
  {
    index: 19,
    chord: 'D/F#',
    notes: [
      n(0.0, 1.0, 1, 10, 3, 'down', { velocity: 0.86 }),
      n(1.0, 1.0, 1, 14, 4, 'up', { technique: 'vibrato', velocity: 0.88 }), // F#5
      n(2.0, 2.0, 1, 10, 1, 'down', { technique: 'slideDown', slideTo: 8, velocity: 0.84 }),
    ],
  },
  {
    index: 20,
    chord: 'F',
    notes: [
      n(0.0, 1.0, 1, 8, 1, 'down', { technique: 'vibrato', velocity: 0.86 }),
      n(1.0, 1.0, 1, 10, 3, 'up', { velocity: 0.84 }),
      n(2.0, 2.0, 1, 12, 4, 'down', { technique: 'vibrato', velocity: 0.88 }),
    ],
  },
  {
    index: 21,
    chord: 'E',
    notes: [
      n(0.0, 1.0, 1, 12, 4, 'down', { velocity: 0.86 }),
      n(1.0, 1.0, 2, 12, 3, 'up', { velocity: 0.84 }),
      n(2.0, 2.0, 2, 9, 1, 'down', { technique: 'vibrato', velocity: 0.86 }), // G#4
    ],
  },
  {
    index: 22,
    chord: 'Am',
    notes: [
      n(0.0, 1.5, 2, 10, 2, 'down', { technique: 'vibrato', velocity: 0.86 }),
      n(2.0, 1.0, 2, 8, 1, 'up', { velocity: 0.8 }),
      n(3.0, 1.0, 3, 9, 3, 'down', { velocity: 0.8 }),
    ],
  },
  // M23–M24: Outro resolving to open Am
  {
    index: 23,
    section: 'Outro',
    chord: 'E',
    notes: [
      n(0.0, 1.5, 2, 5, 2, 'down', { technique: 'vibrato', velocity: 0.8 }),
      n(2.0, 2.0, 3, 1, 1, 'down', { technique: 'vibrato', velocity: 0.78 }), // G#3
    ],
  },
  {
    index: 24,
    chord: 'Am',
    notes: [
      n(0.0, 4.0, 3, 2, 2, 'down', { technique: 'letRing', velocity: 0.78 }),
      n(0.0, 4.0, 2, 1, 1, 'down', { technique: 'letRing', velocity: 0.78 }),
      n(0.0, 4.0, 1, 0, 0, 'down', { technique: 'letRing', velocity: 0.76 }),
    ],
  },
];

// ============================================================================
// TRACK 4: EL MAR (EXACT SONGSTERR CONCERT PITCH — 24 MEASURES, C# MINOR, 90 BPM)
// ============================================================================

const EL_MAR_CHORDS: ChordDiagram[] = [
  {
    name: 'C#m',
    frets: [-1, 4, 6, 6, 5, 4],
    fingers: [0, 1, 3, 4, 2, 1],
    barre: { fret: 4, fromString: 5, toString: 1 },
    baseFret: 4,
  },
  {
    name: 'F#m',
    frets: [2, 4, 4, 2, 2, 2],
    fingers: [1, 3, 4, 1, 1, 1],
    barre: { fret: 2, fromString: 6, toString: 1 },
    baseFret: 2,
  },
  {
    name: 'B',
    frets: [-1, 2, 4, 4, 4, 2],
    fingers: [0, 1, 2, 3, 4, 1],
    barre: { fret: 2, fromString: 5, toString: 1 },
    baseFret: 2,
  },
  {
    name: 'G#',
    frets: [4, 6, 6, 5, 4, 4],
    fingers: [1, 3, 4, 2, 1, 1],
    barre: { fret: 4, fromString: 6, toString: 1 },
    baseFret: 4,
  },
  {
    name: 'A',
    frets: [5, 7, 7, 6, 5, 5],
    fingers: [1, 3, 4, 2, 1, 1],
    barre: { fret: 5, fromString: 6, toString: 1 },
    baseFret: 5,
  },
];

const MAR_SHAPES: Record<string, EspChordShape> = {
  'C#m': {
    full: [
      { s: 5, f: 4, fn: 1, b: 4 },
      { s: 4, f: 6, fn: 3 },
      { s: 3, f: 6, fn: 4 },
      { s: 2, f: 5, fn: 2 },
      { s: 1, f: 4, fn: 1, b: 4 },
    ],
    bass: { s: 5, f: 4, fn: 1, b: 4 },
    altBass: { s: 4, f: 6, fn: 3 },
    stab: [
      { s: 4, f: 6, fn: 3 },
      { s: 3, f: 6, fn: 4 },
      { s: 2, f: 5, fn: 2 },
    ],
    muteFret: 4,
    muteFinger: 1,
    barre: 4,
  },
  'F#m': {
    full: [
      { s: 6, f: 2, fn: 1, b: 2 },
      { s: 5, f: 4, fn: 3 },
      { s: 4, f: 4, fn: 4 },
      { s: 3, f: 2, fn: 1, b: 2 },
      { s: 2, f: 2, fn: 1, b: 2 },
      { s: 1, f: 2, fn: 1, b: 2 },
    ],
    bass: { s: 6, f: 2, fn: 1, b: 2 },
    altBass: { s: 5, f: 4, fn: 3 },
    stab: [
      { s: 4, f: 4, fn: 4 },
      { s: 3, f: 2, fn: 1, b: 2 },
      { s: 2, f: 2, fn: 1, b: 2 },
    ],
    muteFret: 2,
    muteFinger: 1,
    barre: 2,
  },
  B: {
    full: [
      { s: 5, f: 2, fn: 1, b: 2 },
      { s: 4, f: 4, fn: 2 },
      { s: 3, f: 4, fn: 3 },
      { s: 2, f: 4, fn: 4 },
      { s: 1, f: 2, fn: 1, b: 2 },
    ],
    bass: { s: 5, f: 2, fn: 1, b: 2 },
    altBass: { s: 4, f: 4, fn: 2 },
    stab: [
      { s: 4, f: 4, fn: 2 },
      { s: 3, f: 4, fn: 3 },
      { s: 2, f: 4, fn: 4 },
    ],
    muteFret: 2,
    muteFinger: 1,
    barre: 2,
  },
  'G#': {
    full: [
      { s: 6, f: 4, fn: 1, b: 4 },
      { s: 5, f: 6, fn: 3 },
      { s: 4, f: 6, fn: 4 },
      { s: 3, f: 5, fn: 2 },
      { s: 2, f: 4, fn: 1, b: 4 },
      { s: 1, f: 4, fn: 1, b: 4 },
    ],
    bass: { s: 6, f: 4, fn: 1, b: 4 },
    altBass: { s: 5, f: 6, fn: 3 },
    stab: [
      { s: 4, f: 6, fn: 4 },
      { s: 3, f: 5, fn: 2 },
      { s: 2, f: 4, fn: 1, b: 4 },
    ],
    muteFret: 4,
    muteFinger: 1,
    barre: 4,
  },
  A: {
    full: [
      { s: 6, f: 5, fn: 1, b: 5 },
      { s: 5, f: 7, fn: 3 },
      { s: 4, f: 7, fn: 4 },
      { s: 3, f: 6, fn: 2 },
      { s: 2, f: 5, fn: 1, b: 5 },
      { s: 1, f: 5, fn: 1, b: 5 },
    ],
    bass: { s: 6, f: 5, fn: 1, b: 5 },
    altBass: { s: 5, f: 7, fn: 3 },
    stab: [
      { s: 4, f: 7, fn: 4 },
      { s: 3, f: 6, fn: 2 },
      { s: 2, f: 5, fn: 1, b: 5 },
    ],
    muteFret: 5,
    muteFinger: 1,
    barre: 5,
  },
};

function marTidalSway(shape: EspChordShape, gentle = false): TabNote[] {
  const [t1, t2, t3] = shape.stab;
  const v = gentle ? 0.9 : 1.0;
  return [
    n(0.0, 1.0, shape.bass.s, shape.bass.f, shape.bass.fn, 'down', {
      technique: 'letRing',
      barre: shape.bass.b,
      velocity: 0.8 * v,
    }),
    n(1.0, 0.5, t1.s, t1.f, t1.fn, 'up', { barre: t1.b, velocity: 0.7 * v }),
    n(1.0, 0.5, t2.s, t2.f, t2.fn, 'up', { barre: t2.b, velocity: 0.72 * v }),
    n(1.0, 0.5, t3.s, t3.f, t3.fn, 'up', { barre: t3.b, velocity: 0.72 * v }),
    n(1.5, 0.4, t2.s, shape.muteFret, shape.muteFinger, 'down', {
      technique: 'muted',
      barre: shape.barre,
      velocity: 0.52,
    }),
    n(2.0, 1.0, shape.altBass.s, shape.altBass.f, shape.altBass.fn, 'down', {
      technique: 'letRing',
      barre: shape.altBass.b,
      velocity: 0.74 * v,
    }),
    n(3.0, 0.5, t1.s, t1.f, t1.fn, 'down', { barre: t1.b, velocity: 0.7 * v }),
    n(3.0, 0.5, t2.s, t2.f, t2.fn, 'down', { barre: t2.b, velocity: 0.72 * v }),
    n(3.0, 0.5, t3.s, t3.f, t3.fn, 'down', { barre: t3.b, velocity: 0.72 * v }),
    n(3.5, 0.4, t2.s, shape.muteFret, shape.muteFinger, 'up', {
      technique: 'muted',
      barre: shape.barre,
      velocity: 0.5,
    }),
  ];
}

const EL_MAR_FORM: Array<{ chord: string; section?: string; mode: 'gentle' | 'sway' | 'ring' }> = [
  { chord: 'C#m', section: 'Intro — Tidal Sway', mode: 'gentle' },
  { chord: 'F#m', mode: 'gentle' },
  { chord: 'B', mode: 'gentle' },
  { chord: 'G#', mode: 'gentle' },
  { chord: 'C#m', section: 'Chorus', mode: 'sway' },
  { chord: 'F#m', mode: 'sway' },
  { chord: 'B', mode: 'sway' },
  { chord: 'G#', mode: 'sway' },
  { chord: 'C#m', mode: 'sway' },
  { chord: 'C#m', mode: 'gentle' },
  { chord: 'C#m', section: 'Verse — Wave Arpeggios', mode: 'gentle' },
  { chord: 'A', mode: 'gentle' },
  { chord: 'G#', mode: 'gentle' },
  { chord: 'C#m', mode: 'gentle' },
  { chord: 'F#m', mode: 'gentle' },
  { chord: 'G#', mode: 'gentle' },
  { chord: 'C#m', section: 'Chorus Reprise', mode: 'sway' },
  { chord: 'F#m', mode: 'sway' },
  { chord: 'B', mode: 'sway' },
  { chord: 'G#', mode: 'sway' },
  { chord: 'F#m', mode: 'sway' },
  { chord: 'G#', mode: 'sway' },
  { chord: 'C#m', section: 'Outro', mode: 'gentle' },
  { chord: 'C#m', mode: 'ring' },
];

const EL_MAR_RHYTHM: Measure[] = EL_MAR_FORM.map((bar, idx) => ({
  index: idx + 1,
  ...(bar.section ? { section: bar.section } : {}),
  chord: bar.chord,
  notes: bar.mode === 'ring' ? espSwell(MAR_SHAPES[bar.chord]) : marTidalSway(MAR_SHAPES[bar.chord], bar.mode === 'gentle'),
}));

const EL_MAR_LEAD: Measure[] = [
  // M1–M4: Intro — Tidal Sway
  {
    index: 1,
    section: 'Intro — Tidal Sway',
    chord: 'C#m',
    notes: [n(2.0, 2.0, 3, 6, 1, 'down', { technique: 'letRing', velocity: 0.68 })],
  },
  {
    index: 2,
    chord: 'F#m',
    notes: [
      n(0.0, 2.0, 3, 6, 1, 'down', { technique: 'vibrato', velocity: 0.72 }),
      n(2.0, 2.0, 3, 8, 3, 'down', { technique: 'letRing', velocity: 0.74 }),
    ],
  },
  {
    index: 3,
    chord: 'B',
    notes: [
      n(0.0, 2.0, 3, 8, 3, 'down', { technique: 'vibrato', velocity: 0.76 }),
      n(2.0, 2.0, 3, 9, 4, 'down', { technique: 'letRing', velocity: 0.76 }),
    ],
  },
  {
    index: 4,
    chord: 'G#',
    notes: [
      n(0.0, 1.5, 3, 8, 3, 'down', { technique: 'vibrato', velocity: 0.78 }),
      n(2.0, 1.0, 4, 6, 1, 'down', { velocity: 0.74 }),
      n(3.0, 1.0, 3, 6, 1, 'down', { velocity: 0.78 }),
    ],
  },
  // M5–M10: Chorus (Exact Songsterr notes!)
  {
    index: 5,
    section: 'Chorus',
    chord: 'C#m',
    notes: [
      n(0.0, 1.0, 4, 6, 1, 'down', { velocity: 0.82 }), // D:6
      n(1.0, 1.0, 3, 6, 1, 'down', { velocity: 0.82 }), // G:6
      n(2.0, 1.0, 3, 6, 1, 'down', { technique: 'slideUp', slideTo: 8, velocity: 0.84 }), // G:6/8
      n(3.0, 1.0, 3, 8, 3, 'down', { technique: 'slideUp', slideTo: 9, velocity: 0.86 }), // G:8/9
    ],
  },
  {
    index: 6,
    chord: 'F#m',
    notes: [
      n(0.0, 1.0, 3, 8, 3, 'down', { velocity: 0.84 }), // G:8
      n(1.0, 1.0, 3, 6, 1, 'up', { velocity: 0.8 }), // G:6
      n(2.0, 1.0, 3, 8, 3, 'down', { technique: 'vibrato', velocity: 0.84 }), // G:8
      n(3.0, 1.0, 3, 9, 4, 'up', { velocity: 0.84 }), // G:9
    ],
  },
  {
    index: 7,
    chord: 'B',
    notes: [
      n(0.0, 0.5, 3, 8, 2, 'down', { velocity: 0.82 }), // G:8
      n(0.5, 0.5, 3, 9, 3, 'up', { velocity: 0.84 }), // G:9
      n(1.0, 1.0, 2, 7, 1, 'down', { technique: 'vibrato', velocity: 0.86 }), // B:7
      n(2.0, 1.0, 3, 9, 3, 'down', { velocity: 0.84 }), // G:9
      n(3.0, 1.0, 3, 11, 4, 'down', { technique: 'vibrato', velocity: 0.88 }), // G:11
    ],
  },
  {
    index: 8,
    chord: 'G#',
    notes: [
      n(0.0, 0.5, 2, 9, 1, 'down', { velocity: 0.86 }), // B:9
      n(0.5, 1.0, 2, 10, 2, 'up', { technique: 'vibrato', velocity: 0.88 }), // B:10
      n(1.5, 0.5, 2, 9, 1, 'down', { velocity: 0.84 }), // B:9
      n(2.0, 1.0, 3, 11, 3, 'down', { velocity: 0.84 }), // G:11
      n(3.0, 1.0, 3, 9, 1, 'down', { technique: 'vibrato', velocity: 0.84 }), // G:9
    ],
  },
  {
    index: 9,
    chord: 'C#m',
    notes: [
      n(0.0, 1.0, 3, 8, 3, 'down', { velocity: 0.82 }),
      n(1.0, 1.0, 3, 9, 4, 'up', { velocity: 0.82 }),
      n(2.0, 2.0, 3, 6, 1, 'down', { technique: 'vibrato', velocity: 0.82 }), // G:6
    ],
  },
  {
    index: 10,
    chord: 'C#m',
    notes: [
      n(0.0, 2.0, 3, 6, 1, 'down', { technique: 'letRing', velocity: 0.78 }),
      n(2.0, 2.0, 3, 6, 1, 'down', { technique: 'slideUp', slideTo: 10, velocity: 0.78 }),
    ],
  },
  // M11–M16: Verse — Shimmering let-ring rolling wave arpeggios
  {
    index: 11,
    section: 'Verse — Wave Arpeggios',
    chord: 'C#m',
    notes: [
      n(0.0, 1.0, 3, 10, 3, 'down', { technique: 'letRing', velocity: 0.8 }), // G:10
      n(0.5, 1.0, 1, 9, 1, 'up', { technique: 'letRing', velocity: 0.82 }), // e:9
      n(1.0, 1.0, 2, 9, 2, 'down', { technique: 'letRing', velocity: 0.8 }), // B:9
      n(1.5, 0.5, 1, 10, 4, 'up', { velocity: 0.82 }), // e:10 passing tone
      n(2.0, 1.0, 1, 9, 1, 'down', { technique: 'letRing', velocity: 0.8 }), // e:9
      n(2.5, 1.0, 2, 9, 2, 'up', { technique: 'letRing', velocity: 0.78 }), // B:9
      n(3.0, 1.0, 3, 10, 3, 'down', { technique: 'letRing', velocity: 0.76 }), // G:10
    ],
  },
  {
    index: 12,
    chord: 'A',
    notes: [
      n(0.0, 1.0, 3, 6, 2, 'down', { technique: 'letRing', velocity: 0.8 }), // G:6
      n(0.5, 1.0, 1, 5, 1, 'up', { technique: 'letRing', velocity: 0.82 }), // e:5
      n(1.0, 1.0, 2, 7, 3, 'down', { technique: 'letRing', velocity: 0.8 }), // B:7
      n(1.5, 0.5, 1, 7, 4, 'up', { velocity: 0.82 }), // e:7 passing tone
      n(2.0, 1.0, 1, 5, 1, 'down', { technique: 'letRing', velocity: 0.8 }), // e:5
      n(2.5, 1.0, 2, 7, 3, 'up', { technique: 'letRing', velocity: 0.78 }), // B:7
      n(3.0, 1.0, 3, 6, 2, 'down', { technique: 'letRing', velocity: 0.76 }), // G:6
    ],
  },
  {
    index: 13,
    chord: 'G#',
    notes: [
      n(0.0, 1.0, 3, 5, 2, 'down', { technique: 'letRing', velocity: 0.8 }), // G:5
      n(0.5, 1.0, 1, 4, 1, 'up', { technique: 'letRing', barre: 4, velocity: 0.82 }), // e:4
      n(1.0, 1.0, 2, 4, 1, 'down', { technique: 'letRing', barre: 4, velocity: 0.8 }), // B:4
      n(2.0, 1.0, 1, 4, 1, 'up', { technique: 'letRing', barre: 4, velocity: 0.8 }), // e:4
      n(2.5, 1.0, 3, 5, 2, 'down', { technique: 'letRing', velocity: 0.78 }), // G:5
      n(3.0, 1.0, 2, 4, 1, 'up', { technique: 'letRing', barre: 4, velocity: 0.76 }), // B:4
    ],
  },
  {
    index: 14,
    chord: 'C#m',
    notes: [
      n(0.0, 1.0, 3, 10, 3, 'down', { technique: 'letRing', velocity: 0.8 }),
      n(0.5, 1.0, 1, 9, 1, 'up', { technique: 'letRing', velocity: 0.82 }),
      n(1.0, 1.0, 2, 9, 2, 'down', { technique: 'letRing', velocity: 0.8 }),
      n(1.5, 0.5, 1, 10, 4, 'up', { velocity: 0.82 }),
      n(2.0, 1.0, 1, 9, 1, 'down', { technique: 'letRing', velocity: 0.8 }),
      n(2.5, 1.0, 2, 9, 2, 'up', { technique: 'letRing', velocity: 0.78 }),
      n(3.0, 1.0, 3, 10, 3, 'down', { technique: 'letRing', velocity: 0.76 }),
    ],
  },
  {
    index: 15,
    chord: 'F#m',
    notes: [
      n(0.0, 1.0, 3, 6, 2, 'down', { technique: 'letRing', velocity: 0.8 }),
      n(0.5, 1.0, 1, 5, 1, 'up', { technique: 'letRing', velocity: 0.82 }),
      n(1.0, 1.0, 2, 7, 3, 'down', { technique: 'letRing', velocity: 0.8 }),
      n(1.5, 0.5, 1, 7, 4, 'up', { velocity: 0.82 }),
      n(2.0, 1.0, 1, 5, 1, 'down', { technique: 'letRing', velocity: 0.8 }),
      n(2.5, 1.5, 2, 7, 3, 'up', { technique: 'letRing', velocity: 0.78 }),
    ],
  },
  {
    index: 16,
    chord: 'G#',
    notes: [
      n(0.0, 1.0, 3, 5, 2, 'down', { technique: 'letRing', velocity: 0.8 }),
      n(0.5, 1.0, 1, 4, 1, 'up', { technique: 'letRing', barre: 4, velocity: 0.82 }),
      n(1.0, 1.0, 2, 4, 1, 'down', { technique: 'letRing', barre: 4, velocity: 0.8 }),
      n(2.5, 1.5, 3, 5, 1, 'down', { technique: 'slideUp', slideTo: 6, velocity: 0.82 }),
    ],
  },
  // M17–M22: Chorus Reprise
  {
    index: 17,
    section: 'Chorus Reprise',
    chord: 'C#m',
    notes: [
      n(0.0, 1.0, 4, 6, 1, 'down', { velocity: 0.84 }),
      n(1.0, 1.0, 3, 6, 1, 'down', { velocity: 0.84 }),
      n(2.0, 1.0, 3, 6, 1, 'down', { technique: 'slideUp', slideTo: 8, velocity: 0.86 }),
      n(3.0, 1.0, 3, 8, 3, 'down', { technique: 'slideUp', slideTo: 9, velocity: 0.88 }),
    ],
  },
  {
    index: 18,
    chord: 'F#m',
    notes: [
      n(0.0, 1.0, 3, 8, 3, 'down', { velocity: 0.86 }),
      n(1.0, 1.0, 3, 6, 1, 'up', { velocity: 0.82 }),
      n(2.0, 1.0, 3, 8, 3, 'down', { technique: 'vibrato', velocity: 0.86 }),
      n(3.0, 1.0, 3, 9, 4, 'up', { velocity: 0.86 }),
    ],
  },
  {
    index: 19,
    chord: 'B',
    notes: [
      n(0.0, 0.5, 3, 8, 2, 'down', { velocity: 0.84 }),
      n(0.5, 0.5, 3, 9, 3, 'up', { velocity: 0.86 }),
      n(1.0, 1.0, 2, 7, 1, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(2.0, 1.0, 3, 9, 3, 'down', { velocity: 0.86 }),
      n(3.0, 1.0, 3, 11, 4, 'down', { technique: 'vibrato', velocity: 0.9 }),
    ],
  },
  {
    index: 20,
    chord: 'G#',
    notes: [
      n(0.0, 0.5, 2, 9, 1, 'down', { velocity: 0.88 }),
      n(0.5, 1.0, 2, 10, 2, 'up', { technique: 'vibrato', velocity: 0.9 }),
      n(1.5, 0.5, 2, 9, 1, 'down', { velocity: 0.84 }),
      n(2.0, 1.0, 3, 11, 3, 'down', { velocity: 0.86 }),
      n(3.0, 1.0, 3, 9, 1, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  {
    index: 21,
    chord: 'F#m',
    notes: [
      n(0.0, 1.0, 3, 8, 3, 'down', { velocity: 0.82 }),
      n(1.0, 1.0, 3, 6, 1, 'up', { velocity: 0.8 }),
      n(2.0, 2.0, 3, 8, 3, 'down', { technique: 'vibrato', velocity: 0.82 }),
    ],
  },
  {
    index: 22,
    chord: 'G#',
    notes: [
      n(0.0, 1.5, 3, 9, 4, 'down', { technique: 'vibrato', velocity: 0.82 }),
      n(2.0, 2.0, 3, 8, 3, 'down', { technique: 'slideDown', slideTo: 6, velocity: 0.8 }),
    ],
  },
  // M23–M24: Outro ending final bar on G:6
  {
    index: 23,
    section: 'Outro',
    chord: 'C#m',
    notes: [
      n(0.0, 1.5, 4, 6, 1, 'down', { velocity: 0.78 }),
      n(2.0, 2.0, 3, 6, 1, 'down', { technique: 'vibrato', velocity: 0.78 }),
    ],
  },
  {
    index: 24,
    chord: 'C#m',
    notes: [
      n(0.0, 4.0, 3, 6, 1, 'down', { technique: 'letRing', velocity: 0.78 }), // Final G:6 (C#4)
    ],
  },
];

// ============================================================================
// TRACK 5: WESTERN BRONCO (EXACT SONGSTERR — 24 MEASURES, E MINOR / B MINOR, 104 BPM)
// ============================================================================

const BRONCO_CHORDS: ChordDiagram[] = [
  {
    name: 'Em',
    frets: [0, 2, 2, 0, 0, 0],
    fingers: [0, 2, 3, 0, 0, 0],
    baseFret: 1,
  },
  {
    name: 'Bm',
    frets: [-1, 2, 4, 4, 3, 2],
    fingers: [0, 1, 3, 4, 2, 1],
    barre: { fret: 2, fromString: 5, toString: 1 },
    baseFret: 2,
  },
  {
    name: 'G',
    frets: [3, 2, 0, 0, 0, 3],
    fingers: [2, 1, 0, 0, 0, 3],
    baseFret: 1,
  },
  {
    name: 'A',
    frets: [-1, 0, 2, 2, 2, 0],
    fingers: [0, 0, 1, 2, 3, 0],
    baseFret: 1,
  },
];

const BRONCO_SHAPES: Record<string, EspChordShape> = {
  Em: {
    full: [
      { s: 6, f: 0, fn: 0 },
      { s: 5, f: 2, fn: 2 },
      { s: 4, f: 2, fn: 3 },
      { s: 3, f: 0, fn: 0 },
      { s: 2, f: 0, fn: 0 },
      { s: 1, f: 0, fn: 0 },
    ],
    bass: { s: 6, f: 0, fn: 0 },
    altBass: { s: 5, f: 2, fn: 2 },
    stab: [
      { s: 4, f: 2, fn: 3 },
      { s: 3, f: 0, fn: 0 },
      { s: 2, f: 0, fn: 0 },
    ],
    muteFret: 2,
    muteFinger: 1,
  },
  Bm: {
    full: [
      { s: 5, f: 2, fn: 1, b: 2 },
      { s: 4, f: 4, fn: 3 },
      { s: 3, f: 4, fn: 4 },
      { s: 2, f: 3, fn: 2 },
      { s: 1, f: 2, fn: 1, b: 2 },
    ],
    bass: { s: 5, f: 2, fn: 1, b: 2 },
    altBass: { s: 4, f: 4, fn: 3 },
    stab: [
      { s: 4, f: 4, fn: 3 },
      { s: 3, f: 4, fn: 4 },
      { s: 2, f: 3, fn: 2 },
    ],
    muteFret: 2,
    muteFinger: 1,
    barre: 2,
  },
  G: {
    full: [
      { s: 6, f: 3, fn: 2 },
      { s: 5, f: 2, fn: 1 },
      { s: 4, f: 0, fn: 0 },
      { s: 3, f: 0, fn: 0 },
      { s: 2, f: 0, fn: 0 },
      { s: 1, f: 3, fn: 3 },
    ],
    bass: { s: 6, f: 3, fn: 2 },
    altBass: { s: 4, f: 0, fn: 0 },
    stab: [
      { s: 3, f: 0, fn: 0 },
      { s: 2, f: 0, fn: 0 },
      { s: 1, f: 3, fn: 3 },
    ],
    muteFret: 3,
    muteFinger: 1,
  },
  A: {
    full: [
      { s: 5, f: 0, fn: 0 },
      { s: 4, f: 2, fn: 1 },
      { s: 3, f: 2, fn: 2 },
      { s: 2, f: 2, fn: 3 },
      { s: 1, f: 0, fn: 0 },
    ],
    bass: { s: 5, f: 0, fn: 0 },
    altBass: { s: 4, f: 2, fn: 1 },
    stab: [
      { s: 4, f: 2, fn: 1 },
      { s: 3, f: 2, fn: 2 },
      { s: 2, f: 2, fn: 3 },
    ],
    muteFret: 2,
    muteFinger: 1,
  },
};

function broncoGallopBar(shape: EspChordShape, drive = false): TabNote[] {
  const [t1, t2, t3] = shape.stab;
  const boost = drive ? 1.06 : 1.0;
  return [
    n(0.0, 0.45, shape.bass.s, shape.bass.f, shape.bass.fn, 'down', {
      technique: 'palmMute',
      barre: shape.bass.b,
      velocity: 0.86 * boost,
    }),
    n(0.5, 0.4, shape.bass.s, shape.bass.f, shape.bass.fn, 'down', {
      technique: 'palmMute',
      barre: shape.bass.b,
      velocity: 0.74 * boost,
    }),
    n(1.0, 0.45, t1.s, t1.f, t1.fn, 'down', { barre: t1.b, velocity: 0.78 * boost }),
    n(1.0, 0.45, t2.s, t2.f, t2.fn, 'down', { barre: t2.b, velocity: 0.8 * boost }),
    n(1.0, 0.45, t3.s, t3.f, t3.fn, 'down', { barre: t3.b, velocity: 0.8 * boost }),
    n(1.5, 0.4, t1.s, shape.muteFret, shape.muteFinger, 'up', {
      technique: 'muted',
      barre: shape.barre,
      velocity: 0.58,
    }),
    n(1.5, 0.4, t2.s, shape.muteFret, shape.muteFinger, 'up', {
      technique: 'muted',
      barre: shape.barre,
      velocity: 0.58,
    }),
    n(2.0, 0.45, shape.altBass.s, shape.altBass.f, shape.altBass.fn, 'down', {
      technique: 'palmMute',
      barre: shape.altBass.b,
      velocity: 0.82 * boost,
    }),
    n(2.5, 0.4, shape.bass.s, shape.bass.f, shape.bass.fn, 'down', {
      technique: 'palmMute',
      barre: shape.bass.b,
      velocity: 0.74 * boost,
    }),
    n(3.0, 0.45, t1.s, t1.f, t1.fn, 'down', { barre: t1.b, velocity: 0.8 * boost }),
    n(3.0, 0.45, t2.s, t2.f, t2.fn, 'down', { barre: t2.b, velocity: 0.82 * boost }),
    n(3.0, 0.45, t3.s, t3.f, t3.fn, 'down', { barre: t3.b, velocity: 0.82 * boost }),
    n(3.5, 0.4, t1.s, shape.muteFret, shape.muteFinger, 'up', {
      technique: 'muted',
      barre: shape.barre,
      velocity: 0.56,
    }),
  ];
}

const BRONCO_FORM: Array<{ chord: string; section?: string; mode: 'gallop' | 'drive' | 'ring' }> = [
  { chord: 'Em', section: 'Intro — Desert Call', mode: 'gallop' },
  { chord: 'Em', mode: 'gallop' },
  { chord: 'Em', section: 'Main Western Riff', mode: 'gallop' },
  { chord: 'Em', mode: 'gallop' },
  { chord: 'Bm', mode: 'gallop' },
  { chord: 'A', mode: 'gallop' },
  { chord: 'G', mode: 'drive' },
  { chord: 'Em', mode: 'gallop' },
  { chord: 'Em', section: 'Bridge — Desert Pedal', mode: 'gallop' },
  { chord: 'G', mode: 'gallop' },
  { chord: 'Bm', mode: 'drive' },
  { chord: 'A', mode: 'drive' },
  { chord: 'G', mode: 'gallop' },
  { chord: 'Em', mode: 'gallop' },
  { chord: 'Em', section: 'High Western Climax', mode: 'drive' },
  { chord: 'Bm', mode: 'drive' },
  { chord: 'G', mode: 'drive' },
  { chord: 'A', mode: 'drive' },
  { chord: 'Bm', mode: 'drive' },
  { chord: 'Em', mode: 'drive' },
  { chord: 'G', section: 'Outro', mode: 'gallop' },
  { chord: 'A', mode: 'gallop' },
  { chord: 'Em', mode: 'gallop' },
  { chord: 'Em', mode: 'ring' },
];

const BRONCO_RHYTHM: Measure[] = BRONCO_FORM.map((bar, idx) => ({
  index: idx + 1,
  ...(bar.section ? { section: bar.section } : {}),
  chord: bar.chord,
  notes: bar.mode === 'ring' ? espSwell(BRONCO_SHAPES[bar.chord]) : broncoGallopBar(BRONCO_SHAPES[bar.chord], bar.mode === 'drive'),
}));

const BRONCO_LEAD: Measure[] = [
  // M1–M2: Intro slide/bend B:3 held -> B:3 -> B:0
  {
    index: 1,
    section: 'Intro — Desert Call',
    chord: 'Em',
    notes: [
      n(0.0, 2.5, 2, 3, 2, 'down', { technique: 'bend', slideTo: 5, velocity: 0.86 }), // B:3 bent/held
      n(2.5, 1.5, 2, 3, 2, 'down', { technique: 'vibrato', velocity: 0.82 }),
    ],
  },
  {
    index: 2,
    chord: 'Em',
    notes: [
      n(0.0, 1.5, 2, 3, 2, 'down', { technique: 'vibrato', velocity: 0.82 }), // B:3
      n(2.0, 2.0, 2, 0, 0, 'up', { technique: 'letRing', velocity: 0.78 }), // B:0
    ],
  },
  // M3–M8: Main Western Riff (exact Songsterr notes!)
  {
    index: 3,
    section: 'Main Western Riff',
    chord: 'Em',
    notes: [
      n(0.0, 0.5, 5, 7, 1, 'down', { velocity: 0.86 }), // A:7 pedal
      n(0.5, 0.5, 4, 7, 1, 'up', { barre: 7, velocity: 0.84 }), // D:7 fifth hit
      n(1.0, 0.5, 5, 7, 1, 'down', { velocity: 0.84 }), // A:7
      n(1.5, 0.5, 4, 7, 1, 'up', { barre: 7, velocity: 0.82 }), // D:7
      n(2.0, 0.5, 5, 7, 1, 'down', { velocity: 0.84 }), // A:7
      n(2.5, 0.5, 5, 10, 4, 'up', { velocity: 0.86 }), // A:10
      n(3.0, 0.5, 5, 9, 3, 'down', { velocity: 0.84 }), // A:9
      n(3.5, 0.5, 5, 7, 1, 'up', { velocity: 0.82 }), // A:7
    ],
  },
  {
    index: 4,
    chord: 'Em',
    notes: [
      n(0.0, 0.5, 5, 9, 3, 'down', { velocity: 0.84 }), // A:9
      n(0.5, 0.5, 4, 7, 1, 'up', { velocity: 0.84 }), // D:7
      n(1.0, 0.5, 4, 9, 3, 'down', { velocity: 0.86 }), // D:9
      n(1.5, 0.5, 4, 9, 3, 'up', { velocity: 0.84 }), // D:9
      n(2.0, 1.0, 4, 10, 4, 'down', { technique: 'vibrato', velocity: 0.88 }), // D:10
      n(3.0, 1.0, 4, 9, 3, 'up', { velocity: 0.82 }), // D:9
    ],
  },
  {
    index: 5,
    chord: 'Bm',
    notes: [
      n(0.0, 0.5, 4, 9, 3, 'down', { velocity: 0.86 }), // D:9
      n(0.5, 0.5, 4, 7, 1, 'up', { velocity: 0.82 }), // D:7
      n(1.0, 0.5, 5, 7, 1, 'down', { velocity: 0.84 }), // A:7
      n(1.5, 0.5, 5, 9, 3, 'up', { velocity: 0.84 }), // A:9
      n(2.0, 0.5, 5, 7, 1, 'down', { velocity: 0.82 }), // A:7
      n(2.5, 1.5, 5, 9, 3, 'up', { technique: 'vibrato', velocity: 0.86 }), // A:9
    ],
  },
  {
    index: 6,
    chord: 'A',
    notes: [
      n(0.0, 1.0, 5, 10, 4, 'down', { velocity: 0.86 }), // A:10
      n(1.0, 1.5, 5, 7, 1, 'down', { technique: 'vibrato', velocity: 0.84 }), // A:7
      n(2.5, 1.5, 4, 7, 1, 'down', { technique: 'vibrato', velocity: 0.84 }), // D:7
    ],
  },
  {
    index: 7,
    chord: 'G',
    notes: [
      n(0.0, 0.5, 5, 7, 1, 'down', { velocity: 0.84 }),
      n(0.5, 0.5, 4, 7, 1, 'up', { velocity: 0.82 }),
      n(1.0, 1.0, 5, 10, 4, 'down', { velocity: 0.86 }),
      n(2.0, 1.0, 5, 9, 3, 'up', { velocity: 0.84 }),
      n(3.0, 1.0, 5, 7, 1, 'down', { velocity: 0.84 }),
    ],
  },
  {
    index: 8,
    chord: 'Em',
    notes: [
      n(0.0, 1.0, 4, 9, 3, 'down', { velocity: 0.84 }),
      n(1.0, 1.0, 4, 7, 1, 'up', { velocity: 0.82 }),
      n(2.0, 2.0, 5, 7, 1, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  // M9–M14: Open-String Desert Pedal Bridge
  {
    index: 9,
    section: 'Bridge — Desert Pedal',
    chord: 'Em',
    notes: [
      n(0.0, 0.5, 4, 2, 1, 'down', { velocity: 0.84 }), // D:2
      n(0.5, 0.5, 1, 0, 0, 'up', { technique: 'letRing', velocity: 0.8 }), // e:0
      n(1.0, 0.5, 1, 0, 0, 'down', { technique: 'letRing', velocity: 0.8 }), // e:0
      n(1.5, 0.5, 2, 0, 0, 'up', { technique: 'letRing', velocity: 0.78 }), // B:0
      n(2.0, 1.5, 3, 2, 2, 'down', { technique: 'vibrato', velocity: 0.84 }), // G:2
    ],
  },
  {
    index: 10,
    chord: 'G',
    notes: [
      n(0.0, 1.0, 4, 2, 1, 'down', { velocity: 0.84 }), // D:2
      n(1.0, 1.0, 4, 5, 4, 'up', { velocity: 0.86 }), // D:5
      n(2.0, 1.0, 4, 4, 3, 'down', { velocity: 0.84 }), // D:4
      n(3.0, 1.0, 4, 2, 1, 'up', { velocity: 0.82 }), // D:2
    ],
  },
  {
    index: 11,
    chord: 'Bm',
    notes: [
      n(0.0, 0.5, 4, 4, 3, 'down', { velocity: 0.84 }), // D:4
      n(0.5, 0.5, 1, 0, 0, 'up', { technique: 'letRing', velocity: 0.8 }), // e:0
      n(1.0, 0.5, 2, 0, 0, 'down', { technique: 'letRing', velocity: 0.78 }), // B:0
      n(1.5, 1.0, 3, 2, 1, 'up', { velocity: 0.82 }), // G:2
      n(2.5, 1.5, 4, 4, 3, 'down', { technique: 'vibrato', velocity: 0.84 }), // D:4
    ],
  },
  {
    index: 12,
    chord: 'A',
    notes: [
      n(0.0, 1.0, 3, 4, 2, 'down', { velocity: 0.86 }), // G:4
      n(1.0, 1.0, 3, 5, 3, 'up', { velocity: 0.86 }), // G:5
      n(2.0, 1.0, 3, 4, 2, 'down', { velocity: 0.84 }), // G:4
      n(3.0, 1.0, 3, 2, 1, 'up', { velocity: 0.82 }), // G:2
    ],
  },
  {
    index: 13,
    chord: 'G',
    notes: [
      n(0.0, 1.0, 4, 2, 1, 'down', { velocity: 0.84 }), // D:2
      n(1.0, 1.0, 4, 4, 3, 'up', { velocity: 0.84 }), // D:4
      n(2.0, 1.0, 4, 2, 1, 'down', { velocity: 0.82 }), // D:2
      n(3.0, 1.0, 4, 4, 3, 'up', { velocity: 0.84 }), // D:4
    ],
  },
  {
    index: 14,
    chord: 'Em',
    notes: [
      n(0.0, 0.5, 4, 2, 1, 'down', { velocity: 0.84 }),
      n(0.5, 0.5, 1, 0, 0, 'up', { technique: 'letRing', velocity: 0.8 }),
      n(1.0, 0.5, 2, 0, 0, 'down', { technique: 'letRing', velocity: 0.78 }),
      n(1.5, 1.0, 3, 2, 2, 'up', { velocity: 0.82 }),
      n(2.5, 1.5, 4, 2, 1, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  // M15–M20: High Western Climax (exact Songsterr notes!)
  {
    index: 15,
    section: 'High Western Climax',
    chord: 'Em',
    notes: [
      n(0.0, 0.5, 5, 7, 1, 'down', { velocity: 0.88 }), // A:7
      n(0.5, 0.5, 3, 9, 3, 'up', { velocity: 0.88 }), // G:9
      n(1.0, 0.5, 3, 9, 3, 'down', { velocity: 0.88 }), // G:9
      n(1.5, 0.5, 4, 9, 2, 'up', { velocity: 0.84 }), // D:9
      n(2.0, 1.0, 3, 9, 3, 'down', { technique: 'vibrato', velocity: 0.88 }), // G:9
      n(3.0, 1.0, 4, 7, 1, 'down', { velocity: 0.84 }), // D:7
    ],
  },
  {
    index: 16,
    chord: 'Bm',
    notes: [
      n(0.0, 1.0, 3, 9, 3, 'down', { velocity: 0.88 }), // G:9
      n(1.0, 1.0, 3, 7, 1, 'up', { velocity: 0.84 }), // G:7
      n(2.0, 1.0, 4, 9, 3, 'down', { velocity: 0.86 }), // D:9
      n(3.0, 1.0, 4, 7, 1, 'up', { velocity: 0.84 }), // D:7
    ],
  },
  {
    index: 17,
    chord: 'G',
    notes: [
      n(0.0, 1.0, 4, 9, 3, 'down', { velocity: 0.86 }), // D:9
      n(1.0, 1.0, 4, 10, 4, 'up', { technique: 'vibrato', velocity: 0.88 }), // D:10
      n(2.0, 1.0, 4, 9, 3, 'down', { velocity: 0.84 }),
      n(3.0, 1.0, 4, 7, 1, 'up', { velocity: 0.82 }),
    ],
  },
  {
    index: 18,
    chord: 'A',
    notes: [
      n(0.0, 0.5, 5, 7, 1, 'down', { velocity: 0.86 }), // A:7
      n(0.5, 0.5, 5, 9, 3, 'up', { velocity: 0.86 }), // A:9
      n(1.0, 1.0, 5, 10, 4, 'down', { velocity: 0.88 }), // A:10
      n(2.0, 1.0, 5, 9, 3, 'up', { velocity: 0.84 }), // A:9
      n(3.0, 1.0, 5, 7, 1, 'down', { velocity: 0.84 }), // A:7
    ],
  },
  {
    index: 19,
    chord: 'Bm',
    notes: [
      n(0.0, 1.0, 6, 7, 3, 'down', { velocity: 0.86 }), // E:7
      n(1.0, 1.0, 5, 5, 1, 'up', { velocity: 0.84 }), // A:5
      n(2.0, 1.0, 5, 7, 3, 'down', { velocity: 0.84 }), // A:7
      n(3.0, 1.0, 4, 7, 3, 'up', { velocity: 0.86 }), // D:7
    ],
  },
  {
    index: 20,
    chord: 'Em',
    notes: [
      n(0.0, 1.0, 5, 7, 1, 'down', { velocity: 0.86 }),
      n(1.0, 1.0, 4, 9, 3, 'up', { velocity: 0.86 }),
      n(2.0, 2.0, 3, 9, 4, 'down', { technique: 'vibrato', velocity: 0.88 }),
    ],
  },
  // M21–M24: Outro (B:3 -> B:0 -> D:2-G:0 -> G:7(bend) -> G:4 -> D:2)
  {
    index: 21,
    section: 'Outro',
    chord: 'G',
    notes: [
      n(0.0, 2.0, 2, 3, 2, 'down', { technique: 'vibrato', velocity: 0.82 }), // B:3
      n(2.0, 2.0, 2, 0, 0, 'up', { technique: 'letRing', velocity: 0.78 }), // B:0
    ],
  },
  {
    index: 22,
    chord: 'A',
    notes: [
      n(0.0, 2.0, 4, 2, 1, 'down', { technique: 'vibrato', velocity: 0.8 }), // D:2
      n(2.0, 2.0, 3, 0, 0, 'up', { technique: 'letRing', velocity: 0.78 }), // G:0
    ],
  },
  {
    index: 23,
    chord: 'Em',
    notes: [
      n(0.0, 2.0, 3, 7, 3, 'down', { technique: 'bend', slideTo: 9, velocity: 0.86 }), // G:7 bend
      n(2.0, 2.0, 3, 4, 1, 'down', { technique: 'vibrato', velocity: 0.82 }), // G:4
    ],
  },
  {
    index: 24,
    chord: 'Em',
    notes: [
      n(0.0, 4.0, 4, 2, 1, 'down', { technique: 'letRing', velocity: 0.8 }), // D:2 final resolution
    ],
  },
];

// ============================================================================
// TRACK 6: MI AMOR (EXACT SONGSTERR — 24 MEASURES, A MINOR, 136 BPM)
// ============================================================================

const MI_AMOR_CHORDS: ChordDiagram[] = [
  {
    name: 'Am',
    frets: [5, 7, 7, 5, 5, 5],
    fingers: [1, 3, 4, 1, 1, 1],
    barre: { fret: 5, fromString: 6, toString: 1 },
    baseFret: 5,
  },
  {
    name: 'G',
    frets: [3, 2, 0, 0, 0, 3],
    fingers: [2, 1, 0, 0, 0, 3],
    baseFret: 1,
  },
  {
    name: 'F',
    frets: [1, 3, 3, 2, 1, 1],
    fingers: [1, 3, 4, 2, 1, 1],
    barre: { fret: 1, fromString: 6, toString: 1 },
    baseFret: 1,
  },
  {
    name: 'E7',
    frets: [0, 2, 2, 1, 0, 0],
    fingers: [0, 2, 3, 1, 0, 0],
    baseFret: 1,
  },
  {
    name: 'Dm',
    frets: [-1, 5, 7, 7, 6, 5],
    fingers: [0, 1, 3, 4, 2, 1],
    barre: { fret: 5, fromString: 5, toString: 1 },
    baseFret: 5,
  },
  {
    name: 'Em7',
    frets: [-1, 7, 9, 7, 8, 7],
    fingers: [0, 1, 3, 1, 2, 1],
    barre: { fret: 7, fromString: 5, toString: 1 },
    baseFret: 7,
  },
];

const MI_AMOR_SHAPES: Record<string, EspChordShape> = {
  Dm: {
    full: [
      { s: 5, f: 5, fn: 1, b: 5 },
      { s: 4, f: 7, fn: 3 },
      { s: 3, f: 7, fn: 4 },
      { s: 2, f: 6, fn: 2 },
      { s: 1, f: 5, fn: 1, b: 5 },
    ],
    bass: { s: 5, f: 5, fn: 1, b: 5 },
    altBass: { s: 4, f: 7, fn: 3 },
    stab: [
      { s: 3, f: 7, fn: 4 },
      { s: 2, f: 6, fn: 2 },
      { s: 1, f: 5, fn: 1, b: 5 },
    ],
    muteFret: 5,
    muteFinger: 1,
    barre: 5,
  },
  Am: HIJOS_SHAPES.Am,
  Em7: {
    full: [
      { s: 5, f: 7, fn: 1, b: 7 },
      { s: 4, f: 9, fn: 3 },
      { s: 3, f: 7, fn: 1, b: 7 },
      { s: 2, f: 8, fn: 2 },
      { s: 1, f: 7, fn: 1, b: 7 },
    ],
    bass: { s: 5, f: 7, fn: 1, b: 7 },
    altBass: { s: 4, f: 9, fn: 3 },
    stab: [
      { s: 3, f: 7, fn: 1, b: 7 },
      { s: 2, f: 8, fn: 2 },
      { s: 1, f: 7, fn: 1, b: 7 },
    ],
    muteFret: 7,
    muteFinger: 1,
    barre: 7,
  },
  E7: HIJOS_SHAPES.E,
};

/**
 * Authentic Songsterr Mi Amor cumbia/bolero offbeat chord stabs + 8th-note X-muted strums.
 */
function miAmorCumbiaBar(shape: EspChordShape, driving = false): TabNote[] {
  const [t1, t2, t3] = shape.stab;
  const base: TabNote[] = [
    n(0.0, 0.4, t1.s, shape.muteFret, shape.muteFinger, 'down', { technique: 'muted', barre: shape.barre, velocity: 0.56 }),
    n(0.0, 0.4, t2.s, shape.muteFret, shape.muteFinger, 'down', { technique: 'muted', barre: shape.barre, velocity: 0.56 }),
    n(1.0, 0.5, t1.s, t1.f, t1.fn, 'up', { barre: t1.b, velocity: 0.8 }),
    n(1.0, 0.5, t2.s, t2.f, t2.fn, 'up', { barre: t2.b, velocity: 0.82 }),
    n(1.0, 0.5, t3.s, t3.f, t3.fn, 'up', { barre: t3.b, velocity: 0.82 }),
    n(2.0, 0.4, t1.s, shape.muteFret, shape.muteFinger, 'down', { technique: 'muted', barre: shape.barre, velocity: 0.56 }),
    n(2.0, 0.4, t2.s, shape.muteFret, shape.muteFinger, 'down', { technique: 'muted', barre: shape.barre, velocity: 0.56 }),
    n(3.0, 0.5, t1.s, t1.f, t1.fn, 'up', { barre: t1.b, velocity: 0.8 }),
    n(3.0, 0.5, t2.s, t2.f, t2.fn, 'up', { barre: t2.b, velocity: 0.82 }),
    n(3.0, 0.5, t3.s, t3.f, t3.fn, 'up', { barre: t3.b, velocity: 0.82 }),
  ];
  if (driving) {
    base.push(
      n(0.5, 0.35, t2.s, shape.muteFret, shape.muteFinger, 'up', { technique: 'muted', barre: shape.barre, velocity: 0.5 }),
      n(1.5, 0.35, t2.s, shape.muteFret, shape.muteFinger, 'down', { technique: 'muted', barre: shape.barre, velocity: 0.52 }),
      n(2.5, 0.35, t2.s, shape.muteFret, shape.muteFinger, 'up', { technique: 'muted', barre: shape.barre, velocity: 0.5 }),
      n(3.5, 0.35, t2.s, shape.muteFret, shape.muteFinger, 'down', { technique: 'muted', barre: shape.barre, velocity: 0.52 })
    );
  }
  return base;
}

const MI_AMOR_RHYTHM: Measure[] = [
  // M1–M4: Intro (exact Songsterr Am – G – F – E7 arpeggio!)
  {
    index: 1,
    section: 'Intro — Arpeggio',
    chord: 'Am',
    notes: [
      n(0.0, 1.0, 5, 0, 0, 'down', { technique: 'letRing', velocity: 0.8 }), // A:0
      n(0.5, 0.5, 1, 0, 0, 'up', { velocity: 0.74 }), // e:0
      n(1.0, 0.5, 2, 1, 1, 'down', { velocity: 0.74 }), // B:1
      n(1.5, 0.5, 3, 2, 2, 'up', { velocity: 0.72 }), // G:2
      n(2.0, 1.0, 1, 3, 4, 'down', { technique: 'letRing', velocity: 0.8 }), // e:3 top melody
      n(3.0, 1.0, 1, 1, 1, 'up', { technique: 'letRing', velocity: 0.78 }), // e:1 top melody
    ],
  },
  {
    index: 2,
    chord: 'G',
    notes: [
      n(0.0, 1.5, 6, 3, 2, 'down', { technique: 'letRing', velocity: 0.82 }), // E:3
      n(0.0, 1.5, 2, 3, 3, 'down', { technique: 'letRing', velocity: 0.8 }), // B:3
      n(1.5, 0.5, 2, 1, 1, 'up', { velocity: 0.76 }), // B:1
      n(2.0, 1.0, 2, 0, 0, 'down', { technique: 'letRing', velocity: 0.76 }), // B:0
      n(3.0, 1.0, 3, 0, 0, 'up', { technique: 'letRing', velocity: 0.74 }), // G:0
    ],
  },
  {
    index: 3,
    chord: 'F',
    notes: [
      n(0.0, 1.0, 6, 1, 1, 'down', { technique: 'letRing', barre: 1, velocity: 0.82 }), // E:1
      n(1.0, 1.0, 2, 1, 1, 'up', { technique: 'letRing', barre: 1, velocity: 0.78 }), // B:1
      n(2.0, 1.0, 3, 2, 2, 'down', { technique: 'letRing', velocity: 0.78 }), // G:2
      n(3.0, 1.0, 4, 3, 4, 'up', { technique: 'letRing', velocity: 0.76 }), // D:3
    ],
  },
  {
    index: 4,
    chord: 'E7',
    notes: [
      n(0.0, 4.0, 6, 0, 0, 'down', { technique: 'letRing', velocity: 0.84 }),
      n(0.0, 4.0, 5, 2, 2, 'down', { technique: 'letRing', velocity: 0.78 }),
      n(0.0, 4.0, 4, 2, 3, 'down', { technique: 'letRing', velocity: 0.78 }),
      n(0.0, 4.0, 3, 1, 1, 'down', { technique: 'letRing', velocity: 0.78 }),
      n(0.0, 4.0, 2, 0, 0, 'down', { technique: 'letRing', velocity: 0.76 }),
      n(0.0, 4.0, 1, 0, 0, 'down', { technique: 'letRing', velocity: 0.74 }),
    ],
  },
  // M5–M12: Solo 1 — Cumbia / Bolero Groove (Dm → Am → Em7 → Am)
  { index: 5, section: 'Solo 1 — Cumbia Groove', chord: 'Dm', notes: miAmorCumbiaBar(MI_AMOR_SHAPES.Dm, false) },
  { index: 6, chord: 'Am', notes: miAmorCumbiaBar(MI_AMOR_SHAPES.Am, false) },
  { index: 7, chord: 'Em7', notes: miAmorCumbiaBar(MI_AMOR_SHAPES.Em7, false) },
  { index: 8, chord: 'Am', notes: miAmorCumbiaBar(MI_AMOR_SHAPES.Am, false) },
  { index: 9, chord: 'Dm', notes: miAmorCumbiaBar(MI_AMOR_SHAPES.Dm, true) },
  { index: 10, chord: 'Am', notes: miAmorCumbiaBar(MI_AMOR_SHAPES.Am, true) },
  { index: 11, chord: 'Em7', notes: miAmorCumbiaBar(MI_AMOR_SHAPES.Em7, true) },
  { index: 12, chord: 'Am', notes: miAmorCumbiaBar(MI_AMOR_SHAPES.Am, true) },
  // M13–M20: Solo 2 — High Climax
  { index: 13, section: 'Solo 2 — High Climax', chord: 'Dm', notes: miAmorCumbiaBar(MI_AMOR_SHAPES.Dm, true) },
  { index: 14, chord: 'Am', notes: miAmorCumbiaBar(MI_AMOR_SHAPES.Am, true) },
  { index: 15, chord: 'Em7', notes: miAmorCumbiaBar(MI_AMOR_SHAPES.Em7, true) },
  { index: 16, chord: 'Am', notes: miAmorCumbiaBar(MI_AMOR_SHAPES.Am, true) },
  { index: 17, chord: 'Dm', notes: miAmorCumbiaBar(MI_AMOR_SHAPES.Dm, true) },
  { index: 18, chord: 'Am', notes: miAmorCumbiaBar(MI_AMOR_SHAPES.Am, true) },
  { index: 19, chord: 'Em7', notes: miAmorCumbiaBar(MI_AMOR_SHAPES.Em7, false) },
  { index: 20, chord: 'Am', notes: miAmorCumbiaBar(MI_AMOR_SHAPES.Am, false) },
  // M21–M24: Outro
  { index: 21, section: 'Outro', chord: 'Dm', notes: miAmorCumbiaBar(MI_AMOR_SHAPES.Dm, false) },
  { index: 22, chord: 'Am', notes: miAmorCumbiaBar(MI_AMOR_SHAPES.Am, false) },
  { index: 23, chord: 'E7', notes: espSwell(MI_AMOR_SHAPES.E7) },
  { index: 24, chord: 'Am', notes: espSwell(MI_AMOR_SHAPES.Am) },
];

const MI_AMOR_LEAD: Measure[] = [
  // M1–M4: Intro — tender counter-shimmer over Am – G – F – E7
  {
    index: 1,
    section: 'Intro — Arpeggio',
    chord: 'Am',
    notes: [
      n(2.0, 1.0, 1, 3, 4, 'down', { technique: 'letRing', velocity: 0.72 }),
      n(3.0, 1.0, 1, 1, 1, 'up', { technique: 'letRing', velocity: 0.7 }),
    ],
  },
  {
    index: 2,
    chord: 'G',
    notes: [
      n(0.0, 1.5, 2, 3, 3, 'down', { technique: 'vibrato', velocity: 0.72 }),
      n(2.0, 2.0, 2, 0, 0, 'up', { technique: 'letRing', velocity: 0.68 }),
    ],
  },
  {
    index: 3,
    chord: 'F',
    notes: [
      n(0.0, 2.0, 2, 1, 1, 'down', { technique: 'letRing', velocity: 0.72 }),
      n(2.0, 2.0, 3, 2, 2, 'down', { technique: 'letRing', velocity: 0.7 }),
    ],
  },
  {
    index: 4,
    chord: 'E7',
    notes: [
      n(0.0, 4.0, 3, 1, 1, 'down', { technique: 'vibrato', velocity: 0.74 }),
    ],
  },
  // M5–M12: Solo 1 (Exact Songsterr notes!)
  {
    index: 5,
    section: 'Solo 1 — Cumbia Groove',
    chord: 'Dm',
    notes: [
      n(0.0, 0.5, 3, 7, 2, 'down', { velocity: 0.84 }), // G:7
      n(0.5, 0.5, 3, 7, 2, 'up', { velocity: 0.82 }), // G:7
      n(1.0, 1.0, 2, 6, 1, 'down', { velocity: 0.84 }), // B:6
      n(2.0, 2.0, 1, 8, 4, 'down', { technique: 'vibrato', velocity: 0.88 }), // e:8
    ],
  },
  {
    index: 6,
    chord: 'Am',
    notes: [
      n(0.0, 0.5, 3, 9, 2, 'down', { velocity: 0.84 }), // G:9
      n(0.5, 0.5, 1, 8, 1, 'up', { velocity: 0.86 }), // e:8
      n(1.0, 0.5, 3, 9, 2, 'down', { velocity: 0.84 }), // G:9
      n(1.5, 1.0, 1, 10, 4, 'up', { velocity: 0.88 }), // e:10
      n(2.5, 0.5, 3, 9, 2, 'down', { velocity: 0.82 }), // G:9
      n(3.0, 1.0, 1, 8, 1, 'up', { technique: 'vibrato', velocity: 0.86 }), // e:8
    ],
  },
  {
    index: 7,
    chord: 'Em7',
    notes: [
      n(0.0, 2.0, 1, 7, 1, 'down', { technique: 'vibrato', velocity: 0.86 }), // e:7
      n(2.0, 1.0, 2, 8, 2, 'down', { velocity: 0.82 }), // B:8
      n(3.0, 1.0, 1, 7, 1, 'up', { velocity: 0.84 }), // e:7
    ],
  },
  {
    index: 8,
    chord: 'Am',
    notes: [
      n(0.0, 0.5, 1, 8, 1, 'down', { velocity: 0.86 }), // e:8
      n(0.5, 0.5, 1, 8, 1, 'up', { velocity: 0.84 }), // e:8
      n(1.0, 1.0, 1, 10, 3, 'down', { velocity: 0.88 }), // e:10
      n(2.0, 1.0, 1, 8, 1, 'up', { velocity: 0.84 }), // e:8
      n(3.0, 1.0, 1, 8, 1, 'down', { technique: 'vibrato', velocity: 0.86 }), // e:8
    ],
  },
  {
    index: 9,
    chord: 'Dm',
    notes: [
      n(0.0, 0.5, 1, 10, 1, 'down', { velocity: 0.86 }), // e:10
      n(0.5, 0.5, 1, 10, 1, 'up', { velocity: 0.84 }), // e:10
      n(1.0, 0.5, 1, 12, 3, 'down', { velocity: 0.88 }), // e:12
      n(1.5, 1.0, 1, 13, 4, 'up', { technique: 'vibrato', velocity: 0.9 }), // e:13
      n(2.5, 1.5, 1, 10, 1, 'down', { technique: 'vibrato', velocity: 0.86 }), // e:10
    ],
  },
  {
    index: 10,
    chord: 'Am',
    notes: [
      n(0.0, 2.0, 1, 8, 1, 'down', { technique: 'vibrato', velocity: 0.86 }), // e:8
      n(2.0, 1.0, 2, 10, 3, 'down', { velocity: 0.82 }),
      n(3.0, 1.0, 1, 8, 1, 'up', { velocity: 0.84 }),
    ],
  },
  {
    index: 11,
    chord: 'Em7',
    notes: [
      n(0.0, 2.0, 1, 7, 1, 'down', { technique: 'vibrato', velocity: 0.86 }), // e:7
      n(2.0, 1.0, 2, 8, 2, 'down', { velocity: 0.82 }),
      n(3.0, 1.0, 3, 9, 3, 'down', { velocity: 0.8 }),
    ],
  },
  {
    index: 12,
    chord: 'Am',
    notes: [
      n(0.0, 1.5, 2, 10, 2, 'down', { technique: 'vibrato', velocity: 0.84 }),
      n(2.0, 1.0, 1, 8, 1, 'up', { velocity: 0.82 }),
      n(3.0, 1.0, 2, 10, 1, 'down', { technique: 'slideUp', slideTo: 12, velocity: 0.86 }),
    ],
  },
  // M13–M20: Solo 2 — High Climax (Exact Songsterr notes!)
  {
    index: 13,
    section: 'Solo 2 — High Climax',
    chord: 'Dm',
    notes: [
      n(0.0, 0.5, 2, 12, 1, 'down', { velocity: 0.88 }), // B:12
      n(0.5, 0.5, 2, 13, 2, 'up', { velocity: 0.88 }), // B:13
      n(1.0, 0.5, 1, 12, 1, 'down', { velocity: 0.9 }), // e:12
      n(1.5, 0.5, 1, 13, 2, 'up', { velocity: 0.92 }), // e:13
      n(2.0, 1.0, 1, 12, 1, 'down', { velocity: 0.88 }), // e:12
      n(3.0, 1.0, 1, 12, 1, 'up', { technique: 'vibrato', velocity: 0.88 }), // e:12
    ],
  },
  {
    index: 14,
    chord: 'Am',
    notes: [
      n(0.0, 2.0, 1, 13, 2, 'down', { technique: 'vibrato', velocity: 0.92 }), // e:13
      n(0.0, 2.0, 2, 13, 1, 'down', { velocity: 0.84 }), // B:13 double-stop
      n(2.0, 1.0, 1, 12, 1, 'up', { velocity: 0.86 }),
      n(3.0, 1.0, 2, 13, 2, 'down', { velocity: 0.84 }),
    ],
  },
  {
    index: 15,
    chord: 'Em7',
    notes: [
      n(0.0, 0.5, 2, 12, 1, 'down', { velocity: 0.88 }), // B:12
      n(0.5, 0.5, 2, 13, 2, 'up', { velocity: 0.88 }), // B:13
      n(1.0, 0.5, 1, 12, 1, 'down', { velocity: 0.9 }), // e:12
      n(1.5, 0.5, 1, 13, 2, 'up', { velocity: 0.9 }), // e:13
      n(2.0, 2.0, 1, 12, 1, 'down', { technique: 'vibrato', velocity: 0.88 }), // e:12
    ],
  },
  {
    index: 16,
    chord: 'Am',
    notes: [
      n(0.0, 1.0, 2, 15, 4, 'down', { velocity: 0.9 }), // B:15
      n(1.0, 1.0, 2, 13, 2, 'up', { velocity: 0.86 }), // B:13
      n(2.0, 2.0, 2, 12, 1, 'down', { technique: 'vibrato', velocity: 0.88 }), // B:12
    ],
  },
  {
    index: 17,
    chord: 'Dm',
    notes: [
      n(0.0, 1.0, 2, 13, 2, 'down', { velocity: 0.86 }),
      n(1.0, 0.5, 1, 12, 1, 'up', { velocity: 0.88 }),
      n(1.5, 1.0, 1, 13, 2, 'down', { velocity: 0.9 }),
      n(2.5, 1.5, 1, 10, 1, 'up', { technique: 'vibrato', velocity: 0.86 }),
    ],
  },
  {
    index: 18,
    chord: 'Am',
    notes: [
      n(0.0, 1.0, 1, 12, 3, 'down', { velocity: 0.86 }),
      n(1.0, 1.0, 1, 10, 1, 'up', { velocity: 0.84 }),
      n(2.0, 2.0, 1, 8, 1, 'down', { technique: 'vibrato', velocity: 0.86 }),
    ],
  },
  {
    index: 19,
    chord: 'Em7',
    notes: [
      n(0.0, 1.0, 1, 7, 1, 'down', { technique: 'vibrato', velocity: 0.84 }),
      n(1.0, 1.0, 2, 8, 2, 'down', { velocity: 0.82 }),
      n(2.0, 1.0, 3, 9, 3, 'down', { velocity: 0.8 }),
      n(3.0, 1.0, 1, 7, 1, 'up', { velocity: 0.82 }),
    ],
  },
  {
    index: 20,
    chord: 'Am',
    notes: [
      n(0.0, 1.5, 1, 8, 2, 'down', { technique: 'vibrato', velocity: 0.84 }),
      n(2.0, 1.0, 2, 10, 4, 'down', { velocity: 0.82 }),
      n(3.0, 1.0, 3, 9, 3, 'down', { velocity: 0.8 }),
    ],
  },
  // M21–M24: Outro resolving to resonant Am
  {
    index: 21,
    section: 'Outro',
    chord: 'Dm',
    notes: [
      n(0.0, 1.5, 1, 10, 3, 'down', { technique: 'vibrato', velocity: 0.8 }),
      n(2.0, 2.0, 2, 6, 1, 'down', { technique: 'vibrato', velocity: 0.78 }),
    ],
  },
  {
    index: 22,
    chord: 'Am',
    notes: [
      n(0.0, 1.5, 1, 8, 3, 'down', { technique: 'vibrato', velocity: 0.8 }),
      n(2.0, 2.0, 1, 5, 1, 'down', { technique: 'vibrato', velocity: 0.78 }),
    ],
  },
  {
    index: 23,
    chord: 'E7',
    notes: [
      n(0.0, 2.0, 1, 4, 1, 'down', { technique: 'vibrato', velocity: 0.78 }), // G#4
      n(2.0, 2.0, 2, 5, 2, 'down', { technique: 'letRing', velocity: 0.76 }), // E4
    ],
  },
  {
    index: 24,
    chord: 'Am',
    notes: [
      n(0.0, 4.0, 1, 5, 1, 'down', { technique: 'letRing', barre: 5, velocity: 0.78 }),
      n(0.0, 4.0, 2, 5, 1, 'down', { technique: 'letRing', barre: 5, velocity: 0.76 }),
      n(0.0, 4.0, 3, 5, 1, 'down', { technique: 'letRing', barre: 5, velocity: 0.74 }),
    ],
  },
];

// ============================================================================
// EXPORT: ETERNAMENTE PART 1 (TRACKS 1–6)
// ============================================================================

export const ETERNAMENTE_PART_1: SongData[] = [
  {
    id: 'esperanza',
    albumId: 'eternamente',
    trackNumber: 1,
    title: 'Esperanza',
    durationLabel: '5:28',
    key: 'G Minor',
    bpm: 176,
    timeSignature: [4, 4],
    tuning: 'standard',
    difficulty: 'Intermediate',
    mood: 'Deeply Emotional • Desert Bolero • Bittersweet Hope',
    story:
      'The signature opening track of Eternamente, "Esperanza" (Hope) captures the unmistakable magic of Hermanos Gutiérrez: Alejandro’s hypnotic D–B–G ostinato cascades down Gm–F–Eb–D7 into crying double-stops and a soaring upper-neck solo, while Estevan anchors the pulse with warm clean electric bass-stab-mute rhythm.',
    electroAcousticTip:
      'Dial a warm clean electric guitar tone (neck or middle single-coil) with lush vintage spring reverb (~48%) and gentle optical tremolo (~30% depth). Let Alejandro’s fingerpicked D–B–G ostinato and G+B double-stops ring smoothly while Estevan keeps beat-2 muted chops crisp and tight.',
    chords: ESPERANZA_CHORDS,
    tracks: {
      lead: {
        role: 'lead',
        guitarist: 'Alejandro Gutiérrez',
        label: 'Lead Guitar',
        pickingStyle: 'fingerstyle',
        measures: ESPERANZA_LEAD,
      },
      rhythm: {
        role: 'rhythm',
        guitarist: 'Estevan Gutiérrez',
        label: 'Rhythm Guitar',
        pickingStyle: 'pick',
        measures: ESPERANZA_RHYTHM,
      },
    },
  },
  {
    id: 'el-jardin',
    albumId: 'eternamente',
    trackNumber: 2,
    title: 'El Jardín',
    durationLabel: '3:20',
    key: 'F Minor',
    bpm: 95,
    timeSignature: [4, 4],
    tuning: 'standard',
    difficulty: 'Intermediate',
    mood: 'Intimate Courtyard • Percussive Slap • Shimmering Triads',
    story:
      'Opening with stacked F-minor triads climbing across the D, G, and B strings, "El Jardín" locks into Estevan’s hypnotic percussive bass-slap groove while Alejandro floats high shimmering tremolo intervals overhead.',
    electroAcousticTip:
      'Set a warm clean electric guitar tone on the neck pickup with vintage spring reverb (~45%) and gentle optical tremolo (~30%) so Alejandro’s stacked intro triads and high D:15/G:13 pulses bloom while Estevan’s muted slaps stay crisp.',
    chords: EL_JARDIN_CHORDS,
    tracks: {
      lead: {
        role: 'lead',
        guitarist: 'Alejandro Gutiérrez',
        label: 'Lead Guitar',
        pickingStyle: 'fingerstyle',
        measures: EL_JARDIN_LEAD,
      },
      rhythm: {
        role: 'rhythm',
        guitarist: 'Estevan Gutiérrez',
        label: 'Rhythm Guitar',
        pickingStyle: 'fingerstyle',
        measures: EL_JARDIN_RHYTHM,
      },
    },
  },
  {
    id: 'hijos-del-sol',
    albumId: 'eternamente',
    trackNumber: 3,
    title: 'Hijos Del Sol',
    durationLabel: '2:56',
    key: 'A Minor',
    bpm: 135,
    timeSignature: [4, 4],
    tuning: 'standard',
    difficulty: 'Intermediate',
    mood: 'Sun-Drenched • Syncopated Latin Groove • Soaring Lead',
    story:
      'Sparked by an unmistakable E7#9 chord shimmer and open Am/Dm arpeggio intro, "Hijos Del Sol" rides Estevan’s syncopated Am–G–D/F#–F–E bass-and-mute groove underneath Alejandro’s soaring upper-neck melody lines.',
    electroAcousticTip:
      'Use a bright, glassy clean electric tone (middle/bridge single-coil) with spring reverb (~40%) and light slapback delay. Keep Estevan’s descending bass line steady and punchy while letting Alejandro’s high B:12–15 phrases sing.',
    chords: HIJOS_CHORDS,
    tracks: {
      lead: {
        role: 'lead',
        guitarist: 'Alejandro Gutiérrez',
        label: 'Lead Guitar',
        pickingStyle: 'pick',
        measures: HIJOS_LEAD,
      },
      rhythm: {
        role: 'rhythm',
        guitarist: 'Estevan Gutiérrez',
        label: 'Rhythm Guitar',
        pickingStyle: 'pick',
        measures: HIJOS_RHYTHM,
      },
    },
  },
  {
    id: 'el-mar',
    albumId: 'eternamente',
    trackNumber: 4,
    title: 'El Mar',
    durationLabel: '2:55',
    key: 'C# Minor',
    bpm: 90,
    timeSignature: [4, 4],
    tuning: 'standard',
    difficulty: 'Intermediate',
    mood: 'Rolling Tidal Sway • Hypnotic • Atmospheric',
    story:
      'Evoking slow Pacific swells in C# minor, "El Mar" alternates Alejandro’s sliding G-string chorus theme with shimmering let-ring wave arpeggios above Estevan’s gentle concert-pitch C#m–F#m–B–G# tidal sway.',
    electroAcousticTip:
      'Dial a velvety clean electric guitar tone with lush spring reverb (~55%) and slow optical tremolo (~35% depth, ~3.2 Hz) so the verse arpeggios and sliding chorus notes wash together like ocean tide.',
    chords: EL_MAR_CHORDS,
    tracks: {
      lead: {
        role: 'lead',
        guitarist: 'Alejandro Gutiérrez',
        label: 'Lead Guitar',
        pickingStyle: 'pick',
        measures: EL_MAR_LEAD,
      },
      rhythm: {
        role: 'rhythm',
        guitarist: 'Estevan Gutiérrez',
        label: 'Rhythm Guitar',
        pickingStyle: 'pick',
        measures: EL_MAR_RHYTHM,
      },
    },
  },
  {
    id: 'western-bronco',
    albumId: 'eternamente',
    trackNumber: 5,
    title: 'Western Bronco',
    durationLabel: '3:14',
    key: 'E Minor / B Minor',
    bpm: 104,
    timeSignature: [4, 4],
    tuning: 'standard',
    difficulty: 'Intermediate',
    mood: 'Galloping Desert Shuffle • Spaghetti Western • Twangy',
    story:
      'Opening with a haunting B-string bend, "Western Bronco" charges across an Em–Bm–G–A frontier gallop: Alejandro locks into gritty A-string/D-string western riffs and open-string desert pedals over Estevan’s driving muted shuffle.',
    electroAcousticTip:
      'Select the bridge pickup for crisp spaghetti-western twang with snappy slapback delay (~120 ms) and medium spring reverb (~40%). Keep Estevan’s palm-muted bass tight against the bridge saddle.',
    chords: BRONCO_CHORDS,
    tracks: {
      lead: {
        role: 'lead',
        guitarist: 'Alejandro Gutiérrez',
        label: 'Lead Guitar',
        pickingStyle: 'pick',
        measures: BRONCO_LEAD,
      },
      rhythm: {
        role: 'rhythm',
        guitarist: 'Estevan Gutiérrez',
        label: 'Rhythm Guitar',
        pickingStyle: 'pick',
        measures: BRONCO_RHYTHM,
      },
    },
  },
  {
    id: 'mi-amor',
    albumId: 'eternamente',
    trackNumber: 6,
    title: 'Mi Amor',
    durationLabel: '4:26',
    key: 'A Minor',
    bpm: 136,
    timeSignature: [4, 4],
    tuning: 'standard',
    difficulty: 'Intermediate',
    mood: 'Romantic Nostalgic Cumbia • Bolero Groove • Singing Solos',
    story:
      'Beginning with a tender Am–G–F–E7 arpeggio, "Mi Amor" blossoms into a classic Latin cumbia-bolero groove (Dm–Am–Em7–Am) where Estevan’s crisp offbeat chord stabs lift Alejandro’s two lyrical upper-register solos.',
    electroAcousticTip:
      'Use a warm clean electric tone with vintage spring reverb (~45%) and subtle slapback delay. Keep Estevan’s offbeat Dm/Am/Em7 barre stabs snappy and muted between hits while Alejandro’s high 12th–15th fret lines glide smoothly.',
    chords: MI_AMOR_CHORDS,
    tracks: {
      lead: {
        role: 'lead',
        guitarist: 'Alejandro Gutiérrez',
        label: 'Lead Guitar',
        pickingStyle: 'pick',
        measures: MI_AMOR_LEAD,
      },
      rhythm: {
        role: 'rhythm',
        guitarist: 'Estevan Gutiérrez',
        label: 'Rhythm Guitar',
        pickingStyle: 'pick',
        measures: MI_AMOR_RHYTHM,
      },
    },
  },
];
