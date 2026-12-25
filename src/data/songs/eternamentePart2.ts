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

/** Compact builder for a single TabNote ensuring strict fret/finger invariants */
function n(
  beat: number,
  duration: number,
  string: StringNumber,
  fret: number,
  finger: FingerNumber,
  pick: PickAction,
  opts?: {
    technique?: Technique;
    slideTo?: number;
    barre?: number;
    velocity?: number;
  }
): TabNote {
  const resolvedFinger: FingerNumber = fret === 0 ? 0 : finger === 0 ? 1 : finger;
  return {
    beat,
    duration,
    string,
    fret,
    finger: resolvedFinger,
    pick,
    ...(opts?.technique ? { technique: opts.technique } : {}),
    ...(opts?.slideTo !== undefined ? { slideTo: opts.slideTo } : {}),
    ...(opts?.barre !== undefined ? { barre: opts.barre } : {}),
    velocity: opts?.velocity ?? 0.78,
  };
}

/** Playable chord shape definition for ergonomic rhythm voicings */
interface RhythmVoicing {
  /** Strings to pluck in order: [bass, altBass, lowMid, mid, highMid, high] */
  bass: [StringNumber, number, FingerNumber];
  altBass: [StringNumber, number, FingerNumber];
  inner: [StringNumber, number, FingerNumber];
  mid: [StringNumber, number, FingerNumber];
  high: [StringNumber, number, FingerNumber];
  barre?: number;
}

function vNote(
  beat: number,
  duration: number,
  pos: [StringNumber, number, FingerNumber],
  pick: PickAction,
  velocity: number,
  barre?: number,
  technique?: Technique
): TabNote {
  const [string, fret, finger] = pos;
  return n(beat, duration, string, fret, finger, pick, {
    barre: barre && fret === barre ? barre : undefined,
    velocity,
    technique,
  });
}

/** Warm meditative 8th-note fingerpicked arpeggio (p-i-m-a-m-i-p-m) */
function arpMeditative(v: RhythmVoicing, vel = 0.68): TabNote[] {
  return [
    vNote(0, 1.5, v.bass, 'p', vel + 0.08, v.barre, 'letRing'),
    vNote(0.5, 1.0, v.inner, 'i', vel - 0.04, v.barre, 'letRing'),
    vNote(1.0, 1.0, v.mid, 'm', vel, v.barre, 'letRing'),
    vNote(1.5, 1.0, v.high, 'a', vel + 0.02, v.barre, 'letRing'),
    vNote(2.0, 1.5, v.altBass, 'p', vel + 0.04, v.barre, 'letRing'),
    vNote(2.5, 1.0, v.mid, 'm', vel - 0.02, v.barre, 'letRing'),
    vNote(3.0, 1.0, v.inner, 'i', vel - 0.04, v.barre, 'letRing'),
    vNote(3.5, 0.5, v.high, 'a', vel - 0.05, v.barre, 'letRing'),
  ];
}

/** Fuller fingerstyle arpeggio with gentle beat-2 chordal bloom */
function arpBloom(v: RhythmVoicing, vel = 0.74): TabNote[] {
  return [
    vNote(0, 1.5, v.bass, 'p', vel + 0.08, v.barre, 'letRing'),
    vNote(0.5, 1.0, v.inner, 'i', vel - 0.04, v.barre, 'letRing'),
    vNote(1.0, 1.0, v.mid, 'm', vel, v.barre, 'letRing'),
    vNote(1.5, 1.0, v.high, 'a', vel + 0.03, v.barre, 'letRing'),
    vNote(2.0, 1.0, v.altBass, 'p', vel + 0.04, v.barre, 'letRing'),
    vNote(2.0, 1.0, v.mid, 'm', vel, v.barre, 'letRing'),
    vNote(2.0, 1.0, v.high, 'a', vel + 0.02, v.barre, 'letRing'),
    vNote(3.0, 1.0, v.inner, 'i', vel - 0.04, v.barre, 'letRing'),
    vNote(3.5, 0.5, v.mid, 'm', vel - 0.06, v.barre, 'letRing'),
  ];
}

/** Whisper-soft acoustic ballad thumb-finger pattern */
function arpWhisper(v: RhythmVoicing, vel = 0.56): TabNote[] {
  return [
    vNote(0, 2.0, v.bass, 'p', vel + 0.06, v.barre, 'letRing'),
    vNote(0.5, 1.5, v.inner, 'i', vel - 0.04, v.barre, 'letRing'),
    vNote(1.0, 1.5, v.mid, 'm', vel - 0.02, v.barre, 'letRing'),
    vNote(1.5, 1.5, v.high, 'a', vel, v.barre, 'letRing'),
    vNote(2.0, 1.5, v.altBass, 'p', vel + 0.02, v.barre, 'letRing'),
    vNote(2.5, 1.0, v.inner, 'i', vel - 0.05, v.barre, 'letRing'),
    vNote(3.0, 1.0, v.mid, 'm', vel - 0.03, v.barre, 'letRing'),
  ];
}

/** Dignified western stride with crisp percussive muted backbeats on beats 1 and 3 */
function strideMuted(v: RhythmVoicing, vel = 0.78): TabNote[] {
  return [
    vNote(0, 1.0, v.bass, 'p', vel + 0.08, v.barre),
    vNote(1.0, 0.4, v.inner, 'down', vel - 0.08, v.barre, 'muted'),
    vNote(1.0, 0.4, v.mid, 'down', vel - 0.08, v.barre, 'muted'),
    vNote(1.5, 0.5, v.mid, 'up', vel - 0.02, v.barre),
    vNote(1.5, 0.5, v.high, 'up', vel, v.barre),
    vNote(2.0, 1.0, v.altBass, 'p', vel + 0.04, v.barre),
    vNote(2.5, 0.5, v.inner, 'i', vel - 0.04, v.barre),
    vNote(3.0, 0.4, v.inner, 'down', vel - 0.06, v.barre, 'muted'),
    vNote(3.0, 0.4, v.mid, 'down', vel - 0.06, v.barre, 'muted'),
    vNote(3.5, 0.5, v.mid, 'up', vel - 0.04, v.barre),
    vNote(3.5, 0.5, v.high, 'up', vel - 0.02, v.barre),
  ];
}

/** Vintage Latin bolero accompaniment: deep bass + warm syncopated chord clusters */
function boleroClassic(v: RhythmVoicing, vel = 0.72): TabNote[] {
  return [
    vNote(0, 1.0, v.bass, 'p', vel + 0.08, v.barre, 'letRing'),
    vNote(0.5, 0.5, v.inner, 'i', vel - 0.04, v.barre),
    vNote(1.0, 0.5, v.mid, 'm', vel, v.barre),
    vNote(1.0, 0.5, v.high, 'a', vel + 0.02, v.barre),
    vNote(1.5, 0.5, v.inner, 'i', vel - 0.05, v.barre),
    vNote(2.0, 1.0, v.altBass, 'p', vel + 0.04, v.barre, 'letRing'),
    vNote(2.5, 0.5, v.mid, 'm', vel, v.barre),
    vNote(2.5, 0.5, v.high, 'a', vel + 0.02, v.barre),
    vNote(3.0, 0.5, v.bass, 'p', vel + 0.02, v.barre),
    vNote(3.5, 0.5, v.inner, 'i', vel - 0.04, v.barre),
    vNote(3.5, 0.5, v.mid, 'm', vel - 0.02, v.barre),
  ];
}

/** Slow warm rolled sustaining chord for intros/outros (distinct string beats or simultaneous safe roll) */
function rolledChord(v: RhythmVoicing, vel = 0.72): TabNote[] {
  const used = new Set<StringNumber>();
  const entries: Array<[StringNumber, number, FingerNumber, PickAction]> = [];
  const candidates: Array<[StringNumber, number, FingerNumber, PickAction]> = [
    [...v.bass, 'p'],
    [...v.altBass, 'p'],
    [...v.inner, 'i'],
    [...v.mid, 'm'],
    [...v.high, 'a'],
  ];
  for (const c of candidates) {
    if (!used.has(c[0])) {
      used.add(c[0]);
      entries.push(c);
    }
  }
  return entries.map(([str, fret, finger, pick], idx) =>
    n(idx * 0.08, 3.8 - idx * 0.08, str, fret, finger, pick, {
      barre: v.barre && fret === v.barre ? v.barre : undefined,
      technique: 'letRing',
      velocity: vel + (idx === 0 ? 0.06 : 0),
    })
  );
}

function makeMeasure(
  index: number,
  chord: string,
  notes: TabNote[],
  section?: string
): Measure {
  return {
    index,
    ...(section ? { section } : {}),
    chord,
    notes,
  };
}

// ============================================================================
// SHARED CHORD DIAGRAMS & ERGONOMIC VOICINGS
// ============================================================================

const CHORD_D: ChordDiagram = {
  name: 'D',
  frets: [-1, -1, 0, 2, 3, 2],
  fingers: [0, 0, 0, 1, 3, 2],
};
const CHORD_BM: ChordDiagram = {
  name: 'Bm',
  frets: [-1, 2, 4, 4, 3, 2],
  fingers: [0, 1, 3, 4, 2, 1],
  barre: { fret: 2, fromString: 5, toString: 1 },
};
const CHORD_G: ChordDiagram = {
  name: 'G',
  frets: [3, 2, 0, 0, 3, 3],
  fingers: [2, 1, 0, 0, 3, 4],
};
const CHORD_A: ChordDiagram = {
  name: 'A',
  frets: [-1, 0, 2, 2, 2, 0],
  fingers: [0, 0, 1, 2, 3, 0],
};
const CHORD_EM: ChordDiagram = {
  name: 'Em',
  frets: [0, 2, 2, 0, 0, 0],
  fingers: [0, 2, 3, 0, 0, 0],
};
const CHORD_FSHARP7: ChordDiagram = {
  name: 'F#7',
  frets: [2, 4, 2, 3, 2, 2],
  fingers: [1, 3, 1, 2, 1, 1],
  barre: { fret: 2, fromString: 6, toString: 1 },
};
const CHORD_C: ChordDiagram = {
  name: 'C',
  frets: [-1, 3, 2, 0, 1, 0],
  fingers: [0, 3, 2, 0, 1, 0],
};
const CHORD_AM: ChordDiagram = {
  name: 'Am',
  frets: [-1, 0, 2, 2, 1, 0],
  fingers: [0, 0, 2, 3, 1, 0],
};
const CHORD_B7: ChordDiagram = {
  name: 'B7',
  frets: [-1, 2, 1, 2, 0, 2],
  fingers: [0, 2, 1, 3, 0, 4],
};
const CHORD_FM: ChordDiagram = {
  name: 'Fm',
  frets: [1, 3, 3, 1, 1, 1],
  fingers: [1, 3, 4, 1, 1, 1],
  barre: { fret: 1, fromString: 6, toString: 1 },
};
const CHORD_C7: ChordDiagram = {
  name: 'C7',
  frets: [-1, 3, 2, 3, 1, 0],
  fingers: [0, 3, 2, 4, 1, 0],
};
const CHORD_BBM: ChordDiagram = {
  name: 'Bbm',
  frets: [-1, 1, 3, 3, 2, 1],
  fingers: [0, 1, 3, 4, 2, 1],
  barre: { fret: 1, fromString: 5, toString: 1 },
};
const CHORD_EB: ChordDiagram = {
  name: 'Eb',
  frets: [-1, -1, 1, 3, 4, 3],
  fingers: [0, 0, 1, 2, 4, 3],
};
const CHORD_AB: ChordDiagram = {
  name: 'Ab',
  frets: [4, 6, 6, 5, 4, 4],
  fingers: [1, 3, 4, 2, 1, 1],
  barre: { fret: 4, fromString: 6, toString: 1 },
  baseFret: 4,
};
const CHORD_G_BARRE3: ChordDiagram = {
  name: 'G',
  frets: [3, 5, 5, 4, 3, 3],
  fingers: [1, 3, 4, 2, 1, 1],
  barre: { fret: 3, fromString: 6, toString: 1 },
  baseFret: 3,
};
const CHORD_A_BARRE5: ChordDiagram = {
  name: 'A',
  frets: [5, 7, 7, 6, 5, 5],
  fingers: [1, 3, 4, 2, 1, 1],
  barre: { fret: 5, fromString: 6, toString: 1 },
  baseFret: 5,
};
const CHORD_BM7_BARRE7: ChordDiagram = {
  name: 'Bm7',
  frets: [7, 9, 7, 7, 7, 7],
  fingers: [1, 3, 1, 1, 1, 1],
  barre: { fret: 7, fromString: 6, toString: 1 },
  baseFret: 7,
};
const CHORD_D_POS7: ChordDiagram = {
  name: 'D',
  frets: [10, 9, 7, 7, 7, -1],
  fingers: [4, 3, 1, 1, 1, 0],
  barre: { fret: 7, fromString: 4, toString: 2 },
  baseFret: 7,
};
const CHORD_AM_BARRE5: ChordDiagram = {
  name: 'Am',
  frets: [5, 7, 7, 5, 5, 5],
  fingers: [1, 3, 4, 1, 1, 1],
  barre: { fret: 5, fromString: 6, toString: 1 },
  baseFret: 5,
};
const CHORD_D7_POS3: ChordDiagram = {
  name: 'D7',
  frets: [-1, 5, 4, 5, 3, -1],
  fingers: [0, 3, 2, 4, 1, 0],
  baseFret: 3,
};
const CHORD_CMAJ7_BARRE8: ChordDiagram = {
  name: 'Cmaj7',
  frets: [8, 10, 9, 9, 8, 8],
  fingers: [1, 4, 2, 3, 1, 1],
  barre: { fret: 8, fromString: 6, toString: 1 },
  baseFret: 8,
};
const CHORD_B7_BARRE7: ChordDiagram = {
  name: 'B7',
  frets: [7, 9, 7, 8, 7, 7],
  fingers: [1, 3, 1, 2, 1, 1],
  barre: { fret: 7, fromString: 6, toString: 1 },
  baseFret: 7,
};
const CHORD_FSHARPM_CSHARP: ChordDiagram = {
  name: 'F#m/C#',
  frets: [-1, 4, 2, 2, 2, -1],
  fingers: [0, 3, 1, 1, 1, 0],
  barre: { fret: 2, fromString: 4, toString: 2 },
};
const CHORD_GMAJ7_BM7: ChordDiagram = {
  name: 'Gmaj7/Bm7',
  frets: [7, 10, 9, 7, 7, 7],
  fingers: [1, 4, 3, 1, 1, 1],
  barre: { fret: 7, fromString: 6, toString: 1 },
  baseFret: 7,
};

const V_D: RhythmVoicing = {
  bass: [4, 0, 0],
  altBass: [5, 0, 0],
  inner: [3, 2, 1],
  mid: [2, 3, 3],
  high: [1, 2, 2],
};
const V_BM: RhythmVoicing = {
  bass: [5, 2, 1],
  altBass: [4, 4, 3],
  inner: [3, 4, 4],
  mid: [2, 3, 2],
  high: [1, 2, 1],
  barre: 2,
};
const V_G: RhythmVoicing = {
  bass: [6, 3, 2],
  altBass: [4, 0, 0],
  inner: [3, 0, 0],
  mid: [2, 3, 3],
  high: [1, 3, 4],
};
const V_A: RhythmVoicing = {
  bass: [5, 0, 0],
  altBass: [4, 2, 1],
  inner: [3, 2, 2],
  mid: [2, 2, 3],
  high: [1, 0, 0],
};
const V_EM: RhythmVoicing = {
  bass: [6, 0, 0],
  altBass: [4, 2, 3],
  inner: [3, 0, 0],
  mid: [2, 0, 0],
  high: [1, 0, 0],
};
const V_FSHARP7: RhythmVoicing = {
  bass: [6, 2, 1],
  altBass: [4, 2, 1],
  inner: [3, 3, 2],
  mid: [2, 2, 1],
  high: [1, 2, 1],
  barre: 2,
};
const V_C: RhythmVoicing = {
  bass: [5, 3, 3],
  altBass: [4, 2, 2],
  inner: [3, 0, 0],
  mid: [2, 1, 1],
  high: [1, 0, 0],
};
const V_AM: RhythmVoicing = {
  bass: [5, 0, 0],
  altBass: [4, 2, 2],
  inner: [3, 2, 3],
  mid: [2, 1, 1],
  high: [1, 0, 0],
};
const V_B7: RhythmVoicing = {
  bass: [5, 2, 2],
  altBass: [4, 1, 1],
  inner: [3, 2, 3],
  mid: [2, 0, 0],
  high: [1, 2, 4],
};
const V_FM: RhythmVoicing = {
  bass: [6, 1, 1],
  altBass: [4, 3, 4],
  inner: [3, 1, 1],
  mid: [2, 1, 1],
  high: [1, 1, 1],
  barre: 1,
};
const V_C7: RhythmVoicing = {
  bass: [5, 3, 3],
  altBass: [4, 2, 2],
  inner: [3, 3, 4],
  mid: [2, 1, 1],
  high: [1, 0, 0],
};
const V_BBM: RhythmVoicing = {
  bass: [5, 1, 1],
  altBass: [4, 3, 3],
  inner: [3, 3, 4],
  mid: [2, 2, 2],
  high: [1, 1, 1],
  barre: 1,
};
const V_EB: RhythmVoicing = {
  bass: [4, 1, 1],
  altBass: [3, 3, 2],
  inner: [3, 3, 2],
  mid: [2, 4, 4],
  high: [1, 3, 3],
};
const V_AB: RhythmVoicing = {
  bass: [6, 4, 1],
  altBass: [4, 6, 4],
  inner: [3, 5, 2],
  mid: [2, 4, 1],
  high: [1, 4, 1],
  barre: 4,
};

// ============================================================================
// TRACK 7: EL CAMINO DE MI ALMA (20 Measures, D Major / B Minor, 90 BPM)
// ============================================================================

const elCaminoRhythm: Measure[] = [
  // Intro (1..4)
  makeMeasure(1, 'D', arpMeditative(V_D, 0.64), 'Intro'),
  makeMeasure(2, 'Bm', arpMeditative(V_BM, 0.64)),
  makeMeasure(3, 'G', arpMeditative(V_G, 0.66)),
  makeMeasure(4, 'A', arpMeditative(V_A, 0.66)),
  // Theme A (5..8)
  makeMeasure(5, 'D', arpBloom(V_D, 0.72), 'Theme A'),
  makeMeasure(6, 'Bm', arpBloom(V_BM, 0.72)),
  makeMeasure(7, 'G', arpBloom(V_G, 0.74)),
  makeMeasure(8, 'A', arpBloom(V_A, 0.74)),
  // Bridge (9..12)
  makeMeasure(9, 'Em', arpMeditative(V_EM, 0.72), 'Bridge'),
  makeMeasure(10, 'F#7', arpBloom(V_FSHARP7, 0.74)),
  makeMeasure(11, 'Bm', arpBloom(V_BM, 0.72)),
  makeMeasure(12, 'A', arpMeditative(V_A, 0.7)),
  // Theme A' / Solo (13..16)
  makeMeasure(13, 'D', arpBloom(V_D, 0.76), "Theme A' / Solo"),
  makeMeasure(14, 'Bm', arpBloom(V_BM, 0.76)),
  makeMeasure(15, 'G', arpBloom(V_G, 0.78)),
  makeMeasure(16, 'A', arpBloom(V_A, 0.76)),
  // Outro (17..20)
  makeMeasure(17, 'Em', arpMeditative(V_EM, 0.64), 'Outro'),
  makeMeasure(18, 'F#7', arpMeditative(V_FSHARP7, 0.62)),
  makeMeasure(19, 'Bm', arpWhisper(V_BM, 0.58)),
  makeMeasure(20, 'D', rolledChord(V_D, 0.68)),
];

const elCaminoLead: Measure[] = [
  // Intro (1..4): Spacious sunlit opening chime in D major
  makeMeasure(
    1,
    'D',
    [
      n(1.0, 1.5, 2, 7, 1, 'm', { technique: 'slideUp', slideTo: 10, velocity: 0.72 }),
      n(2.5, 1.5, 1, 10, 4, 'a', { technique: 'vibrato', velocity: 0.76 }),
    ],
    'Intro'
  ),
  makeMeasure(2, 'Bm', [
    n(0.5, 1.0, 1, 9, 3, 'a', { velocity: 0.72 }),
    n(1.5, 1.0, 1, 7, 1, 'm', { technique: 'letRing', velocity: 0.74 }),
    n(2.5, 1.5, 2, 7, 1, 'i', { technique: 'vibrato', velocity: 0.7 }),
  ]),
  makeMeasure(3, 'G', [
    n(0.5, 1.0, 2, 8, 2, 'm', { technique: 'slideUp', slideTo: 10, velocity: 0.74 }),
    n(1.5, 1.5, 1, 7, 1, 'a', { technique: 'vibrato', velocity: 0.76 }),
    n(3.0, 1.0, 2, 8, 2, 'm', { velocity: 0.7 }),
  ]),
  makeMeasure(4, 'A', [
    n(0, 1.5, 2, 10, 4, 'm', { technique: 'slideDown', slideTo: 7, velocity: 0.74 }),
    n(1.5, 1.0, 3, 6, 1, 'i', { velocity: 0.7 }),
    n(2.5, 1.5, 2, 5, 1, 'm', { technique: 'vibrato', velocity: 0.74 }),
  ]),
  // Theme A (5..8): Warm singing melody unfolding from D into Bm
  makeMeasure(
    5,
    'D',
    [
      n(0, 1.0, 2, 7, 1, 'm', { velocity: 0.8 }),
      n(1.0, 0.5, 2, 10, 4, 'm', { technique: 'slideUp', slideTo: 12, velocity: 0.82 }),
      n(1.5, 1.5, 1, 10, 1, 'a', { technique: 'vibrato', velocity: 0.84 }),
      n(3.0, 1.0, 2, 10, 2, 'm', { velocity: 0.76 }),
    ],
    'Theme A'
  ),
  makeMeasure(6, 'Bm', [
    n(0, 1.5, 1, 7, 1, 'a', { technique: 'vibrato', velocity: 0.8 }),
    n(1.5, 0.5, 1, 9, 3, 'a', { technique: 'hammerOn', velocity: 0.76 }),
    n(2.0, 0.5, 1, 7, 1, 'a', { technique: 'pullOff', velocity: 0.74 }),
    n(2.5, 1.5, 2, 7, 1, 'm', { technique: 'vibrato', velocity: 0.78 }),
  ]),
  makeMeasure(7, 'G', [
    n(0, 1.0, 3, 7, 1, 'i', { velocity: 0.76 }),
    n(0, 1.0, 2, 8, 2, 'm', { velocity: 0.8 }),
    n(1.0, 1.0, 3, 9, 1, 'i', { velocity: 0.78 }),
    n(1.0, 1.0, 2, 10, 2, 'm', { velocity: 0.82 }),
    n(2.0, 1.5, 2, 12, 4, 'm', { technique: 'vibrato', velocity: 0.84 }),
    n(3.5, 0.5, 2, 10, 2, 'm', { velocity: 0.72 }),
  ]),
  makeMeasure(8, 'A', [
    n(0, 1.5, 1, 9, 3, 'a', { technique: 'vibrato', velocity: 0.82 }),
    n(1.5, 1.0, 2, 10, 4, 'm', { technique: 'slideDown', slideTo: 7, velocity: 0.76 }),
    n(2.5, 1.5, 3, 6, 1, 'i', { technique: 'vibrato', velocity: 0.74 }),
  ]),
  // Bridge (9..12): Reflective B minor phrases with expressive A# leading tone on F#7
  makeMeasure(
    9,
    'Em',
    [
      n(0, 1.0, 2, 8, 2, 'm', { velocity: 0.78 }),
      n(1.0, 1.0, 2, 7, 1, 'm', { velocity: 0.76 }),
      n(2.0, 1.0, 2, 5, 1, 'm', { technique: 'vibrato', velocity: 0.8 }),
      n(3.0, 1.0, 2, 8, 4, 'm', { velocity: 0.74 }),
    ],
    'Bridge'
  ),
  makeMeasure(10, 'F#7', [
    n(0, 1.0, 3, 6, 1, 'i', { velocity: 0.76 }),
    n(1.0, 1.0, 2, 7, 2, 'm', { velocity: 0.8 }),
    n(2.0, 1.5, 1, 6, 1, 'a', { technique: 'vibrato', velocity: 0.84 }),
    n(3.5, 0.5, 1, 9, 4, 'a', { velocity: 0.78 }),
  ]),
  makeMeasure(11, 'Bm', [
    n(0, 1.5, 1, 7, 1, 'a', { technique: 'vibrato', velocity: 0.84 }),
    n(1.5, 1.0, 2, 10, 4, 'm', { velocity: 0.78 }),
    n(2.5, 1.5, 2, 7, 1, 'm', { technique: 'vibrato', velocity: 0.78 }),
  ]),
  makeMeasure(12, 'A', [
    n(0, 1.0, 2, 5, 1, 'm', { velocity: 0.74 }),
    n(1.0, 1.0, 2, 7, 3, 'm', { technique: 'slideUp', slideTo: 10, velocity: 0.78 }),
    n(2.0, 2.0, 1, 9, 2, 'a', { technique: 'vibrato', velocity: 0.82 }),
  ]),
  // Theme A' / Solo (13..16): Soaring upper-neck journey & harmonized double-stops
  makeMeasure(
    13,
    'D',
    [
      n(0, 1.0, 2, 10, 1, 'm', { technique: 'slideUp', slideTo: 12, velocity: 0.82 }),
      n(1.0, 1.0, 1, 10, 1, 'a', { velocity: 0.84 }),
      n(2.0, 1.5, 1, 14, 4, 'a', { technique: 'vibrato', velocity: 0.88 }),
      n(3.5, 0.5, 1, 12, 2, 'a', { velocity: 0.78 }),
    ],
    "Theme A' / Solo"
  ),
  makeMeasure(14, 'Bm', [
    n(0, 1.0, 2, 12, 3, 'm', { velocity: 0.82 }),
    n(0, 1.0, 1, 10, 1, 'a', { velocity: 0.84 }),
    n(1.0, 1.0, 2, 10, 2, 'm', { velocity: 0.8 }),
    n(1.0, 1.0, 1, 9, 1, 'a', { velocity: 0.82 }),
    n(2.0, 1.5, 1, 7, 1, 'a', { technique: 'vibrato', velocity: 0.84 }),
    n(3.5, 0.5, 2, 7, 1, 'm', { velocity: 0.74 }),
  ]),
  makeMeasure(15, 'G', [
    n(0, 1.0, 2, 8, 2, 'm', { velocity: 0.8 }),
    n(0, 1.0, 1, 7, 1, 'a', { velocity: 0.82 }),
    n(1.0, 1.0, 2, 10, 2, 'm', { velocity: 0.82 }),
    n(1.0, 1.0, 1, 10, 3, 'a', { velocity: 0.84 }),
    n(2.0, 1.5, 1, 12, 4, 'a', { technique: 'slideDown', slideTo: 10, velocity: 0.86 }),
    n(3.5, 0.5, 1, 7, 1, 'a', { velocity: 0.76 }),
  ]),
  makeMeasure(16, 'A', [
    n(0, 1.0, 1, 9, 3, 'a', { velocity: 0.82 }),
    n(1.0, 0.5, 1, 10, 4, 'a', { technique: 'hammerOn', velocity: 0.78 }),
    n(1.5, 0.5, 1, 9, 3, 'a', { technique: 'pullOff', velocity: 0.76 }),
    n(2.0, 2.0, 2, 10, 4, 'm', { technique: 'vibrato', velocity: 0.84 }),
  ]),
  // Outro (17..20): Meditative return to open sunlit D major peace
  makeMeasure(
    17,
    'Em',
    [
      n(0.5, 1.5, 1, 7, 1, 'a', { technique: 'vibrato', velocity: 0.72 }),
      n(2.0, 2.0, 2, 8, 2, 'm', { technique: 'letRing', velocity: 0.7 }),
    ],
    'Outro'
  ),
  makeMeasure(18, 'F#7', [
    n(0.5, 1.5, 1, 6, 1, 'a', { technique: 'vibrato', velocity: 0.72 }),
    n(2.0, 2.0, 2, 7, 2, 'm', { technique: 'letRing', velocity: 0.68 }),
  ]),
  makeMeasure(19, 'Bm', [
    n(0, 1.5, 2, 7, 1, 'm', { technique: 'slideDown', slideTo: 3, velocity: 0.68 }),
    n(2.0, 2.0, 3, 4, 2, 'i', { technique: 'vibrato', velocity: 0.66 }),
  ]),
  makeMeasure(20, 'D', [
    n(0, 4.0, 2, 7, 1, 'm', { technique: 'letRing', velocity: 0.7 }),
    n(0, 4.0, 1, 10, 4, 'a', { technique: 'letRing', velocity: 0.74 }),
  ]),
];

// ============================================================================
// TRACK 8: CERCA DE TI (22 Measures, B Minor, 80 BPM, Exact UG & Songsterr)
// ============================================================================

/** Estevan's fingernail-slap G groove: E:3 -> A:5 -> D:5+G:4 -> X slap -> E:0 pickup */
function cercaRhythmG(vel = 0.72): TabNote[] {
  return [
    n(0, 0.5, 6, 3, 1, 'p', { barre: 3, velocity: vel + 0.06 }),
    n(0.5, 0.5, 5, 5, 3, 'p', { velocity: vel }),
    n(1.0, 0.5, 4, 5, 4, 'i', { velocity: vel + 0.02 }),
    n(1.0, 0.5, 3, 4, 2, 'm', { velocity: vel + 0.02 }),
    n(1.5, 0.4, 4, 5, 4, 'down', { technique: 'muted', velocity: vel - 0.1 }),
    n(1.5, 0.4, 3, 4, 2, 'down', { technique: 'muted', velocity: vel - 0.1 }),
    n(2.0, 0.5, 6, 3, 1, 'p', { barre: 3, velocity: vel + 0.04 }),
    n(2.5, 0.5, 4, 5, 4, 'i', { velocity: vel }),
    n(2.5, 0.5, 3, 4, 2, 'm', { velocity: vel }),
    n(3.0, 0.4, 4, 5, 4, 'down', { technique: 'muted', velocity: vel - 0.1 }),
    n(3.0, 0.4, 3, 4, 2, 'down', { technique: 'muted', velocity: vel - 0.1 }),
    n(3.5, 0.5, 6, 0, 0, 'p', { velocity: vel - 0.04 }),
  ];
}

/** Estevan's G -> A slide bar: E:3 A:5 D:5+G:4 X -> slide E:3/5 -> D:7+G:6 X E:0 */
function cercaRhythmGtoA(vel = 0.74): TabNote[] {
  return [
    n(0, 0.5, 6, 3, 1, 'p', { barre: 3, velocity: vel + 0.06 }),
    n(0.5, 0.5, 5, 5, 3, 'p', { velocity: vel }),
    n(1.0, 0.5, 4, 5, 4, 'i', { velocity: vel + 0.02 }),
    n(1.0, 0.5, 3, 4, 2, 'm', { velocity: vel + 0.02 }),
    n(1.5, 0.4, 4, 5, 4, 'down', { technique: 'muted', velocity: vel - 0.1 }),
    n(1.5, 0.4, 3, 4, 2, 'down', { technique: 'muted', velocity: vel - 0.1 }),
    n(2.0, 0.5, 6, 3, 1, 'p', { technique: 'slideUp', slideTo: 5, velocity: vel + 0.06 }),
    n(2.5, 0.5, 4, 7, 3, 'i', { velocity: vel + 0.02 }),
    n(2.5, 0.5, 3, 6, 2, 'm', { velocity: vel + 0.02 }),
    n(3.0, 0.4, 4, 7, 3, 'down', { technique: 'muted', velocity: vel - 0.1 }),
    n(3.0, 0.4, 3, 6, 2, 'down', { technique: 'muted', velocity: vel - 0.1 }),
    n(3.5, 0.5, 6, 0, 0, 'p', { velocity: vel - 0.04 }),
  ];
}

/** Estevan's Bm7 fret-7 fingernail-slap bar: E:7 -> A:9 -> D:7+G:7 -> X slap -> E:0 */
function cercaRhythmBm7(vel = 0.72, endOnA = false): TabNote[] {
  return [
    n(0, 0.5, 6, 7, 1, 'p', { barre: 7, velocity: vel + 0.06 }),
    n(0.5, 0.5, 5, 9, 3, 'p', { velocity: vel }),
    n(1.0, 0.5, 4, 7, 1, 'i', { barre: 7, velocity: vel + 0.02 }),
    n(1.0, 0.5, 3, 7, 1, 'm', { barre: 7, velocity: vel + 0.02 }),
    n(1.5, 0.4, 4, 7, 1, 'down', { barre: 7, technique: 'muted', velocity: vel - 0.1 }),
    n(1.5, 0.4, 3, 7, 1, 'down', { barre: 7, technique: 'muted', velocity: vel - 0.1 }),
    n(2.0, 0.5, 6, 7, 1, 'p', { barre: 7, velocity: vel + 0.04 }),
    n(2.5, 0.5, 4, 7, 1, 'i', { barre: 7, velocity: vel }),
    n(2.5, 0.5, 3, 7, 1, 'm', { barre: 7, velocity: vel }),
    n(3.0, 0.4, 4, 7, 1, 'down', { barre: 7, technique: 'muted', velocity: vel - 0.1 }),
    n(3.0, 0.4, 3, 7, 1, 'down', { barre: 7, technique: 'muted', velocity: vel - 0.1 }),
    ...(endOnA
      ? [
          n(3.5, 0.5, 4, 7, 3, 'i', { velocity: vel }),
          n(3.5, 0.5, 3, 6, 2, 'm', { velocity: vel }),
        ]
      : [n(3.5, 0.5, 6, 0, 0, 'p', { velocity: vel - 0.04 })]),
  ];
}

const cercaRhythm: Measure[] = [
  // Intro (1..4): Subtle low-register bass pulse supporting the iconic chord-melody intro
  makeMeasure(
    1,
    'G',
    [
      n(0, 1.5, 6, 3, 1, 'p', { technique: 'letRing', velocity: 0.62 }),
      n(1.5, 1.0, 5, 5, 3, 'p', { technique: 'letRing', velocity: 0.58 }),
      n(2.5, 1.5, 6, 5, 1, 'p', { technique: 'letRing', velocity: 0.64 }),
    ],
    'Intro'
  ),
  makeMeasure(2, 'Bm7', [
    n(0, 2.0, 6, 7, 1, 'p', { technique: 'letRing', velocity: 0.64 }),
    n(2.0, 2.0, 5, 9, 3, 'p', { technique: 'letRing', velocity: 0.6 }),
  ]),
  makeMeasure(3, 'G', [
    n(0, 1.5, 6, 3, 1, 'p', { technique: 'letRing', velocity: 0.64 }),
    n(1.5, 1.0, 5, 5, 3, 'p', { technique: 'letRing', velocity: 0.6 }),
    n(2.5, 1.5, 6, 5, 1, 'p', { technique: 'letRing', velocity: 0.66 }),
  ]),
  makeMeasure(4, 'Bm7', [
    n(0, 2.0, 6, 7, 1, 'p', { technique: 'letRing', velocity: 0.64 }),
    n(2.0, 1.0, 6, 10, 4, 'p', { technique: 'letRing', velocity: 0.66 }),
    n(3.0, 1.0, 6, 5, 1, 'p', { technique: 'letRing', velocity: 0.64 }),
  ]),
  // Verse 1 (5..9): Estevan's exact fingernail-slap loop (G -> G -> G/A -> Bm7 -> Bm7/A)
  makeMeasure(5, 'G', cercaRhythmG(0.72), 'Verse 1'),
  makeMeasure(6, 'G', cercaRhythmG(0.72)),
  makeMeasure(7, 'A', cercaRhythmGtoA(0.74)),
  makeMeasure(8, 'Bm7', cercaRhythmBm7(0.72, false)),
  makeMeasure(9, 'Bm7', cercaRhythmBm7(0.72, true)),
  // Verse 2 (10..14)
  makeMeasure(10, 'G', cercaRhythmG(0.74), 'Verse 2'),
  makeMeasure(11, 'G', cercaRhythmG(0.74)),
  makeMeasure(12, 'A', cercaRhythmGtoA(0.76)),
  makeMeasure(13, 'Bm7', cercaRhythmBm7(0.74, false)),
  makeMeasure(14, 'Bm7', cercaRhythmBm7(0.74, true)),
  // Verse 3 Climax (15..19)
  makeMeasure(15, 'G', cercaRhythmG(0.76), 'Verse 3 / Climax'),
  makeMeasure(16, 'G', cercaRhythmG(0.76)),
  makeMeasure(17, 'A', cercaRhythmGtoA(0.78)),
  makeMeasure(18, 'Bm7', cercaRhythmBm7(0.74, false)),
  makeMeasure(19, 'Bm7', cercaRhythmBm7(0.72, true)),
  // Outro (20..22): Tender return to G -> A -> Bm7 barre 7
  makeMeasure(20, 'G', cercaRhythmG(0.64), 'Outro'),
  makeMeasure(21, 'A', cercaRhythmGtoA(0.64)),
  makeMeasure(22, 'Bm7', [
    n(0, 4.0, 6, 7, 1, 'p', { barre: 7, technique: 'letRing', velocity: 0.66 }),
    n(0.08, 3.9, 5, 9, 3, 'p', { technique: 'letRing', velocity: 0.62 }),
    n(0.16, 3.8, 4, 7, 1, 'i', { barre: 7, technique: 'letRing', velocity: 0.62 }),
    n(0.24, 3.7, 3, 7, 1, 'm', { barre: 7, technique: 'letRing', velocity: 0.64 }),
    n(0.32, 3.6, 2, 7, 1, 'a', { barre: 7, technique: 'letRing', velocity: 0.66 }),
  ]),
];

const cercaLead: Measure[] = [
  // Intro (1..4): Exact UG & Songsterr iconic chord-melody intro
  makeMeasure(
    1,
    'G',
    [
      n(0, 1.0, 4, 5, 3, 'p', { technique: 'letRing', velocity: 0.74 }),
      n(0, 1.0, 3, 4, 2, 'i', { technique: 'letRing', velocity: 0.74 }),
      n(0, 1.0, 2, 3, 1, 'm', { technique: 'letRing', velocity: 0.78 }),
      n(1.0, 0.5, 2, 3, 1, 'm', { velocity: 0.74 }),
      n(1.5, 0.5, 2, 5, 3, 'm', { technique: 'hammerOn', velocity: 0.76 }),
      n(2.0, 0.5, 2, 5, 1, 'm', { technique: 'slideUp', slideTo: 7, velocity: 0.78 }),
      n(2.5, 1.0, 4, 7, 3, 'p', { technique: 'letRing', velocity: 0.74 }),
      n(2.5, 1.0, 3, 6, 2, 'i', { technique: 'letRing', velocity: 0.74 }),
      n(2.5, 1.0, 2, 7, 4, 'm', { technique: 'letRing', velocity: 0.78 }),
      n(3.5, 0.5, 2, 5, 1, 'm', { technique: 'letRing', velocity: 0.72 }),
    ],
    'Intro'
  ),
  makeMeasure(2, 'Bm7', [
    n(0, 1.5, 6, 7, 1, 'p', { barre: 7, technique: 'letRing', velocity: 0.74 }),
    n(0, 1.5, 5, 9, 3, 'p', { technique: 'letRing', velocity: 0.72 }),
    n(0, 1.5, 4, 7, 1, 'i', { barre: 7, technique: 'letRing', velocity: 0.72 }),
    n(0, 1.5, 3, 7, 1, 'm', { barre: 7, technique: 'letRing', velocity: 0.74 }),
    n(0, 1.5, 2, 7, 1, 'a', { barre: 7, technique: 'letRing', velocity: 0.76 }),
    n(1.5, 0.5, 3, 7, 1, 'i', { barre: 7, velocity: 0.74 }),
    n(2.0, 0.5, 3, 9, 3, 'i', { technique: 'hammerOn', velocity: 0.76 }),
    n(2.5, 0.5, 2, 7, 1, 'm', { barre: 7, velocity: 0.78 }),
    n(3.0, 0.35, 3, 9, 3, 'i', { velocity: 0.74 }),
    n(3.35, 0.3, 3, 7, 1, 'i', { barre: 7, velocity: 0.72 }),
    n(3.65, 0.35, 3, 9, 3, 'i', { technique: 'slideDown', slideTo: 0, velocity: 0.7 }),
  ]),
  makeMeasure(3, 'G', [
    n(0, 1.0, 4, 5, 3, 'p', { technique: 'letRing', velocity: 0.74 }),
    n(0, 1.0, 3, 4, 2, 'i', { technique: 'letRing', velocity: 0.74 }),
    n(0, 1.0, 2, 3, 1, 'm', { barre: 3, technique: 'letRing', velocity: 0.76 }),
    n(0, 1.0, 1, 3, 1, 'a', { barre: 3, technique: 'letRing', velocity: 0.8 }),
    n(1.0, 0.5, 1, 3, 1, 'a', { velocity: 0.76 }),
    n(1.5, 0.5, 1, 5, 3, 'a', { technique: 'hammerOn', velocity: 0.78 }),
    n(2.0, 0.5, 1, 5, 1, 'a', { technique: 'slideUp', slideTo: 7, velocity: 0.8 }),
    n(2.5, 1.0, 4, 7, 3, 'p', { technique: 'letRing', velocity: 0.74 }),
    n(2.5, 1.0, 3, 6, 2, 'i', { technique: 'letRing', velocity: 0.74 }),
    n(2.5, 1.0, 2, 5, 1, 'm', { technique: 'letRing', velocity: 0.76 }),
    n(2.5, 1.0, 1, 7, 4, 'a', { technique: 'letRing', velocity: 0.8 }),
    n(3.5, 0.5, 1, 5, 1, 'a', { technique: 'letRing', velocity: 0.74 }),
  ]),
  makeMeasure(4, 'Bm7', [
    n(0, 1.0, 6, 7, 1, 'p', { barre: 7, technique: 'letRing', velocity: 0.74 }),
    n(0, 1.0, 5, 9, 3, 'p', { technique: 'letRing', velocity: 0.72 }),
    n(0, 1.0, 4, 7, 1, 'i', { barre: 7, technique: 'letRing', velocity: 0.72 }),
    n(0, 1.0, 3, 7, 1, 'm', { barre: 7, technique: 'letRing', velocity: 0.74 }),
    n(0, 1.0, 2, 7, 1, 'a', { barre: 7, technique: 'letRing', velocity: 0.76 }),
    n(1.0, 0.5, 3, 7, 1, 'i', { barre: 7, velocity: 0.74 }),
    n(1.5, 0.5, 3, 9, 3, 'i', { technique: 'hammerOn', velocity: 0.76 }),
    n(2.0, 1.0, 6, 10, 4, 'p', { technique: 'letRing', velocity: 0.76 }),
    n(2.0, 1.0, 5, 9, 3, 'p', { technique: 'letRing', velocity: 0.74 }),
    n(2.0, 1.0, 4, 7, 1, 'i', { barre: 7, technique: 'letRing', velocity: 0.74 }),
    n(2.0, 1.0, 3, 7, 1, 'm', { barre: 7, technique: 'letRing', velocity: 0.76 }),
    n(3.0, 1.0, 6, 5, 1, 'p', { barre: 5, technique: 'letRing', velocity: 0.74 }),
    n(3.0, 1.0, 5, 7, 3, 'p', { technique: 'letRing', velocity: 0.72 }),
    n(3.0, 1.0, 4, 7, 4, 'i', { technique: 'letRing', velocity: 0.72 }),
    n(3.0, 1.0, 3, 6, 2, 'm', { technique: 'letRing', velocity: 0.74 }),
  ]),
  // Verse 1 (5..9): Alejandro's exact concert-pitch melody (UG Capo-2 + 2 frets)
  makeMeasure(
    5,
    'G',
    [
      n(0.5, 0.5, 4, 4, 1, 'i', { velocity: 0.76 }),
      n(1.0, 1.0, 4, 7, 4, 'i', { technique: 'hammerOn', velocity: 0.78 }),
      n(2.0, 2.0, 3, 4, 1, 'm', { technique: 'vibrato', velocity: 0.8 }),
    ],
    'Verse 1'
  ),
  makeMeasure(6, 'G', [
    n(0.5, 1.0, 3, 7, 1, 'm', { velocity: 0.78 }),
    n(1.5, 1.0, 3, 9, 3, 'm', { velocity: 0.8 }),
    n(2.5, 1.5, 3, 11, 4, 'm', { technique: 'slideDown', slideTo: 9, velocity: 0.82 }),
  ]),
  makeMeasure(7, 'A', [
    n(0, 1.5, 3, 9, 3, 'm', { technique: 'vibrato', velocity: 0.8 }),
    n(1.5, 1.0, 3, 4, 1, 'm', { velocity: 0.76 }),
    n(2.5, 1.5, 3, 7, 1, 'm', { technique: 'slideUp', slideTo: 9, velocity: 0.8 }),
  ]),
  makeMeasure(8, 'Bm7', [
    n(0, 1.5, 3, 9, 3, 'm', { technique: 'vibrato', velocity: 0.8 }),
    n(1.5, 1.0, 3, 7, 1, 'm', { velocity: 0.76 }),
    n(2.5, 1.5, 3, 4, 1, 'm', { technique: 'vibrato', velocity: 0.78 }),
  ]),
  makeMeasure(9, 'Bm7', [
    n(0.5, 1.5, 3, 7, 3, 'm', { technique: 'slideDown', slideTo: 4, velocity: 0.78 }),
    n(2.0, 1.0, 4, 7, 4, 'i', { velocity: 0.74 }),
    n(3.0, 1.0, 4, 4, 1, 'i', { velocity: 0.74 }),
  ]),
  // Verse 2 (10..14): Exact UG Verse 2 concert-pitch melody
  makeMeasure(
    10,
    'G',
    [
      n(0, 1.5, 3, 9, 3, 'm', { technique: 'slideDown', slideTo: 7, velocity: 0.8 }),
      n(1.5, 1.5, 3, 4, 1, 'm', { technique: 'vibrato', velocity: 0.78 }),
      n(3.0, 1.0, 4, 4, 1, 'i', { velocity: 0.76 }),
    ],
    'Verse 2'
  ),
  makeMeasure(11, 'G', [
    n(0, 1.5, 4, 7, 4, 'i', { technique: 'vibrato', velocity: 0.78 }),
    n(1.5, 1.5, 3, 4, 1, 'm', { velocity: 0.78 }),
    n(3.0, 1.0, 4, 9, 3, 'i', { technique: 'slideDown', slideTo: 7, velocity: 0.8 }),
  ]),
  makeMeasure(12, 'A', [
    n(0, 1.5, 4, 7, 3, 'i', { technique: 'vibrato', velocity: 0.78 }),
    n(1.5, 1.0, 4, 4, 1, 'i', { velocity: 0.76 }),
    n(2.5, 1.5, 4, 7, 1, 'i', { technique: 'slideUp', slideTo: 9, velocity: 0.8 }),
  ]),
  makeMeasure(13, 'Bm7', [
    n(0, 2.0, 4, 9, 3, 'i', { technique: 'vibrato', velocity: 0.8 }),
    n(2.0, 1.0, 3, 7, 1, 'm', { velocity: 0.76 }),
    n(3.0, 1.0, 3, 4, 1, 'm', { velocity: 0.74 }),
  ]),
  makeMeasure(14, 'Bm7', [
    n(0, 1.0, 4, 7, 4, 'i', { velocity: 0.74 }),
    n(1.0, 1.5, 3, 4, 1, 'm', { technique: 'vibrato', velocity: 0.78 }),
    n(2.5, 1.5, 3, 7, 3, 'm', { technique: 'slideDown', slideTo: 4, velocity: 0.76 }),
  ]),
  // Verse 3 Climax (15..19): Exact UG Climax climbing to B:11 -> B:13 -> B:11\8
  makeMeasure(
    15,
    'G',
    [
      n(0, 1.5, 3, 9, 1, 'm', { technique: 'slideUp', slideTo: 11, velocity: 0.82 }),
      n(1.5, 1.25, 1, 4, 1, 'a', { technique: 'vibrato', velocity: 0.82 }),
      n(2.75, 1.25, 2, 4, 1, 'm', { velocity: 0.78 }),
    ],
    'Verse 3 / Climax'
  ),
  makeMeasure(16, 'G', [
    n(0, 1.5, 2, 11, 2, 'm', { technique: 'vibrato', velocity: 0.84 }),
    n(1.5, 1.5, 2, 13, 4, 'm', { technique: 'vibrato', velocity: 0.86 }),
    n(3.0, 1.0, 2, 11, 2, 'm', { velocity: 0.8 }),
  ]),
  makeMeasure(17, 'A', [
    n(0, 2.0, 2, 11, 3, 'm', { technique: 'slideDown', slideTo: 8, velocity: 0.84 }),
    n(2.0, 2.0, 2, 8, 1, 'm', { technique: 'vibrato', velocity: 0.8 }),
  ]),
  makeMeasure(18, 'Bm7', [
    n(0, 1.5, 2, 7, 1, 'm', { technique: 'vibrato', velocity: 0.8 }),
    n(1.5, 1.0, 3, 9, 3, 'i', { velocity: 0.76 }),
    n(2.5, 1.5, 3, 7, 1, 'i', { technique: 'vibrato', velocity: 0.76 }),
  ]),
  makeMeasure(19, 'Bm7', [
    n(0, 1.5, 3, 7, 3, 'i', { technique: 'slideDown', slideTo: 4, velocity: 0.76 }),
    n(1.5, 2.5, 4, 4, 1, 'p', { technique: 'letRing', velocity: 0.72 }),
  ]),
  // Outro (20..22): Tender echo of the iconic intro resolving on Bm7
  makeMeasure(
    20,
    'G',
    [
      n(0, 1.0, 4, 5, 3, 'p', { technique: 'letRing', velocity: 0.7 }),
      n(0, 1.0, 3, 4, 2, 'i', { technique: 'letRing', velocity: 0.7 }),
      n(0, 1.0, 2, 3, 1, 'm', { technique: 'letRing', velocity: 0.74 }),
      n(1.5, 1.0, 2, 5, 3, 'm', { technique: 'hammerOn', velocity: 0.72 }),
      n(2.5, 1.5, 2, 5, 1, 'm', { technique: 'slideUp', slideTo: 7, velocity: 0.74 }),
    ],
    'Outro'
  ),
  makeMeasure(21, 'A', [
    n(0, 2.0, 4, 7, 3, 'p', { technique: 'letRing', velocity: 0.7 }),
    n(0, 2.0, 3, 6, 2, 'i', { technique: 'letRing', velocity: 0.7 }),
    n(0, 2.0, 2, 7, 4, 'm', { technique: 'letRing', velocity: 0.74 }),
    n(2.0, 2.0, 2, 5, 1, 'm', { technique: 'vibrato', velocity: 0.72 }),
  ]),
  makeMeasure(22, 'Bm7', [
    n(0, 1.5, 3, 7, 1, 'i', { barre: 7, velocity: 0.7 }),
    n(1.5, 0.5, 3, 9, 3, 'i', { technique: 'hammerOn', velocity: 0.72 }),
    n(2.0, 2.0, 2, 7, 1, 'm', { barre: 7, technique: 'letRing', velocity: 0.74 }),
  ]),
];

// ============================================================================
// TRACK 9: HOMBRE HONRADO (20 Measures, E Minor, 96 BPM, Beginner)
// ============================================================================

const hombreRhythm: Measure[] = [
  // Intro (1..4)
  makeMeasure(1, 'Em', strideMuted(V_EM, 0.74), 'Intro'),
  makeMeasure(2, 'Em', strideMuted(V_EM, 0.76)),
  makeMeasure(3, 'G', strideMuted(V_G, 0.76)),
  makeMeasure(4, 'D', strideMuted(V_D, 0.76)),
  // Theme A (5..8)
  makeMeasure(5, 'Em', strideMuted(V_EM, 0.78), 'Theme A'),
  makeMeasure(6, 'G', strideMuted(V_G, 0.8)),
  makeMeasure(7, 'C', strideMuted(V_C, 0.78)),
  makeMeasure(8, 'D', strideMuted(V_D, 0.8)),
  // Bridge (9..12)
  makeMeasure(9, 'Am', strideMuted(V_AM, 0.78), 'Bridge'),
  makeMeasure(10, 'B7', strideMuted(V_B7, 0.8)),
  makeMeasure(11, 'Em', strideMuted(V_EM, 0.8)),
  makeMeasure(12, 'Em', strideMuted(V_EM, 0.76)),
  // Theme A' / Solo (13..16)
  makeMeasure(13, 'Em', strideMuted(V_EM, 0.82), "Theme A' / Solo"),
  makeMeasure(14, 'G', strideMuted(V_G, 0.82)),
  makeMeasure(15, 'C', strideMuted(V_C, 0.8)),
  makeMeasure(16, 'D', strideMuted(V_D, 0.82)),
  // Outro (17..20)
  makeMeasure(17, 'Am', strideMuted(V_AM, 0.76), 'Outro'),
  makeMeasure(18, 'B7', strideMuted(V_B7, 0.76)),
  makeMeasure(19, 'Em', strideMuted(V_EM, 0.72)),
  makeMeasure(20, 'Em', rolledChord(V_EM, 0.78)),
];

const hombreLead: Measure[] = [
  // Intro (1..4): Space for Estevan's open-E stride, then noble resonant pickup
  makeMeasure(
    1,
    'Em',
    [n(2.0, 2.0, 4, 2, 2, 'p', { technique: 'letRing', velocity: 0.72 })],
    'Intro'
  ),
  makeMeasure(2, 'Em', [
    n(1.0, 1.0, 4, 2, 2, 'i', { velocity: 0.76 }),
    n(2.0, 0.5, 3, 0, 0, 'i', { velocity: 0.76 }),
    n(2.5, 0.5, 3, 2, 1, 'i', { velocity: 0.78 }),
    n(3.0, 1.0, 3, 4, 3, 'm', { technique: 'vibrato', velocity: 0.82 }),
  ]),
  makeMeasure(3, 'G', [
    n(0, 1.5, 2, 3, 2, 'm', { technique: 'vibrato', velocity: 0.8 }),
    n(1.5, 1.0, 1, 3, 3, 'a', { velocity: 0.82 }),
    n(2.5, 1.5, 1, 2, 1, 'a', { velocity: 0.78 }),
  ]),
  makeMeasure(4, 'D', [
    n(0, 1.5, 2, 3, 2, 'm', { technique: 'vibrato', velocity: 0.8 }),
    n(1.5, 1.0, 3, 2, 1, 'i', { velocity: 0.76 }),
    n(2.5, 1.5, 2, 5, 4, 'm', { technique: 'vibrato', velocity: 0.8 }),
  ]),
  // Theme A (5..8): Proud lyrical E minor statement
  makeMeasure(
    5,
    'Em',
    [
      n(0, 1.0, 2, 5, 1, 'm', { velocity: 0.82 }),
      n(1.0, 1.0, 1, 3, 1, 'a', { velocity: 0.84 }),
      n(2.0, 0.5, 1, 2, 1, 'a', { velocity: 0.78 }),
      n(2.5, 1.5, 2, 5, 4, 'm', { technique: 'vibrato', velocity: 0.84 }),
    ],
    'Theme A'
  ),
  makeMeasure(6, 'G', [
    n(0, 1.0, 1, 3, 1, 'a', { technique: 'slideUp', slideTo: 7, velocity: 0.84 }),
    n(1.0, 1.5, 1, 7, 3, 'a', { technique: 'vibrato', velocity: 0.86 }),
    n(2.5, 1.5, 1, 5, 1, 'a', { velocity: 0.8 }),
  ]),
  makeMeasure(7, 'C', [
    n(0, 1.0, 1, 8, 4, 'a', { velocity: 0.84 }),
    n(1.0, 1.0, 1, 7, 3, 'a', { velocity: 0.82 }),
    n(2.0, 0.5, 1, 5, 1, 'a', { velocity: 0.78 }),
    n(2.5, 1.5, 1, 3, 1, 'a', { technique: 'vibrato', velocity: 0.82 }),
  ]),
  makeMeasure(8, 'D', [
    n(0, 1.0, 1, 5, 4, 'a', { velocity: 0.82 }),
    n(1.0, 1.0, 1, 2, 1, 'a', { velocity: 0.8 }),
    n(2.0, 2.0, 2, 3, 2, 'm', { technique: 'vibrato', velocity: 0.82 }),
  ]),
  // Bridge (9..12): Noble Am -> B7 -> Em cadence
  makeMeasure(
    9,
    'Am',
    [
      n(0, 1.0, 1, 5, 1, 'a', { velocity: 0.82 }),
      n(1.0, 1.0, 1, 8, 4, 'a', { velocity: 0.85 }),
      n(2.0, 1.0, 1, 7, 3, 'a', { velocity: 0.8 }),
      n(3.0, 1.0, 1, 5, 1, 'a', { velocity: 0.8 }),
    ],
    'Bridge'
  ),
  makeMeasure(10, 'B7', [
    n(0, 1.0, 1, 2, 1, 'a', { velocity: 0.8 }),
    n(1.0, 1.0, 2, 4, 3, 'm', { technique: 'vibrato', velocity: 0.84 }),
    n(2.0, 1.0, 1, 2, 1, 'a', { velocity: 0.8 }),
    n(3.0, 1.0, 2, 4, 3, 'm', { velocity: 0.82 }),
  ]),
  makeMeasure(11, 'Em', [
    n(0, 2.0, 2, 5, 4, 'm', { technique: 'vibrato', velocity: 0.86 }),
    n(2.0, 1.0, 3, 4, 3, 'i', { velocity: 0.78 }),
    n(3.0, 1.0, 2, 5, 4, 'm', { velocity: 0.8 }),
  ]),
  makeMeasure(12, 'Em', [
    n(0, 1.5, 1, 0, 0, 'a', { technique: 'letRing', velocity: 0.8 }),
    n(1.5, 1.0, 2, 3, 2, 'm', { velocity: 0.78 }),
    n(2.5, 1.5, 2, 5, 4, 'm', { technique: 'vibrato', velocity: 0.82 }),
  ]),
  // Theme A' / Solo (13..16): Proud double-stops & bold slides
  makeMeasure(
    13,
    'Em',
    [
      n(0, 1.0, 2, 5, 3, 'm', { velocity: 0.82 }),
      n(0, 1.0, 1, 3, 1, 'a', { velocity: 0.84 }),
      n(1.0, 1.0, 2, 7, 3, 'm', { velocity: 0.82 }),
      n(1.0, 1.0, 1, 5, 1, 'a', { velocity: 0.84 }),
      n(2.0, 2.0, 2, 8, 2, 'm', { technique: 'vibrato', velocity: 0.84 }),
      n(2.0, 2.0, 1, 7, 1, 'a', { technique: 'vibrato', velocity: 0.86 }),
    ],
    "Theme A' / Solo"
  ),
  makeMeasure(14, 'G', [
    n(0, 1.0, 1, 7, 1, 'a', { technique: 'slideUp', slideTo: 10, velocity: 0.86 }),
    n(1.0, 1.5, 1, 10, 3, 'a', { technique: 'vibrato', velocity: 0.86 }),
    n(2.5, 1.5, 1, 7, 1, 'a', { velocity: 0.8 }),
  ]),
  makeMeasure(15, 'C', [
    n(0, 1.5, 2, 5, 1, 'm', { velocity: 0.82 }),
    n(0, 1.5, 1, 8, 4, 'a', { velocity: 0.84 }),
    n(1.5, 1.0, 1, 7, 3, 'a', { velocity: 0.8 }),
    n(2.5, 1.5, 1, 5, 1, 'a', { technique: 'vibrato', velocity: 0.82 }),
  ]),
  makeMeasure(16, 'D', [
    n(0, 1.0, 2, 7, 3, 'm', { velocity: 0.82 }),
    n(0, 1.0, 1, 5, 1, 'a', { velocity: 0.84 }),
    n(1.0, 1.0, 2, 3, 2, 'm', { velocity: 0.8 }),
    n(1.0, 1.0, 1, 2, 1, 'a', { velocity: 0.82 }),
    n(2.0, 2.0, 2, 3, 2, 'm', { technique: 'vibrato', velocity: 0.82 }),
  ]),
  // Outro (17..20): Dignified closing bow
  makeMeasure(
    17,
    'Am',
    [
      n(0, 1.5, 2, 5, 4, 'm', { technique: 'vibrato', velocity: 0.78 }),
      n(1.5, 1.0, 2, 1, 1, 'm', { velocity: 0.76 }),
      n(2.5, 1.5, 3, 2, 2, 'i', { velocity: 0.76 }),
    ],
    'Outro'
  ),
  makeMeasure(18, 'B7', [
    n(0, 1.5, 2, 4, 3, 'm', { technique: 'vibrato', velocity: 0.8 }),
    n(1.5, 1.0, 1, 2, 1, 'a', { velocity: 0.78 }),
    n(2.5, 1.5, 2, 4, 3, 'm', { velocity: 0.78 }),
  ]),
  makeMeasure(19, 'Em', [
    n(0, 1.5, 2, 5, 4, 'm', { technique: 'slideDown', slideTo: 0, velocity: 0.78 }),
    n(1.5, 1.0, 3, 2, 1, 'i', { velocity: 0.74 }),
    n(2.5, 1.5, 4, 2, 2, 'p', { technique: 'vibrato', velocity: 0.76 }),
  ]),
  makeMeasure(20, 'Em', [
    n(0, 4.0, 1, 12, 4, 'a', { technique: 'harmonic', velocity: 0.74 }),
    n(0, 4.0, 2, 12, 3, 'm', { technique: 'harmonic', velocity: 0.7 }),
  ]),
];

// ============================================================================
// TRACK 10: EL SOL AVENUE (24 Measures, E Minor / G Major, 96 BPM, Exact Songsterr)
// ============================================================================

interface SolChordShape {
  bass: [StringNumber, number, FingerNumber];
  triad: Array<[StringNumber, number, FingerNumber, PickAction]>;
  barre?: number;
}

const SOL_EM: SolChordShape = {
  bass: [6, 0, 0],
  triad: [
    [4, 2, 2, 'i'],
    [3, 0, 0, 'm'],
    [2, 0, 0, 'a'],
  ],
};
const SOL_AM: SolChordShape = {
  bass: [6, 5, 1],
  triad: [
    [4, 7, 4, 'i'],
    [3, 5, 1, 'm'],
    [2, 5, 1, 'a'],
  ],
  barre: 5,
};
const SOL_D7: SolChordShape = {
  bass: [5, 5, 3],
  triad: [
    [4, 4, 2, 'i'],
    [3, 5, 4, 'm'],
    [2, 3, 1, 'a'],
  ],
};
const SOL_D: SolChordShape = {
  bass: [4, 0, 0],
  triad: [
    [3, 2, 1, 'i'],
    [2, 3, 3, 'm'],
    [1, 2, 2, 'a'],
  ],
};
const SOL_G: SolChordShape = {
  bass: [6, 3, 1],
  triad: [
    [4, 5, 4, 'i'],
    [3, 4, 2, 'm'],
    [2, 3, 1, 'a'],
  ],
  barre: 3,
};
const SOL_CMAJ7: SolChordShape = {
  bass: [6, 8, 1],
  triad: [
    [4, 10, 4, 'i'],
    [3, 9, 3, 'm'],
    [2, 8, 1, 'a'],
  ],
  barre: 8,
};
const SOL_B7: SolChordShape = {
  bass: [6, 7, 1],
  triad: [
    [4, 7, 1, 'i'],
    [3, 8, 2, 'm'],
    [2, 7, 1, 'a'],
  ],
  barre: 7,
};

/** Exact Songsterr El Sol Avenue syncopated bass -> chord cluster -> X muted chop groove */
function solGroove(s: SolChordShape, vel = 0.78): TabNote[] {
  const b = s.barre;
  const cluster = (beat: number, dur: number, v: number, muted = false): TabNote[] =>
    s.triad.map(([str, fret, finger, pick]) =>
      n(beat, dur, str, fret, finger, muted ? 'down' : pick, {
        barre: b && fret === b ? b : undefined,
        technique: muted ? 'muted' : undefined,
        velocity: v,
      })
    );
  return [
    n(0, 0.75, s.bass[0], s.bass[1], s.bass[2], 'p', {
      barre: b && s.bass[1] === b ? b : undefined,
      velocity: vel + 0.06,
    }),
    ...cluster(0.5, 0.5, vel),
    ...cluster(1.0, 0.4, vel - 0.1, true),
    ...cluster(1.5, 0.5, vel + 0.02),
    n(2.0, 0.75, s.bass[0], s.bass[1], s.bass[2], 'p', {
      barre: b && s.bass[1] === b ? b : undefined,
      velocity: vel + 0.04,
    }),
    ...cluster(2.5, 0.5, vel),
    ...cluster(3.0, 0.4, vel - 0.1, true),
    ...cluster(3.5, 0.5, vel - 0.02),
  ];
}

/** Upbeat chord-strum pattern for the Am - D - Em bridge */
function solBridgeStrum(s: SolChordShape, vel = 0.8): TabNote[] {
  const b = s.barre;
  const strum = (beat: number, dur: number, dir: PickAction, v: number, muted = false): TabNote[] =>
    s.triad.map(([str, fret, finger]) =>
      n(beat, dur, str, fret, finger, dir, {
        barre: b && fret === b ? b : undefined,
        technique: muted ? 'muted' : undefined,
        velocity: v,
      })
    );
  return [
    n(0, 0.5, s.bass[0], s.bass[1], s.bass[2], 'p', {
      barre: b && s.bass[1] === b ? b : undefined,
      velocity: vel + 0.06,
    }),
    ...strum(0.5, 0.75, 'up', vel + 0.02),
    ...strum(1.5, 0.5, 'up', vel),
    ...strum(2.0, 0.4, 'down', vel - 0.1, true),
    ...strum(2.5, 0.75, 'up', vel + 0.02),
    ...strum(3.5, 0.5, 'up', vel),
  ];
}

const elSolRhythm: Measure[] = [
  // Intro (1..2): Warm open Em chord bloom + muted percussive cue, then groove entry
  makeMeasure(
    1,
    'Em',
    [
      n(0, 2.5, 6, 0, 0, 'down', { technique: 'letRing', velocity: 0.76 }),
      n(0.06, 2.4, 5, 2, 2, 'down', { technique: 'letRing', velocity: 0.72 }),
      n(0.12, 2.3, 4, 2, 3, 'down', { technique: 'letRing', velocity: 0.72 }),
      n(0.18, 2.2, 3, 0, 0, 'down', { technique: 'letRing', velocity: 0.72 }),
      n(0.24, 2.1, 2, 0, 0, 'down', { technique: 'letRing', velocity: 0.72 }),
      n(0.3, 2.0, 1, 0, 0, 'down', { technique: 'letRing', velocity: 0.74 }),
      n(3.0, 0.4, 4, 2, 3, 'down', { technique: 'muted', velocity: 0.68 }),
      n(3.0, 0.4, 3, 0, 0, 'down', { technique: 'muted', velocity: 0.68 }),
      n(3.5, 0.4, 4, 2, 3, 'up', { technique: 'muted', velocity: 0.7 }),
      n(3.5, 0.4, 3, 0, 0, 'up', { technique: 'muted', velocity: 0.7 }),
    ],
    'Intro'
  ),
  makeMeasure(2, 'Em', solGroove(SOL_EM, 0.76)),
  // Theme A (3..10): Exact Songsterr 8-bar cycle Em - Am - D7 - G - Cmaj7 - Am - B7 - Em
  makeMeasure(3, 'Em', solGroove(SOL_EM, 0.78), 'Theme A'),
  makeMeasure(4, 'Am', solGroove(SOL_AM, 0.78)),
  makeMeasure(5, 'D7', solGroove(SOL_D7, 0.78)),
  makeMeasure(6, 'G', solGroove(SOL_G, 0.8)),
  makeMeasure(7, 'Cmaj7', solGroove(SOL_CMAJ7, 0.8)),
  makeMeasure(8, 'Am', solGroove(SOL_AM, 0.78)),
  makeMeasure(9, 'B7', solGroove(SOL_B7, 0.8)),
  makeMeasure(10, 'Em', solGroove(SOL_EM, 0.78)),
  // Bridge (11..14): Am - D - Em upbeat chord-strum bridge
  makeMeasure(11, 'Am', solBridgeStrum(SOL_AM, 0.8), 'Bridge'),
  makeMeasure(12, 'D', solBridgeStrum(SOL_D, 0.82)),
  makeMeasure(13, 'Em', solBridgeStrum(SOL_EM, 0.8)),
  makeMeasure(14, 'Em', solGroove(SOL_EM, 0.78)),
  // High B-String Solo (15..22): Full 8-bar cycle
  makeMeasure(15, 'Em', solGroove(SOL_EM, 0.8), 'High B-String Solo'),
  makeMeasure(16, 'Am', solGroove(SOL_AM, 0.8)),
  makeMeasure(17, 'D7', solGroove(SOL_D7, 0.8)),
  makeMeasure(18, 'G', solGroove(SOL_G, 0.82)),
  makeMeasure(19, 'Cmaj7', solGroove(SOL_CMAJ7, 0.82)),
  makeMeasure(20, 'Am', solGroove(SOL_AM, 0.8)),
  makeMeasure(21, 'B7', solGroove(SOL_B7, 0.82)),
  makeMeasure(22, 'Em', solGroove(SOL_EM, 0.78)),
  // Outro (23..24)
  makeMeasure(23, 'Em', solGroove(SOL_EM, 0.74), 'Outro'),
  makeMeasure(24, 'Em', [
    n(0, 4.0, 6, 0, 0, 'down', { technique: 'letRing', velocity: 0.76 }),
    n(0.08, 3.9, 5, 2, 2, 'down', { technique: 'letRing', velocity: 0.72 }),
    n(0.16, 3.8, 4, 2, 3, 'down', { technique: 'letRing', velocity: 0.72 }),
    n(0.24, 3.7, 3, 0, 0, 'down', { technique: 'letRing', velocity: 0.72 }),
    n(0.32, 3.6, 2, 0, 0, 'down', { technique: 'letRing', velocity: 0.74 }),
    n(0.4, 3.5, 1, 0, 0, 'down', { technique: 'letRing', velocity: 0.76 }),
  ]),
];

const elSolLead: Measure[] = [
  // Intro (1..2): Warm open sustain + pickup into Theme A
  makeMeasure(
    1,
    'Em',
    [
      n(0, 3.0, 4, 2, 2, 'p', { technique: 'letRing', velocity: 0.7 }),
      n(3.5, 0.5, 3, 2, 1, 'i', { velocity: 0.76 }),
    ],
    'Intro'
  ),
  makeMeasure(2, 'Em', [
    n(0, 1.0, 3, 2, 1, 'i', { velocity: 0.78 }),
    n(1.0, 0.5, 3, 0, 0, 'i', { velocity: 0.74 }),
    n(1.5, 0.5, 3, 2, 1, 'i', { velocity: 0.78 }),
    n(2.0, 0.5, 3, 0, 0, 'i', { velocity: 0.74 }),
    n(2.5, 1.5, 3, 2, 1, 'i', { technique: 'vibrato', velocity: 0.8 }),
  ]),
  // Theme A (3..10): Exact Songsterr Theme A riff
  makeMeasure(
    3,
    'Em',
    [
      n(0, 1.0, 3, 2, 1, 'i', { velocity: 0.8 }),
      n(1.0, 0.5, 3, 2, 1, 'i', { velocity: 0.78 }),
      n(1.5, 0.5, 3, 0, 0, 'i', { velocity: 0.74 }),
      n(2.0, 0.5, 3, 2, 1, 'i', { velocity: 0.78 }),
      n(2.5, 0.5, 3, 0, 0, 'i', { velocity: 0.74 }),
      n(3.0, 1.0, 3, 2, 1, 'i', { technique: 'vibrato', velocity: 0.82 }),
    ],
    'Theme A'
  ),
  makeMeasure(4, 'Am', [
    n(0, 0.5, 4, 2, 1, 'i', { velocity: 0.8 }),
    n(0.5, 0.5, 4, 4, 3, 'i', { velocity: 0.82 }),
    n(1.0, 1.0, 4, 2, 1, 'i', { velocity: 0.78 }),
    n(2.0, 0.75, 4, 7, 1, 'i', { velocity: 0.82 }),
    n(2.75, 0.5, 4, 9, 3, 'i', { velocity: 0.84 }),
    n(3.25, 0.75, 4, 7, 1, 'i', { velocity: 0.8 }),
  ]),
  makeMeasure(5, 'D7', [
    n(0, 1.5, 3, 7, 3, 'm', { technique: 'vibrato', velocity: 0.84 }),
    n(1.5, 1.0, 3, 5, 1, 'm', { velocity: 0.8 }),
    n(2.5, 1.5, 3, 4, 1, 'm', { technique: 'vibrato', velocity: 0.8 }),
  ]),
  makeMeasure(6, 'G', [
    n(0, 1.0, 4, 9, 3, 'i', { velocity: 0.82 }),
    n(1.0, 1.0, 4, 7, 1, 'i', { velocity: 0.8 }),
    n(2.0, 2.0, 4, 5, 1, 'i', { technique: 'vibrato', velocity: 0.82 }),
  ]),
  makeMeasure(7, 'Cmaj7', [
    n(0, 1.0, 4, 7, 1, 'i', { velocity: 0.8 }),
    n(1.0, 1.0, 4, 9, 3, 'i', { velocity: 0.82 }),
    n(2.0, 1.0, 4, 7, 1, 'i', { velocity: 0.8 }),
    n(3.0, 1.0, 4, 5, 1, 'i', { velocity: 0.78 }),
  ]),
  makeMeasure(8, 'Am', [
    n(0, 1.0, 4, 7, 1, 'i', { technique: 'vibrato', velocity: 0.82 }),
    n(1.0, 1.0, 5, 7, 1, 'p', { velocity: 0.8 }),
    n(2.0, 1.0, 5, 9, 3, 'p', { velocity: 0.82 }),
    n(3.0, 1.0, 5, 7, 1, 'p', { velocity: 0.78 }),
  ]),
  makeMeasure(9, 'B7', [
    n(0, 1.0, 4, 7, 4, 'i', { velocity: 0.82 }),
    n(1.0, 1.0, 4, 5, 2, 'i', { velocity: 0.8 }),
    n(2.0, 2.0, 4, 4, 1, 'i', { technique: 'vibrato', velocity: 0.84 }),
  ]),
  makeMeasure(10, 'Em', [
    n(0, 2.0, 3, 2, 1, 'm', { technique: 'vibrato', velocity: 0.82 }),
    n(2.0, 1.0, 3, 0, 0, 'm', { velocity: 0.76 }),
    n(3.0, 1.0, 4, 2, 2, 'i', { technique: 'letRing', velocity: 0.78 }),
  ]),
  // Bridge (11..14): Exact Songsterr B-string motif B:7-7 -> B:0 -> B:8-8 -> G:11-11 -> G:4
  makeMeasure(
    11,
    'Am',
    [
      n(0, 0.75, 2, 7, 3, 'm', { velocity: 0.82 }),
      n(0.75, 1.25, 2, 7, 3, 'm', { technique: 'vibrato', velocity: 0.84 }),
      n(2.0, 2.0, 2, 0, 0, 'm', { technique: 'letRing', velocity: 0.78 }),
    ],
    'Bridge'
  ),
  makeMeasure(12, 'D', [
    n(0, 0.75, 2, 8, 4, 'm', { velocity: 0.84 }),
    n(0.75, 1.25, 2, 8, 4, 'm', { technique: 'vibrato', velocity: 0.86 }),
    n(2.0, 0.75, 3, 11, 4, 'i', { velocity: 0.84 }),
    n(2.75, 1.25, 3, 11, 4, 'i', { technique: 'vibrato', velocity: 0.84 }),
  ]),
  makeMeasure(13, 'Em', [
    n(0, 2.0, 3, 4, 1, 'i', { technique: 'vibrato', velocity: 0.84 }),
    n(2.0, 1.0, 2, 7, 3, 'm', { velocity: 0.8 }),
    n(3.0, 1.0, 2, 8, 4, 'm', { velocity: 0.82 }),
  ]),
  makeMeasure(14, 'Em', [
    n(0, 1.5, 2, 7, 3, 'm', { technique: 'vibrato', velocity: 0.82 }),
    n(1.5, 1.0, 2, 0, 0, 'm', { velocity: 0.76 }),
    n(2.5, 1.5, 3, 4, 1, 'i', { technique: 'letRing', velocity: 0.78 }),
  ]),
  // High B-String Solo (15..22): Exact Songsterr B-string solo + 12th-fret Em harmonics
  makeMeasure(
    15,
    'Em',
    [
      n(0, 0.75, 2, 7, 3, 'm', { velocity: 0.84 }),
      n(0.75, 0.75, 2, 7, 3, 'm', { velocity: 0.84 }),
      n(1.5, 0.5, 2, 5, 1, 'm', { velocity: 0.8 }),
      n(2.0, 0.5, 2, 7, 3, 'm', { velocity: 0.82 }),
      n(2.5, 0.5, 2, 7, 3, 'm', { velocity: 0.82 }),
      n(3.0, 1.0, 2, 8, 4, 'm', { technique: 'vibrato', velocity: 0.86 }),
    ],
    'High B-String Solo'
  ),
  makeMeasure(16, 'Am', [
    n(0, 0.75, 2, 7, 3, 'm', { velocity: 0.84 }),
    n(0.75, 0.75, 2, 5, 1, 'm', { velocity: 0.8 }),
    n(1.5, 1.0, 2, 8, 4, 'm', { velocity: 0.86 }),
    n(2.5, 1.5, 2, 7, 3, 'm', { technique: 'vibrato', velocity: 0.84 }),
  ]),
  makeMeasure(17, 'D7', [
    n(0, 0.5, 2, 5, 1, 'm', { velocity: 0.8 }),
    n(0.5, 0.5, 2, 5, 1, 'm', { velocity: 0.82 }),
    n(1.0, 1.0, 2, 7, 3, 'm', { velocity: 0.84 }),
    n(2.0, 2.0, 2, 8, 4, 'm', { technique: 'vibrato', velocity: 0.86 }),
  ]),
  makeMeasure(18, 'G', [
    n(0, 0.75, 3, 9, 3, 'i', { velocity: 0.84 }),
    n(0.75, 0.75, 2, 8, 2, 'm', { velocity: 0.84 }),
    n(1.5, 0.75, 3, 9, 3, 'i', { velocity: 0.82 }),
    n(2.25, 0.75, 2, 7, 1, 'm', { velocity: 0.82 }),
    n(3.0, 1.0, 3, 9, 3, 'i', { velocity: 0.84 }),
  ]),
  makeMeasure(19, 'Cmaj7', [
    n(0, 1.0, 4, 9, 3, 'i', { velocity: 0.82 }),
    n(1.0, 1.0, 4, 7, 1, 'i', { velocity: 0.8 }),
    n(2.0, 0.75, 5, 7, 1, 'p', { velocity: 0.8 }),
    n(2.75, 0.5, 5, 9, 3, 'p', { velocity: 0.82 }),
    n(3.25, 0.75, 5, 10, 4, 'p', { velocity: 0.84 }),
  ]),
  makeMeasure(20, 'Am', [
    n(0, 1.0, 3, 9, 3, 'm', { velocity: 0.82 }),
    n(1.0, 1.0, 3, 7, 1, 'm', { velocity: 0.8 }),
    n(2.0, 2.0, 3, 5, 1, 'm', { technique: 'vibrato', velocity: 0.82 }),
  ]),
  makeMeasure(21, 'B7', [
    n(0, 1.0, 3, 4, 1, 'm', { velocity: 0.8 }),
    n(1.0, 1.0, 4, 7, 4, 'i', { velocity: 0.82 }),
    n(2.0, 2.0, 4, 4, 1, 'i', { technique: 'vibrato', velocity: 0.84 }),
  ]),
  makeMeasure(22, 'Em', [
    n(0, 1.0, 3, 12, 1, 'i', { technique: 'harmonic', velocity: 0.78 }),
    n(0.5, 1.0, 2, 12, 2, 'm', { technique: 'harmonic', velocity: 0.8 }),
    n(1.0, 1.0, 1, 12, 3, 'a', { technique: 'harmonic', velocity: 0.82 }),
    n(2.0, 2.0, 3, 12, 1, 'i', { technique: 'harmonic', velocity: 0.8 }),
    n(2.0, 2.0, 2, 12, 2, 'm', { technique: 'harmonic', velocity: 0.82 }),
    n(2.0, 2.0, 1, 12, 3, 'a', { technique: 'harmonic', velocity: 0.84 }),
  ]),
  // Outro (23..24): Exact Songsterr resolution D:2-4-4-2 A:2-5 -> Em
  makeMeasure(
    23,
    'Em',
    [
      n(0, 0.5, 4, 2, 1, 'i', { velocity: 0.8 }),
      n(0.5, 0.5, 4, 4, 3, 'i', { velocity: 0.82 }),
      n(1.0, 0.5, 4, 4, 3, 'i', { velocity: 0.8 }),
      n(1.5, 0.5, 4, 2, 1, 'i', { velocity: 0.78 }),
      n(2.0, 1.0, 5, 2, 1, 'p', { velocity: 0.78 }),
      n(3.0, 1.0, 5, 5, 4, 'p', { velocity: 0.8 }),
    ],
    'Outro'
  ),
  makeMeasure(24, 'Em', [
    n(0, 4.0, 3, 12, 1, 'i', { technique: 'harmonic', velocity: 0.74 }),
    n(0, 4.0, 2, 12, 2, 'm', { technique: 'harmonic', velocity: 0.76 }),
    n(0, 4.0, 1, 12, 3, 'a', { technique: 'harmonic', velocity: 0.78 }),
  ]),
];

// ============================================================================
// TRACK 11: HOY COMO AYER (16 Measures, F Minor, 86 BPM, Vintage Bolero)
// ============================================================================

const hoyRhythm: Measure[] = [
  // Intro (1..2)
  makeMeasure(1, 'Fm', boleroClassic(V_FM, 0.68), 'Intro'),
  makeMeasure(2, 'C7', boleroClassic(V_C7, 0.7)),
  // Theme A (3..6)
  makeMeasure(3, 'Fm', boleroClassic(V_FM, 0.72), 'Theme A'),
  makeMeasure(4, 'Bbm', boleroClassic(V_BBM, 0.72)),
  makeMeasure(5, 'Eb', boleroClassic(V_EB, 0.74)),
  makeMeasure(6, 'Ab', boleroClassic(V_AB, 0.74)),
  // Bridge (7..10)
  makeMeasure(7, 'C7', boleroClassic(V_C7, 0.74), 'Bridge'),
  makeMeasure(8, 'Fm', boleroClassic(V_FM, 0.74)),
  makeMeasure(9, 'Bbm', boleroClassic(V_BBM, 0.74)),
  makeMeasure(10, 'C7', boleroClassic(V_C7, 0.76)),
  // Theme A' / Solo (11..14)
  makeMeasure(11, 'Fm', boleroClassic(V_FM, 0.76), "Theme A' / Solo"),
  makeMeasure(12, 'Bbm', boleroClassic(V_BBM, 0.76)),
  makeMeasure(13, 'Eb', boleroClassic(V_EB, 0.78)),
  makeMeasure(14, 'Ab', boleroClassic(V_AB, 0.76)),
  // Outro (15..16)
  makeMeasure(15, 'C7', boleroClassic(V_C7, 0.68), 'Outro'),
  makeMeasure(16, 'Fm', rolledChord(V_FM, 0.72)),
];

const hoyLead: Measure[] = [
  // Intro (1..2): Bittersweet vintage sliding pickup into C7 E-natural sigh
  makeMeasure(
    1,
    'Fm',
    [
      n(0.5, 1.0, 2, 6, 1, 'm', { technique: 'slideUp', slideTo: 9, velocity: 0.76 }),
      n(1.5, 1.5, 2, 9, 4, 'm', { technique: 'vibrato', velocity: 0.8 }),
      n(3.0, 1.0, 2, 8, 3, 'm', { technique: 'pullOff', velocity: 0.74 }),
    ],
    'Intro'
  ),
  makeMeasure(2, 'C7', [
    n(0, 1.5, 2, 5, 1, 'm', { technique: 'vibrato', velocity: 0.78 }),
    n(1.5, 1.0, 2, 8, 4, 'm', { velocity: 0.76 }),
    n(2.5, 1.5, 1, 6, 2, 'a', { technique: 'slideDown', slideTo: 4, velocity: 0.76 }),
  ]),
  // Theme A (3..6): Classic nostalgic bolero turnaround
  makeMeasure(
    3,
    'Fm',
    [
      n(0, 1.0, 2, 6, 1, 'm', { velocity: 0.8 }),
      n(1.0, 1.0, 2, 9, 4, 'm', { technique: 'vibrato', velocity: 0.82 }),
      n(2.0, 0.5, 1, 8, 3, 'a', { velocity: 0.84 }),
      n(2.5, 0.5, 1, 6, 1, 'a', { technique: 'pullOff', velocity: 0.78 }),
      n(3.0, 1.0, 1, 4, 1, 'a', { velocity: 0.78 }),
    ],
    'Theme A'
  ),
  makeMeasure(4, 'Bbm', [
    n(0, 1.0, 1, 6, 1, 'a', { technique: 'slideUp', slideTo: 9, velocity: 0.82 }),
    n(1.0, 1.0, 1, 9, 4, 'a', { technique: 'vibrato', velocity: 0.84 }),
    n(2.0, 0.5, 1, 8, 3, 'a', { velocity: 0.8 }),
    n(2.5, 0.5, 1, 6, 1, 'a', { technique: 'pullOff', velocity: 0.76 }),
    n(3.0, 1.0, 2, 6, 1, 'm', { velocity: 0.78 }),
  ]),
  makeMeasure(5, 'Eb', [
    n(0, 1.0, 2, 8, 1, 'm', { technique: 'slideUp', slideTo: 11, velocity: 0.82 }),
    n(1.0, 1.0, 2, 11, 4, 'm', { technique: 'vibrato', velocity: 0.84 }),
    n(2.0, 0.5, 2, 9, 2, 'm', { velocity: 0.78 }),
    n(2.5, 0.5, 2, 8, 1, 'm', { technique: 'pullOff', velocity: 0.76 }),
    n(3.0, 1.0, 2, 4, 1, 'm', { velocity: 0.76 }),
  ]),
  makeMeasure(6, 'Ab', [
    n(0, 1.5, 2, 9, 4, 'm', { technique: 'vibrato', velocity: 0.84 }),
    n(1.5, 0.5, 2, 8, 3, 'm', { velocity: 0.78 }),
    n(2.0, 0.5, 2, 9, 4, 'm', { technique: 'hammerOn', velocity: 0.8 }),
    n(2.5, 1.5, 1, 8, 3, 'a', { technique: 'vibrato', velocity: 0.84 }),
  ]),
  // Bridge (7..10): Dramatic harmonic-minor bolero tension
  makeMeasure(
    7,
    'C7',
    [
      n(0, 1.0, 1, 8, 4, 'a', { velocity: 0.82 }),
      n(1.0, 0.5, 1, 6, 2, 'a', { technique: 'pullOff', velocity: 0.78 }),
      n(1.5, 1.0, 2, 8, 4, 'm', { velocity: 0.8 }),
      n(2.5, 1.5, 2, 5, 1, 'm', { technique: 'vibrato', velocity: 0.84 }),
    ],
    'Bridge'
  ),
  makeMeasure(8, 'Fm', [
    n(0, 1.5, 2, 6, 2, 'm', { technique: 'vibrato', velocity: 0.84 }),
    n(1.5, 1.0, 3, 5, 1, 'i', { velocity: 0.76 }),
    n(2.5, 1.5, 2, 9, 4, 'm', { technique: 'vibrato', velocity: 0.82 }),
  ]),
  makeMeasure(9, 'Bbm', [
    n(0, 1.0, 1, 6, 1, 'a', { velocity: 0.82 }),
    n(1.0, 0.5, 2, 9, 4, 'm', { velocity: 0.8 }),
    n(1.5, 1.0, 2, 6, 1, 'm', { velocity: 0.78 }),
    n(2.5, 1.5, 3, 6, 1, 'i', { technique: 'vibrato', velocity: 0.8 }),
  ]),
  makeMeasure(10, 'C7', [
    n(0, 0.75, 3, 5, 1, 'i', { velocity: 0.78 }),
    n(0.75, 0.75, 2, 5, 1, 'm', { velocity: 0.8 }),
    n(1.5, 1.0, 2, 8, 4, 'm', { velocity: 0.82 }),
    n(2.5, 1.5, 1, 6, 2, 'a', { technique: 'vibrato', velocity: 0.84 }),
  ]),
  // Theme A' / Solo (11..14): Upper-neck weeping slides & graceful pull-offs
  makeMeasure(
    11,
    'Fm',
    [
      n(0, 1.0, 1, 8, 1, 'a', { technique: 'slideUp', slideTo: 13, velocity: 0.86 }),
      n(1.0, 1.0, 1, 13, 4, 'a', { technique: 'vibrato', velocity: 0.88 }),
      n(2.0, 0.5, 1, 11, 3, 'a', { velocity: 0.82 }),
      n(2.5, 0.5, 1, 8, 1, 'a', { technique: 'pullOff', velocity: 0.78 }),
      n(3.0, 1.0, 2, 9, 2, 'm', { velocity: 0.8 }),
    ],
    "Theme A' / Solo"
  ),
  makeMeasure(12, 'Bbm', [
    n(0, 1.0, 1, 9, 1, 'a', { velocity: 0.84 }),
    n(1.0, 1.0, 1, 13, 4, 'a', { velocity: 0.86 }),
    n(2.0, 0.5, 1, 11, 3, 'a', { velocity: 0.82 }),
    n(2.5, 0.5, 1, 9, 1, 'a', { technique: 'pullOff', velocity: 0.78 }),
    n(3.0, 1.0, 1, 6, 1, 'a', { technique: 'vibrato', velocity: 0.82 }),
  ]),
  makeMeasure(13, 'Eb', [
    n(0, 1.0, 2, 11, 3, 'm', { velocity: 0.82 }),
    n(1.0, 1.0, 1, 11, 4, 'a', { technique: 'vibrato', velocity: 0.86 }),
    n(2.0, 0.5, 2, 11, 4, 'm', { velocity: 0.8 }),
    n(2.5, 0.5, 2, 8, 1, 'm', { technique: 'pullOff', velocity: 0.76 }),
    n(3.0, 1.0, 2, 11, 4, 'm', { velocity: 0.8 }),
  ]),
  makeMeasure(14, 'Ab', [
    n(0, 1.0, 1, 8, 1, 'a', { velocity: 0.82 }),
    n(1.0, 1.0, 1, 11, 4, 'a', { technique: 'slideDown', slideTo: 8, velocity: 0.84 }),
    n(2.0, 2.0, 2, 9, 2, 'm', { technique: 'vibrato', velocity: 0.84 }),
  ]),
  // Outro (15..16): Tender E -> F vintage resolution
  makeMeasure(
    15,
    'C7',
    [
      n(0, 1.0, 2, 8, 4, 'm', { velocity: 0.78 }),
      n(1.0, 0.5, 2, 6, 2, 'm', { velocity: 0.76 }),
      n(1.5, 2.5, 2, 5, 1, 'm', { technique: 'vibrato', velocity: 0.8 }),
    ],
    'Outro'
  ),
  makeMeasure(16, 'Fm', [
    n(0, 4.0, 3, 5, 1, 'i', { technique: 'letRing', velocity: 0.74 }),
    n(0, 4.0, 2, 6, 2, 'm', { technique: 'letRing', velocity: 0.78 }),
  ]),
];

// ============================================================================
// TRACK 12: NUEVO MUNDO (24 Measures, B Minor, 82 BPM, Exact Songsterr)
// ============================================================================

/** Exact Songsterr interlocking fingerstyle groove for Bm */
function nuevoGrooveBm(vel = 0.74): TabNote[] {
  return [
    n(0, 0.5, 5, 2, 1, 'p', { barre: 2, velocity: vel + 0.06 }),
    n(0, 0.5, 2, 2, 1, 'm', { barre: 2, velocity: vel + 0.02 }),
    n(0.5, 0.5, 2, 3, 2, 'm', { velocity: vel + 0.02 }),
    n(1.0, 0.5, 1, 2, 1, 'a', { barre: 2, velocity: vel + 0.04 }),
    n(1.5, 0.4, 4, 4, 3, 'down', { technique: 'muted', velocity: vel - 0.1 }),
    n(1.5, 0.4, 3, 4, 4, 'down', { technique: 'muted', velocity: vel - 0.1 }),
    n(2.0, 0.5, 4, 4, 3, 'p', { velocity: vel }),
    n(2.5, 0.5, 3, 4, 4, 'i', { velocity: vel }),
    n(3.0, 1.0, 1, 2, 1, 'a', { barre: 2, technique: 'letRing', velocity: vel + 0.02 }),
  ];
}

/** Exact Songsterr interlocking fingerstyle groove for G */
function nuevoGrooveG(vel = 0.76): TabNote[] {
  return [
    n(0, 0.5, 6, 3, 1, 'p', { barre: 3, velocity: vel + 0.06 }),
    n(0, 0.5, 2, 3, 1, 'm', { barre: 3, velocity: vel + 0.02 }),
    n(0.5, 0.5, 2, 5, 4, 'm', { velocity: vel + 0.02 }),
    n(1.0, 0.5, 1, 2, 1, 'a', { velocity: vel + 0.04 }),
    n(1.5, 0.4, 4, 5, 3, 'down', { technique: 'muted', velocity: vel - 0.1 }),
    n(1.5, 0.4, 3, 4, 2, 'down', { technique: 'muted', velocity: vel - 0.1 }),
    n(2.0, 0.5, 4, 5, 3, 'p', { velocity: vel }),
    n(2.5, 0.5, 3, 4, 2, 'i', { velocity: vel }),
    n(3.0, 1.0, 1, 2, 1, 'a', { technique: 'letRing', velocity: vel + 0.02 }),
  ];
}

/** Exact Songsterr interlocking fingerstyle groove for A */
function nuevoGrooveA(vel = 0.74): TabNote[] {
  return [
    n(0, 0.5, 6, 5, 4, 'p', { velocity: vel + 0.06 }),
    n(0, 0.5, 2, 2, 1, 'm', { velocity: vel + 0.02 }),
    n(0.5, 0.5, 1, 0, 0, 'a', { velocity: vel + 0.02 }),
    n(1.0, 0.5, 2, 2, 1, 'm', { velocity: vel }),
    n(1.5, 0.4, 4, 2, 1, 'down', { technique: 'muted', velocity: vel - 0.1 }),
    n(1.5, 0.4, 3, 2, 2, 'down', { technique: 'muted', velocity: vel - 0.1 }),
    n(2.0, 0.5, 4, 2, 1, 'p', { velocity: vel }),
    n(2.5, 0.5, 3, 4, 3, 'i', { velocity: vel }),
    n(3.0, 1.0, 1, 0, 0, 'a', { technique: 'letRing', velocity: vel + 0.02 }),
  ];
}

/** Lush Gmaj7/Bm7 (7-10-9-7-7-7) horizon swell */
function nuevoSwellGmaj7Bm7(vel = 0.76): TabNote[] {
  return [
    n(0, 3.8, 6, 7, 1, 'p', { barre: 7, technique: 'letRing', velocity: vel + 0.06 }),
    n(0.1, 3.7, 5, 10, 4, 'p', { technique: 'letRing', velocity: vel }),
    n(0.2, 3.6, 4, 9, 3, 'i', { technique: 'letRing', velocity: vel }),
    n(0.3, 3.5, 3, 7, 1, 'm', { barre: 7, technique: 'letRing', velocity: vel + 0.02 }),
    n(0.4, 3.4, 2, 7, 1, 'a', { barre: 7, technique: 'letRing', velocity: vel + 0.04 }),
    n(2.0, 2.0, 1, 7, 1, 'a', { barre: 7, technique: 'letRing', velocity: vel + 0.04 }),
    n(3.0, 1.0, 2, 7, 1, 'm', { barre: 7, technique: 'letRing', velocity: vel - 0.04 }),
  ];
}

const nuevoRhythm: Measure[] = [
  // Intro (1..6): Warm ringing Bm -> A -> Bm -> F#m/C# -> Bm7 (797777)
  makeMeasure(1, 'Bm', rolledChord(V_BM, 0.66), 'Intro'),
  makeMeasure(2, 'A', rolledChord(V_A, 0.66)),
  makeMeasure(3, 'Bm', arpWhisper(V_BM, 0.66)),
  makeMeasure(4, 'F#m/C#', [
    n(0, 3.8, 5, 4, 3, 'p', { technique: 'letRing', velocity: 0.7 }),
    n(0.1, 3.7, 4, 2, 1, 'i', { barre: 2, technique: 'letRing', velocity: 0.66 }),
    n(0.2, 3.6, 3, 2, 1, 'm', { barre: 2, technique: 'letRing', velocity: 0.66 }),
    n(0.3, 3.5, 2, 2, 1, 'a', { barre: 2, technique: 'letRing', velocity: 0.68 }),
  ]),
  makeMeasure(5, 'Bm7', [
    n(0, 3.8, 6, 7, 1, 'p', { barre: 7, technique: 'letRing', velocity: 0.7 }),
    n(0.1, 3.7, 5, 9, 3, 'p', { technique: 'letRing', velocity: 0.66 }),
    n(0.2, 3.6, 4, 7, 1, 'i', { barre: 7, technique: 'letRing', velocity: 0.66 }),
    n(0.3, 3.5, 3, 7, 1, 'm', { barre: 7, technique: 'letRing', velocity: 0.68 }),
    n(0.4, 3.4, 2, 7, 1, 'a', { barre: 7, technique: 'letRing', velocity: 0.7 }),
  ]),
  makeMeasure(6, 'Bm7', [
    n(0, 2.0, 6, 7, 1, 'p', { barre: 7, technique: 'letRing', velocity: 0.68 }),
    n(1.0, 1.5, 4, 7, 1, 'i', { barre: 7, technique: 'letRing', velocity: 0.64 }),
    n(2.0, 2.0, 3, 7, 1, 'm', { barre: 7, technique: 'letRing', velocity: 0.66 }),
    n(3.0, 1.0, 2, 7, 1, 'a', { barre: 7, technique: 'letRing', velocity: 0.64 }),
  ]),
  // Main Fingerstyle Groove (7..14): Interlocking Bm - G - A - Bm
  makeMeasure(7, 'Bm', nuevoGrooveBm(0.74), 'Main Groove'),
  makeMeasure(8, 'G', nuevoGrooveG(0.76)),
  makeMeasure(9, 'A', nuevoGrooveA(0.74)),
  makeMeasure(10, 'Bm', nuevoGrooveBm(0.74)),
  makeMeasure(11, 'Bm', nuevoGrooveBm(0.76)),
  makeMeasure(12, 'G', nuevoGrooveG(0.78)),
  makeMeasure(13, 'A', nuevoGrooveA(0.76)),
  makeMeasure(14, 'Bm', nuevoGrooveBm(0.76)),
  // Soaring Melodic Solo (15..20): Groove lifting into Gmaj7/Bm7 (7-10-9-7-7-7) swells
  makeMeasure(15, 'Bm', nuevoGrooveBm(0.78), 'Soaring Solo'),
  makeMeasure(16, 'G', nuevoGrooveG(0.8)),
  makeMeasure(17, 'A', nuevoGrooveA(0.78)),
  makeMeasure(18, 'Bm', nuevoGrooveBm(0.78)),
  makeMeasure(19, 'Gmaj7/Bm7', nuevoSwellGmaj7Bm7(0.78)),
  makeMeasure(20, 'Gmaj7/Bm7', nuevoSwellGmaj7Bm7(0.76)),
  // Horizon Finale / Outro (21..24): Resolving gently on Bm (x24432)
  makeMeasure(21, 'Gmaj7/Bm7', nuevoSwellGmaj7Bm7(0.72), 'Horizon Finale'),
  makeMeasure(22, 'A', arpWhisper(V_A, 0.66)),
  makeMeasure(23, 'Bm', arpWhisper(V_BM, 0.64)),
  makeMeasure(24, 'Bm', rolledChord(V_BM, 0.74)),
];

const nuevoLead: Measure[] = [
  // Intro (1..6): Exact Songsterr Iconic Intro melody
  makeMeasure(
    1,
    'Bm',
    [
      n(0, 0.5, 2, 5, 4, 'm', { velocity: 0.76 }),
      n(0.5, 0.5, 1, 5, 4, 'a', { velocity: 0.8 }),
      n(1.0, 0.5, 1, 5, 4, 'a', { velocity: 0.78 }),
      n(1.5, 0.5, 1, 5, 4, 'a', { velocity: 0.8 }),
      n(2.0, 1.0, 1, 3, 2, 'a', { velocity: 0.8 }),
      n(3.0, 0.5, 1, 2, 1, 'a', { velocity: 0.78 }),
      n(3.5, 0.5, 2, 0, 0, 'm', { velocity: 0.74 }),
    ],
    'Intro'
  ),
  makeMeasure(2, 'A', [
    n(0, 0.5, 2, 3, 2, 'm', { velocity: 0.78 }),
    n(0.5, 0.5, 2, 3, 2, 'm', { velocity: 0.78 }),
    n(1.0, 1.0, 2, 3, 2, 'm', { technique: 'vibrato', velocity: 0.8 }),
    n(2.0, 0.75, 3, 2, 1, 'i', { velocity: 0.76 }),
    n(2.75, 0.5, 4, 4, 3, 'p', { velocity: 0.76 }),
    n(3.25, 0.4, 3, 2, 1, 'i', { velocity: 0.74 }),
    n(3.65, 0.35, 2, 0, 0, 'm', { velocity: 0.72 }),
  ]),
  makeMeasure(3, 'Bm', [
    n(0, 0.5, 2, 5, 4, 'm', { velocity: 0.78 }),
    n(0.5, 0.5, 1, 5, 4, 'a', { velocity: 0.82 }),
    n(1.0, 1.0, 1, 3, 2, 'a', { velocity: 0.8 }),
    n(2.0, 0.5, 1, 2, 1, 'a', { velocity: 0.78 }),
    n(2.5, 0.5, 2, 0, 0, 'm', { velocity: 0.74 }),
    n(3.0, 1.0, 2, 3, 2, 'm', { velocity: 0.78 }),
  ]),
  makeMeasure(4, 'F#m/C#', [
    n(0, 0.5, 2, 5, 4, 'm', { velocity: 0.8 }),
    n(0.5, 1.0, 2, 5, 4, 'm', { technique: 'vibrato', velocity: 0.82 }),
    n(1.5, 0.5, 2, 3, 2, 'm', { velocity: 0.78 }),
    n(2.0, 1.0, 4, 7, 3, 'i', { velocity: 0.78 }),
    n(3.0, 1.0, 4, 9, 4, 'i', { velocity: 0.8 }),
  ]),
  makeMeasure(5, 'Bm7', [
    n(0, 1.0, 4, 9, 3, 'i', { technique: 'vibrato', velocity: 0.8 }),
    n(1.0, 1.0, 3, 7, 1, 'm', { velocity: 0.78 }),
    n(2.0, 1.0, 3, 4, 1, 'm', { velocity: 0.76 }),
    n(3.0, 1.0, 4, 4, 1, 'i', { velocity: 0.74 }),
  ]),
  makeMeasure(6, 'Bm7', [
    n(0, 1.0, 3, 2, 1, 'm', { velocity: 0.74 }),
    n(1.0, 1.0, 3, 3, 2, 'm', { velocity: 0.76 }),
    n(2.0, 2.0, 4, 7, 4, 'i', { technique: 'vibrato', velocity: 0.78 }),
  ]),
  // Main Fingerstyle Groove Theme (7..14): Exact Songsterr melodic statement
  makeMeasure(
    7,
    'Bm',
    [
      n(0.5, 0.5, 3, 4, 1, 'i', { velocity: 0.8 }),
      n(1.0, 0.5, 3, 6, 3, 'i', { velocity: 0.82 }),
      n(1.5, 1.0, 3, 7, 4, 'i', { velocity: 0.84 }),
      n(2.5, 1.5, 3, 7, 3, 'i', { technique: 'vibrato', velocity: 0.82 }),
      n(2.5, 1.5, 2, 5, 1, 'm', { technique: 'vibrato', velocity: 0.84 }),
    ],
    'Main Groove'
  ),
  makeMeasure(8, 'G', [
    n(0, 1.0, 3, 7, 3, 'i', { velocity: 0.82 }),
    n(1.0, 1.0, 3, 4, 1, 'i', { velocity: 0.8 }),
    n(2.0, 1.0, 4, 4, 1, 'p', { velocity: 0.78 }),
    n(3.0, 1.0, 4, 7, 4, 'p', { velocity: 0.8 }),
  ]),
  makeMeasure(9, 'A', [
    n(0, 1.0, 2, 10, 1, 'm', { velocity: 0.84 }),
    n(1.0, 1.0, 2, 12, 3, 'm', { technique: 'vibrato', velocity: 0.86 }),
    n(2.0, 1.0, 2, 10, 1, 'm', { velocity: 0.82 }),
    n(3.0, 1.0, 3, 6, 1, 'i', { velocity: 0.8 }),
    n(3.0, 1.0, 2, 7, 2, 'm', { velocity: 0.82 }),
  ]),
  makeMeasure(10, 'Bm', [
    n(0, 2.0, 2, 7, 2, 'm', { technique: 'vibrato', velocity: 0.82 }),
    n(2.0, 1.0, 3, 7, 3, 'i', { velocity: 0.78 }),
    n(3.0, 1.0, 3, 4, 1, 'i', { velocity: 0.78 }),
  ]),
  makeMeasure(11, 'Bm', [
    n(0, 0.5, 1, 5, 1, 'a', { velocity: 0.84 }),
    n(0.5, 0.5, 1, 5, 1, 'a', { velocity: 0.84 }),
    n(1.0, 0.5, 1, 5, 1, 'a', { velocity: 0.84 }),
    n(1.5, 1.0, 1, 7, 3, 'a', { velocity: 0.86 }),
    n(2.5, 1.5, 1, 5, 1, 'a', { technique: 'vibrato', velocity: 0.84 }),
  ]),
  makeMeasure(12, 'G', [
    n(0, 0.5, 1, 5, 1, 'a', { velocity: 0.82 }),
    n(0.5, 1.0, 1, 7, 3, 'a', { velocity: 0.86 }),
    n(1.5, 0.5, 2, 7, 3, 'm', { velocity: 0.82 }),
    n(2.0, 1.0, 2, 5, 1, 'm', { velocity: 0.8 }),
    n(3.0, 0.5, 2, 0, 0, 'm', { velocity: 0.76 }),
    n(3.5, 0.5, 2, 5, 1, 'm', { velocity: 0.8 }),
  ]),
  makeMeasure(13, 'A', [
    n(0, 2.0, 3, 9, 3, 'i', { technique: 'vibrato', velocity: 0.84 }),
    n(2.0, 1.0, 2, 10, 1, 'm', { velocity: 0.84 }),
    n(3.0, 1.0, 2, 12, 3, 'm', { velocity: 0.86 }),
  ]),
  makeMeasure(14, 'Bm', [
    n(0, 1.0, 2, 10, 1, 'm', { velocity: 0.84 }),
    n(1.0, 1.0, 3, 11, 3, 'i', { velocity: 0.82 }),
    n(2.0, 1.0, 3, 9, 1, 'i', { velocity: 0.8 }),
    n(3.0, 1.0, 3, 7, 1, 'i', { velocity: 0.8 }),
  ]),
  // Soaring Melodic Solo (15..20): Exact Songsterr climax lines + Gmaj7/Bm7 swells
  makeMeasure(
    15,
    'Bm',
    [
      n(0, 1.0, 3, 9, 1, 'i', { velocity: 0.84 }),
      n(1.0, 0.75, 2, 10, 2, 'm', { velocity: 0.86 }),
      n(1.75, 1.25, 2, 12, 4, 'm', { technique: 'vibrato', velocity: 0.88 }),
      n(3.0, 1.0, 2, 10, 2, 'm', { velocity: 0.84 }),
    ],
    'Soaring Solo'
  ),
  makeMeasure(16, 'G', [
    n(0, 0.75, 3, 11, 3, 'i', { velocity: 0.84 }),
    n(0.75, 0.75, 3, 9, 1, 'i', { velocity: 0.82 }),
    n(1.5, 1.0, 3, 7, 1, 'i', { velocity: 0.82 }),
    n(2.5, 1.5, 3, 9, 3, 'i', { technique: 'vibrato', velocity: 0.86 }),
  ]),
  makeMeasure(17, 'A', [
    n(0, 1.0, 2, 10, 1, 'm', { velocity: 0.86 }),
    n(1.0, 1.0, 2, 12, 3, 'm', { technique: 'vibrato', velocity: 0.88 }),
    n(2.0, 0.5, 3, 11, 2, 'i', { velocity: 0.84 }),
    n(2.5, 0.5, 3, 9, 1, 'i', { velocity: 0.82 }),
    n(3.0, 0.5, 3, 11, 2, 'i', { velocity: 0.84 }),
    n(3.5, 0.5, 3, 9, 1, 'i', { velocity: 0.82 }),
  ]),
  makeMeasure(18, 'Bm', [
    n(0, 1.5, 3, 6, 1, 'i', { technique: 'vibrato', velocity: 0.84 }),
    n(1.5, 1.0, 3, 9, 4, 'i', { velocity: 0.86 }),
    n(2.5, 1.5, 3, 7, 2, 'i', { technique: 'vibrato', velocity: 0.86 }),
  ]),
  makeMeasure(19, 'Gmaj7/Bm7', [
    n(0, 1.0, 3, 7, 1, 'i', { barre: 7, velocity: 0.82 }),
    n(1.0, 1.0, 2, 7, 1, 'm', { barre: 7, velocity: 0.84 }),
    n(2.0, 1.0, 1, 10, 1, 'a', { technique: 'slideUp', slideTo: 14, velocity: 0.88 }),
    n(3.0, 1.0, 1, 14, 4, 'a', { technique: 'vibrato', velocity: 0.9 }),
  ]),
  makeMeasure(20, 'Gmaj7/Bm7', [
    n(0, 1.5, 1, 12, 2, 'a', { technique: 'vibrato', velocity: 0.86 }),
    n(1.5, 1.0, 1, 10, 1, 'a', { velocity: 0.82 }),
    n(2.5, 1.5, 2, 12, 3, 'm', { technique: 'vibrato', velocity: 0.84 }),
  ]),
  // Horizon Finale / Outro (21..24): Echoing the iconic intro and resolving on Bm
  makeMeasure(
    21,
    'Gmaj7/Bm7',
    [
      n(0, 1.0, 1, 5, 4, 'a', { velocity: 0.78 }),
      n(1.0, 1.0, 1, 3, 2, 'a', { velocity: 0.76 }),
      n(2.0, 1.0, 1, 2, 1, 'a', { velocity: 0.74 }),
      n(3.0, 1.0, 2, 0, 0, 'm', { technique: 'letRing', velocity: 0.72 }),
    ],
    'Horizon Finale'
  ),
  makeMeasure(22, 'A', [
    n(0, 1.5, 2, 3, 2, 'm', { technique: 'vibrato', velocity: 0.76 }),
    n(1.5, 0.75, 3, 2, 1, 'i', { velocity: 0.74 }),
    n(2.25, 0.75, 4, 4, 3, 'p', { velocity: 0.72 }),
    n(3.0, 1.0, 3, 2, 1, 'i', { technique: 'letRing', velocity: 0.72 }),
  ]),
  makeMeasure(23, 'Bm', [
    n(0, 1.5, 2, 3, 1, 'm', { technique: 'slideUp', slideTo: 7, velocity: 0.76 }),
    n(1.5, 2.5, 2, 7, 3, 'm', { technique: 'vibrato', velocity: 0.78 }),
  ]),
  makeMeasure(24, 'Bm', [
    n(0, 4.0, 3, 4, 3, 'i', { technique: 'letRing', velocity: 0.74 }),
    n(0, 4.0, 2, 3, 2, 'm', { technique: 'letRing', velocity: 0.76 }),
    n(0, 4.0, 1, 2, 1, 'a', { technique: 'letRing', velocity: 0.78 }),
  ]),
];

// ============================================================================
// EXPORT: ALBUM 2 (ETERNAMENTE) — TRACKS 7–12
// ============================================================================

export const ETERNAMENTE_PART_2: SongData[] = [
  {
    id: 'el-camino-de-mi-alma',
    albumId: 'eternamente',
    trackNumber: 7,
    title: 'El Camino De Mi Alma',
    durationLabel: '6:01',
    key: 'D Major / B Minor',
    bpm: 90,
    timeSignature: [4, 4],
    tuning: 'standard',
    difficulty: 'Intermediate',
    mood: 'Expansive, Warm & Meditative',
    story:
      'The six-minute spiritual centerpiece of Eternamente, unfolding from luminous open D major arpeggios into reflective B minor passages that breathe like a slow sunrise across high desert plains.',
    electroAcousticTip:
      'Dial in a warm Fender-style clean tube amp on the neck pickup with generous spring reverb and subtle tape delay; let open D and A bass notes bloom freely beneath unhurried slides.',
    chords: [CHORD_D, CHORD_BM, CHORD_G, CHORD_A, CHORD_EM, CHORD_FSHARP7],
    tracks: {
      lead: {
        role: 'lead',
        guitarist: 'Alejandro Gutiérrez',
        label: 'Lead Guitar',
        pickingStyle: 'fingerstyle',
        measures: elCaminoLead,
      },
      rhythm: {
        role: 'rhythm',
        guitarist: 'Estevan Gutiérrez',
        label: 'Rhythm Guitar',
        pickingStyle: 'fingerstyle',
        measures: elCaminoRhythm,
      },
    },
  },
  {
    id: 'cerca-de-ti',
    albumId: 'eternamente',
    trackNumber: 8,
    title: 'Cerca De Ti',
    durationLabel: '1:48',
    key: 'B Minor',
    bpm: 80,
    timeSignature: [4, 4],
    tuning: 'standard',
    difficulty: 'Intermediate',
    mood: 'Intimate, Whisper-Soft & Tender',
    story:
      'Opening with an iconic G–A–Bm7 chord-melody cascade at frets 3 through 10, Cerca De Ti settles into Estevan’s gentle fingernail-slap groove beneath Alejandro’s tender, singing concert-pitch lines.',
    electroAcousticTip:
      'Use a glassy Fender-style clean amp with lush spring reverb and light slapback delay; brush the muted fingernail slaps gently with the rhythm hand while letting the fret-7 Bm7 barre ring warmly.',
    chords: [CHORD_G_BARRE3, CHORD_A_BARRE5, CHORD_BM7_BARRE7, CHORD_D_POS7],
    tracks: {
      lead: {
        role: 'lead',
        guitarist: 'Alejandro Gutiérrez',
        label: 'Lead Guitar',
        pickingStyle: 'fingerstyle',
        measures: cercaLead,
      },
      rhythm: {
        role: 'rhythm',
        guitarist: 'Estevan Gutiérrez',
        label: 'Rhythm Guitar',
        pickingStyle: 'fingerstyle',
        measures: cercaRhythm,
      },
    },
  },
  {
    id: 'hombre-honrado',
    albumId: 'eternamente',
    trackNumber: 9,
    title: 'Hombre Honrado',
    durationLabel: '3:51',
    key: 'E Minor',
    bpm: 96,
    timeSignature: [4, 4],
    tuning: 'standard',
    difficulty: 'Beginner',
    mood: 'Dignified, Resonant & Proud',
    story:
      'Anchored by Estevan’s steady open-E bass stride and crisp percussive chord scratches, Hombre Honrado carries an unhurried frontier nobility answered by Alejandro’s proud lyrical lines.',
    electroAcousticTip:
      'Set a clean Fender-style amp with crisp single-coil articulation and medium spring reverb so the percussive mutes on beats 2 and 4 snap cleanly against the resonant low open E string.',
    chords: [CHORD_EM, CHORD_G, CHORD_C, CHORD_D, CHORD_AM, CHORD_B7],
    tracks: {
      lead: {
        role: 'lead',
        guitarist: 'Alejandro Gutiérrez',
        label: 'Lead Guitar',
        pickingStyle: 'fingerstyle',
        measures: hombreLead,
      },
      rhythm: {
        role: 'rhythm',
        guitarist: 'Estevan Gutiérrez',
        label: 'Rhythm Guitar',
        pickingStyle: 'fingerstyle',
        measures: hombreRhythm,
      },
    },
  },
  {
    id: 'el-sol-avenue',
    albumId: 'eternamente',
    trackNumber: 10,
    title: 'El Sol Avenue',
    durationLabel: '4:32',
    key: 'E Minor / G Major',
    bpm: 96,
    timeSignature: [4, 4],
    tuning: 'standard',
    difficulty: 'Intermediate',
    mood: 'Sunlit, Breezy & Golden-Hour Groove',
    story:
      'A buoyant golden-hour cruise cycling through Em–Am–D7–G–Cmaj7–Am–B7–Em with crisp muted chops, a sunlit B-string bridge motif, and shimmering 12th-fret E minor harmonics.',
    electroAcousticTip:
      'Run a sparkling Fender-style clean amp with spring reverb and gentle optical tremolo; keep the rhythm hand tight on the syncopated muted chops and touch fret 12 lightly for glassy Em harmonics.',
    chords: [CHORD_EM, CHORD_AM_BARRE5, CHORD_D7_POS3, CHORD_G_BARRE3, CHORD_CMAJ7_BARRE8, CHORD_B7_BARRE7, CHORD_D],
    tracks: {
      lead: {
        role: 'lead',
        guitarist: 'Alejandro Gutiérrez',
        label: 'Lead Guitar',
        pickingStyle: 'fingerstyle',
        measures: elSolLead,
      },
      rhythm: {
        role: 'rhythm',
        guitarist: 'Estevan Gutiérrez',
        label: 'Rhythm Guitar',
        pickingStyle: 'fingerstyle',
        measures: elSolRhythm,
      },
    },
  },
  {
    id: 'hoy-como-ayer',
    albumId: 'eternamente',
    trackNumber: 11,
    title: 'Hoy Como Ayer',
    durationLabel: '2:02',
    key: 'F Minor',
    bpm: 86,
    timeSignature: [4, 4],
    tuning: 'standard',
    difficulty: 'Intermediate',
    mood: 'Bittersweet, Nostalgic & Vintage Bolero',
    story:
      'Steeped in golden-age Latin American bolero harmony, Hoy Como Ayer weaves classic Fm–Bbm–Eb–Ab–C7 turnarounds beneath weeping slides and delicate half-step harmonic-minor resolutions.',
    electroAcousticTip:
      'Select the warm neck pickup into a clean Fender-style amp with deep spring reverb and soft vintage tremolo; let the E-natural over C7 linger with slow vibrato before resolving home to F.',
    chords: [CHORD_FM, CHORD_C7, CHORD_BBM, CHORD_EB, CHORD_AB],
    tracks: {
      lead: {
        role: 'lead',
        guitarist: 'Alejandro Gutiérrez',
        label: 'Lead Guitar',
        pickingStyle: 'fingerstyle',
        measures: hoyLead,
      },
      rhythm: {
        role: 'rhythm',
        guitarist: 'Estevan Gutiérrez',
        label: 'Rhythm Guitar',
        pickingStyle: 'fingerstyle',
        measures: hoyRhythm,
      },
    },
  },
  {
    id: 'nuevo-mundo',
    albumId: 'eternamente',
    trackNumber: 12,
    title: 'Nuevo Mundo',
    durationLabel: '4:24',
    key: 'B Minor',
    bpm: 82,
    timeSignature: [4, 4],
    tuning: 'standard',
    difficulty: 'Intermediate',
    mood: 'Cinematic, Horizon-Gazing & Transcendent',
    story:
      'A sweeping album finale unfolding from its iconic bell-like B minor intro into an interlocking Bm–G–A–Bm fingerstyle groove, soaring melodic solo, and radiant Gmaj7/Bm7 horizon swells.',
    electroAcousticTip:
      'Dial in wide Fender-style clean headroom with lush spring reverb and subtle slapback delay; build dynamics from the ringing intro chords through the interlocking groove into the radiant fret-7 Gmaj7/Bm7 swells.',
    chords: [CHORD_BM, CHORD_A, CHORD_FSHARPM_CSHARP, CHORD_BM7_BARRE7, CHORD_G_BARRE3, CHORD_GMAJ7_BM7],
    tracks: {
      lead: {
        role: 'lead',
        guitarist: 'Alejandro Gutiérrez',
        label: 'Lead Guitar',
        pickingStyle: 'fingerstyle',
        measures: nuevoLead,
      },
      rhythm: {
        role: 'rhythm',
        guitarist: 'Estevan Gutiérrez',
        label: 'Rhythm Guitar',
        pickingStyle: 'fingerstyle',
        measures: nuevoRhythm,
      },
    },
  },
];
