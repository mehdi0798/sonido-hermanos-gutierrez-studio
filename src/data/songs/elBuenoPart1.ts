import type {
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

/**
 * Ergonomic note builder guaranteeing valid finger assignment (0 iff fret === 0).
 */
function n(
  beat: number,
  duration: number,
  string: StringNumber,
  fret: number,
  finger: FingerNumber,
  pick: PickAction,
  opts: NoteOpts = {}
): TabNote {
  const safeFinger: FingerNumber = fret === 0 ? 0 : finger === 0 ? 1 : finger;
  const note: TabNote = {
    beat,
    duration,
    string,
    fret,
    finger: safeFinger,
    pick,
    velocity: opts.velocity ?? 0.78,
  };
  if (opts.technique) note.technique = opts.technique;
  if (opts.slideTo !== undefined) note.slideTo = opts.slideTo;
  if (opts.barre !== undefined) note.barre = opts.barre;
  return note;
}

/**
 * Helper to create a simultaneous double-stop (2-note harmony) with matching rhythm.
 */
function ds(
  beat: number,
  duration: number,
  sLow: StringNumber,
  fLow: number,
  fgLow: FingerNumber,
  sHigh: StringNumber,
  fHigh: number,
  fgHigh: FingerNumber,
  opts: NoteOpts & {
    pickLow?: PickAction;
    pickHigh?: PickAction;
    slideToLow?: number;
    slideToHigh?: number;
  } = {}
): TabNote[] {
  const { pickLow = 'i', pickHigh = 'm', slideToLow, slideToHigh, ...rest } = opts;
  return [
    n(beat, duration, sLow, fLow, fgLow, pickLow, {
      ...rest,
      slideTo: slideToLow ?? rest.slideTo,
    }),
    n(beat, duration, sHigh, fHigh, fgHigh, pickHigh, {
      ...rest,
      slideTo: slideToHigh ?? rest.slideTo,
      velocity: Math.min(1, (rest.velocity ?? 0.8) + 0.04),
    }),
  ];
}

interface ChordShapeSpec {
  bass: [StringNumber, number, FingerNumber];
  altBass: [StringNumber, number, FingerNumber];
  /** Upper 3 voicing strings ordered low-to-high (e.g. strings 4, 3, 2 or 3, 2, 1) */
  triad: [
    [StringNumber, number, FingerNumber],
    [StringNumber, number, FingerNumber],
    [StringNumber, number, FingerNumber],
  ];
  /** Optional index barre fret for fretted chord tones equal to barre */
  barre?: number;
  /** Full chord tones from lowest string to highest string for rolled endings */
  fullVoicing: Array<[StringNumber, number, FingerNumber]>;
}

function withBarre(fret: number, barre?: number): number | undefined {
  return barre !== undefined && fret === barre ? barre : undefined;
}

/**
 * Estevan's exact pulsing desert vamp:
 * Root bass (E:0) -> treble bloom (D:2/G:0/B:0) -> X muted chop -> treble bloom -> alt bass (A:2) -> treble bloom -> X muted chop -> treble/walk.
 */
function buildDesertSlapBar(
  index: number,
  chord: string,
  shape: ChordShapeSpec,
  section?: string,
  variant: 'intro' | 'groove' | 'walk' | 'bridge' = 'groove'
): Measure {
  const [bS, bF, bFg] = shape.bass;
  const [aS, aF, aFg] = shape.altBass;
  const [t1, t2, t3] = shape.triad;
  const br = shape.barre;

  const muteFret = br ?? 0;
  const muteFinger: FingerNumber = muteFret === 0 ? 0 : 1;

  const notes: TabNote[] = [
    // Beat 0: deep root bass strike (E:0 on Em)
    n(0, 0.5, bS, bF, bFg, 'p', { barre: withBarre(bF, br), velocity: 0.88 }),
    // Beat 0.5: ringing treble triad bloom (D:2 / G:0 / B:0 on Em)
    n(0.5, 0.45, t1[0], t1[1], t1[2], 'i', {
      barre: withBarre(t1[1], br),
      technique: 'letRing',
      velocity: 0.68,
    }),
    n(0.5, 0.45, t2[0], t2[1], t2[2], 'm', {
      barre: withBarre(t2[1], br),
      technique: 'letRing',
      velocity: 0.72,
    }),
    n(0.5, 0.45, t3[0], t3[1], t3[2], 'a', {
      barre: withBarre(t3[1], br),
      technique: 'letRing',
      velocity: 0.74,
    }),
    // Beat 1: percussive X muted string chop across strings 4-3-2
    n(1, 0.25, 4, muteFret, muteFinger, 'down', {
      technique: 'muted',
      barre: withBarre(muteFret, br),
      velocity: 0.7,
    }),
    n(1, 0.25, 3, muteFret, muteFinger, 'down', {
      technique: 'muted',
      barre: withBarre(muteFret, br),
      velocity: 0.72,
    }),
    n(1, 0.25, 2, muteFret, muteFinger, 'down', {
      technique: 'muted',
      barre: withBarre(muteFret, br),
      velocity: 0.68,
    }),
    // Beat 1.5: ringing treble triad answer (D:2 / G:0 / B:0 on Em)
    n(1.5, 0.45, t1[0], t1[1], t1[2], 'i', {
      barre: withBarre(t1[1], br),
      technique: 'letRing',
      velocity: 0.7,
    }),
    n(1.5, 0.45, t2[0], t2[1], t2[2], 'm', {
      barre: withBarre(t2[1], br),
      technique: 'letRing',
      velocity: 0.74,
    }),
    n(1.5, 0.45, t3[0], t3[1], t3[2], 'a', {
      barre: withBarre(t3[1], br),
      technique: 'letRing',
      velocity: 0.76,
    }),
    // Beat 2: alternating 5th bass anchor (A:2 on Em)
    n(2, 0.5, aS, aF, aFg, 'p', { barre: withBarre(aF, br), velocity: 0.82 }),
    // Beat 2.5: ringing treble triad bloom (D:2 / G:0 / B:0 on Em)
    n(2.5, 0.45, t1[0], t1[1], t1[2], 'i', {
      barre: withBarre(t1[1], br),
      technique: variant === 'intro' ? 'normal' : 'letRing',
      velocity: 0.66,
    }),
    n(2.5, 0.45, t2[0], t2[1], t2[2], 'm', {
      barre: withBarre(t2[1], br),
      technique: variant === 'intro' ? 'normal' : 'letRing',
      velocity: 0.7,
    }),
    n(2.5, 0.45, t3[0], t3[1], t3[2], 'a', {
      barre: withBarre(t3[1], br),
      technique: variant === 'intro' ? 'normal' : 'letRing',
      velocity: 0.72,
    }),
    // Beat 3: percussive X muted string chop
    n(3, 0.25, 4, muteFret, muteFinger, 'down', {
      technique: 'muted',
      barre: withBarre(muteFret, br),
      velocity: 0.7,
    }),
    n(3, 0.25, 3, muteFret, muteFinger, 'down', {
      technique: 'muted',
      barre: withBarre(muteFret, br),
      velocity: 0.72,
    }),
    n(3, 0.25, 2, muteFret, muteFinger, 'down', {
      technique: 'muted',
      barre: withBarre(muteFret, br),
      velocity: 0.68,
    }),
  ];

  if (variant === 'walk') {
    // Rising bass anticipation on beat 3.5 (F#2 on low E leading to G)
    notes.push(n(3.5, 0.5, 6, 2, 1, 'p', { velocity: 0.74 }));
  } else if (variant === 'bridge') {
    notes.push(
      n(3.5, 0.5, t2[0], t2[1], t2[2], 'm', {
        barre: withBarre(t2[1], br),
        technique: 'letRing',
        velocity: 0.72,
      }),
      n(3.5, 0.5, t3[0], t3[1], t3[2], 'a', {
        barre: withBarre(t3[1], br),
        technique: 'letRing',
        velocity: 0.74,
      })
    );
  } else {
    notes.push(
      n(3.5, 0.5, t1[0], t1[1], t1[2], 'i', {
        barre: withBarre(t1[1], br),
        technique: 'letRing',
        velocity: 0.68,
      }),
      n(3.5, 0.5, t2[0], t2[1], t2[2], 'm', {
        barre: withBarre(t2[1], br),
        technique: 'letRing',
        velocity: 0.72,
      }),
      n(3.5, 0.5, t3[0], t3[1], t3[2], 'a', {
        barre: withBarre(t3[1], br),
        technique: 'letRing',
        velocity: 0.74,
      })
    );
  }

  return { index, section, chord, notes };
}

/**
 * Highway alternating bass-chord barre pattern (Hermosa Drive & Los Chicos Tristes).
 */
function buildAlternatingBarreBar(
  index: number,
  chord: string,
  shape: ChordShapeSpec,
  section?: string,
  syncopated = true
): Measure {
  const [bS, bF, bFg] = shape.bass;
  const [aS, aF, aFg] = shape.altBass;
  const [t1, t2, t3] = shape.triad;
  const br = shape.barre;

  const notes: TabNote[] = [
    // Beat 0: root bass
    n(0, 0.75, bS, bF, bFg, 'p', { barre: withBarre(bF, br), velocity: 0.86 }),
    // Beat 1: chord answer
    n(1, 0.5, t1[0], t1[1], t1[2], 'i', { barre: withBarre(t1[1], br), velocity: 0.7 }),
    n(1, 0.5, t2[0], t2[1], t2[2], 'm', { barre: withBarre(t2[1], br), velocity: 0.74 }),
    n(1, 0.5, t3[0], t3[1], t3[2], 'a', { barre: withBarre(t3[1], br), velocity: 0.76 }),
    // Beat 1.5: gentle arpeggio pickup
    n(1.5, 0.5, t1[0], t1[1], t1[2], 'i', { barre: withBarre(t1[1], br), velocity: 0.62 }),
    // Beat 2: alternating 5th bass
    n(2, 0.75, aS, aF, aFg, 'p', { barre: withBarre(aF, br), velocity: 0.8 }),
  ];

  if (syncopated) {
    notes.push(
      // Beat 2.5: syncopated Latin-Western upbeat stab
      n(2.5, 0.5, t2[0], t2[1], t2[2], 'm', { barre: withBarre(t2[1], br), velocity: 0.72 }),
      n(2.5, 0.5, t3[0], t3[1], t3[2], 'a', { barre: withBarre(t3[1], br), velocity: 0.75 }),
      // Beat 3: thumb dampened bass anchor
      n(3, 0.5, bS, bF, bFg, 'p', {
        barre: withBarre(bF, br),
        technique: 'palmMute',
        velocity: 0.7,
      }),
      // Beat 3.5: ringing treble turnaround
      n(3.5, 0.5, t1[0], t1[1], t1[2], 'i', { barre: withBarre(t1[1], br), velocity: 0.66 }),
      n(3.5, 0.5, t2[0], t2[1], t2[2], 'm', { barre: withBarre(t2[1], br), velocity: 0.7 })
    );
  } else {
    notes.push(
      n(3, 0.5, t1[0], t1[1], t1[2], 'i', { barre: withBarre(t1[1], br), velocity: 0.7 }),
      n(3, 0.5, t2[0], t2[1], t2[2], 'm', { barre: withBarre(t2[1], br), velocity: 0.72 }),
      n(3, 0.5, t3[0], t3[1], t3[2], 'a', { barre: withBarre(t3[1], br), velocity: 0.75 }),
      n(3.5, 0.5, t2[0], t2[1], t2[2], 'm', { barre: withBarre(t2[1], br), velocity: 0.65 })
    );
  }

  return { index, section, chord, notes };
}

/**
 * Vast open-sky bolero fingerpicked arpeggio pattern (p-i-m-a-m-i-p-m).
 */
function buildBoleroArpBar(
  index: number,
  chord: string,
  shape: ChordShapeSpec,
  section?: string,
  swell = false
): Measure {
  const [bS, bF, bFg] = shape.bass;
  const [aS, aF, aFg] = shape.altBass;
  const [t1, t2, t3] = shape.triad;
  const br = shape.barre;

  const notes: TabNote[] = [
    n(0, 1.5, bS, bF, bFg, 'p', {
      barre: withBarre(bF, br),
      technique: 'letRing',
      velocity: 0.82,
    }),
    n(0.5, 0.75, t1[0], t1[1], t1[2], 'i', {
      barre: withBarre(t1[1], br),
      technique: 'letRing',
      velocity: 0.66,
    }),
    n(1, 0.75, t2[0], t2[1], t2[2], 'm', {
      barre: withBarre(t2[1], br),
      technique: 'letRing',
      velocity: 0.72,
    }),
    n(1.5, 0.75, t3[0], t3[1], t3[2], 'a', {
      barre: withBarre(t3[1], br),
      technique: 'letRing',
      velocity: 0.76,
    }),
    n(2, 1.0, aS, aF, aFg, 'p', {
      barre: withBarre(aF, br),
      technique: 'letRing',
      velocity: 0.76,
    }),
    n(2.5, 0.75, t2[0], t2[1], t2[2], 'm', {
      barre: withBarre(t2[1], br),
      technique: 'letRing',
      velocity: 0.7,
    }),
    n(3, 0.75, t1[0], t1[1], t1[2], 'i', {
      barre: withBarre(t1[1], br),
      technique: 'letRing',
      velocity: 0.68,
    }),
    n(3.5, 0.5, swell ? t3[0] : t2[0], swell ? t3[1] : t2[1], swell ? t3[2] : t2[2], swell ? 'a' : 'm', {
      barre: withBarre(swell ? t3[1] : t2[1], br),
      technique: 'letRing',
      velocity: 0.72,
    }),
  ];

  return { index, section, chord, notes };
}

/**
 * Driving palm-muted eighth-note motorik desert pulse (Thunderbird).
 */
function buildMotorikPulseBar(
  index: number,
  chord: string,
  shape: ChordShapeSpec,
  section?: string,
  openAccent = false
): Measure {
  const [bS, bF, bFg] = shape.bass;
  const [aS, aF, aFg] = shape.altBass;
  const [t1, t2, t3] = shape.triad;
  const br = shape.barre;

  const notes: TabNote[] = [
    n(0, 0.45, bS, bF, bFg, 'down', {
      barre: withBarre(bF, br),
      technique: 'palmMute',
      velocity: 0.88,
    }),
    n(0.5, 0.45, bS, bF, bFg, 'up', {
      barre: withBarre(bF, br),
      technique: 'palmMute',
      velocity: 0.68,
    }),
    n(1, 0.45, aS, aF, aFg, 'down', {
      barre: withBarre(aF, br),
      technique: 'palmMute',
      velocity: 0.78,
    }),
    // Beat 1.5: crisp desert chord stab cutting through the palm-muted pulse
    n(1.5, 0.5, t1[0], t1[1], t1[2], 'up', {
      barre: withBarre(t1[1], br),
      technique: openAccent ? 'letRing' : 'normal',
      velocity: 0.74,
    }),
    n(1.5, 0.5, t2[0], t2[1], t2[2], 'up', {
      barre: withBarre(t2[1], br),
      technique: openAccent ? 'letRing' : 'normal',
      velocity: 0.78,
    }),
    n(2, 0.45, bS, bF, bFg, 'down', {
      barre: withBarre(bF, br),
      technique: 'palmMute',
      velocity: 0.84,
    }),
    n(2.5, 0.45, aS, aF, aFg, 'up', {
      barre: withBarre(aF, br),
      technique: 'palmMute',
      velocity: 0.7,
    }),
    n(3, 0.45, bS, bF, bFg, 'down', {
      barre: withBarre(bF, br),
      technique: 'palmMute',
      velocity: 0.8,
    }),
    // Beat 3.5: sparkling top-string answer
    n(3.5, 0.5, t2[0], t2[1], t2[2], 'up', {
      barre: withBarre(t2[1], br),
      velocity: 0.72,
    }),
    n(3.5, 0.5, t3[0], t3[1], t3[2], 'up', {
      barre: withBarre(t3[1], br),
      velocity: 0.76,
    }),
  ];

  return { index, section, chord, notes };
}

/**
 * Warm final measure: rolled clean vintage electric chord ringing into spring reverb.
 */
function buildFinalChordBar(
  index: number,
  chord: string,
  shape: ChordShapeSpec,
  section?: string
): Measure {
  const br = shape.barre;
  const notes: TabNote[] = shape.fullVoicing.map(([s, f, fg], idx) =>
    n(Number((idx * 0.08).toFixed(2)), Math.max(2.8, 3.8 - idx * 0.08), s, f, fg, 'down', {
      barre: withBarre(f, br),
      technique: 'letRing',
      velocity: Math.max(0.62, 0.84 - idx * 0.03),
    })
  );
  return { index, section, chord, notes };
}

// ============================================================================
// TRACK 1: EL BUENO Y EL MALO (E Minor, 64 BPM, 4/4, Standard)
// ============================================================================

const EM_SHAPES: Record<string, ChordShapeSpec> = {
  Em: {
    bass: [6, 0, 0],
    altBass: [5, 2, 2],
    triad: [
      [4, 2, 3],
      [3, 0, 0],
      [2, 0, 0],
    ],
    fullVoicing: [
      [6, 0, 0],
      [5, 2, 2],
      [4, 2, 3],
      [3, 0, 0],
      [2, 0, 0],
      [1, 0, 0],
    ],
  },
  G: {
    bass: [6, 3, 2],
    altBass: [5, 2, 1],
    triad: [
      [4, 0, 0],
      [3, 0, 0],
      [2, 0, 0],
    ],
    fullVoicing: [
      [6, 3, 2],
      [5, 2, 1],
      [4, 0, 0],
      [3, 0, 0],
      [2, 0, 0],
      [1, 3, 3],
    ],
  },
  A: {
    bass: [5, 0, 0],
    altBass: [4, 2, 1],
    triad: [
      [4, 2, 1],
      [3, 2, 2],
      [2, 2, 3],
    ],
    fullVoicing: [
      [5, 0, 0],
      [4, 2, 1],
      [3, 2, 2],
      [2, 2, 3],
      [1, 0, 0],
    ],
  },
  Bm: {
    bass: [5, 2, 1],
    altBass: [4, 4, 3],
    triad: [
      [4, 4, 3],
      [3, 4, 4],
      [2, 3, 2],
    ],
    barre: 2,
    fullVoicing: [
      [5, 2, 1],
      [4, 4, 3],
      [3, 4, 4],
      [2, 3, 2],
      [1, 2, 1],
    ],
  },
  C: {
    bass: [5, 3, 3],
    altBass: [4, 2, 2],
    triad: [
      [4, 2, 2],
      [3, 0, 0],
      [2, 1, 1],
    ],
    fullVoicing: [
      [5, 3, 3],
      [4, 2, 2],
      [3, 0, 0],
      [2, 1, 1],
      [1, 0, 0],
    ],
  },
  B7: {
    bass: [5, 2, 2],
    altBass: [4, 1, 1],
    triad: [
      [3, 2, 3],
      [2, 0, 0],
      [1, 2, 4],
    ],
    fullVoicing: [
      [5, 2, 2],
      [4, 1, 1],
      [3, 2, 3],
      [2, 0, 0],
      [1, 2, 4],
    ],
  },
};

/**
 * Verified opening motif for El Bueno Y El Malo:
 * D:0h2p0 -> A:0h2 -> Em [0-2-2-0-0-0] slow desert chord bloom.
 */
function buildElBuenoOpeningRiffBar(index: number, section?: string): Measure {
  return {
    index,
    section,
    chord: 'Em',
    notes: [
      // D: 0 h 2 p 0
      n(0, 0.25, 4, 0, 0, 'down', { velocity: 0.8 }),
      n(0.25, 0.25, 4, 2, 2, 'down', { technique: 'hammerOn', velocity: 0.82 }),
      n(0.5, 0.25, 4, 0, 0, 'up', { technique: 'pullOff', velocity: 0.76 }),
      // A: 0 h 2
      n(0.75, 0.25, 5, 0, 0, 'down', { velocity: 0.8 }),
      n(1, 0.45, 5, 2, 2, 'down', { technique: 'hammerOn', velocity: 0.84 }),
      // Full Em [0-2-2-0-0-0] slow warm electric chord roll
      n(1.5, 2.0, 6, 0, 0, 'down', { technique: 'letRing', velocity: 0.86 }),
      n(1.56, 1.94, 5, 2, 2, 'down', { technique: 'letRing', velocity: 0.82 }),
      n(1.62, 1.88, 4, 2, 3, 'down', { technique: 'letRing', velocity: 0.8 }),
      n(1.68, 1.82, 3, 0, 0, 'down', { technique: 'letRing', velocity: 0.76 }),
      n(1.74, 1.76, 2, 0, 0, 'down', { technique: 'letRing', velocity: 0.74 }),
      n(1.8, 1.7, 1, 0, 0, 'down', { technique: 'letRing', velocity: 0.72 }),
      // Rising bass pickup leading into G
      n(3.5, 0.5, 6, 2, 1, 'p', { velocity: 0.74 }),
    ],
  };
}

const elBuenoRhythm: Measure[] = [
  // Intro (M1-4): Iconic opening motif (D:0h2p0 -> A:0h2 -> Em -> G -> A -> Em pulsing desert vamp)
  buildElBuenoOpeningRiffBar(1, 'Intro'),
  {
    index: 2,
    chord: 'G',
    notes: [
      // Full G [3-2-0-0-0-3] clean electric roll
      n(0, 1.8, 6, 3, 2, 'down', { technique: 'letRing', velocity: 0.86 }),
      n(0.06, 1.74, 5, 2, 1, 'down', { technique: 'letRing', velocity: 0.82 }),
      n(0.12, 1.68, 4, 0, 0, 'down', { technique: 'letRing', velocity: 0.78 }),
      n(0.18, 1.62, 3, 0, 0, 'down', { technique: 'letRing', velocity: 0.76 }),
      n(0.24, 1.56, 2, 0, 0, 'down', { technique: 'letRing', velocity: 0.74 }),
      n(0.3, 1.5, 1, 3, 3, 'down', { technique: 'letRing', velocity: 0.74 }),
      // Desert stride pulse answer
      n(2, 0.5, 6, 3, 2, 'p', { velocity: 0.82 }),
      n(2.5, 0.45, 4, 0, 0, 'i', { technique: 'letRing', velocity: 0.68 }),
      n(2.5, 0.45, 3, 0, 0, 'm', { technique: 'letRing', velocity: 0.7 }),
      n(2.5, 0.45, 2, 0, 0, 'a', { technique: 'letRing', velocity: 0.72 }),
      n(3, 0.25, 4, 0, 0, 'down', { technique: 'muted', velocity: 0.68 }),
      n(3, 0.25, 3, 0, 0, 'down', { technique: 'muted', velocity: 0.7 }),
      n(3, 0.25, 2, 0, 0, 'down', { technique: 'muted', velocity: 0.66 }),
      n(3.5, 0.5, 4, 0, 0, 'i', { technique: 'letRing', velocity: 0.68 }),
      n(3.5, 0.5, 3, 0, 0, 'm', { technique: 'letRing', velocity: 0.72 }),
    ],
  },
  {
    index: 3,
    chord: 'A',
    notes: [
      // Low desert A [5-4-2-2-x-x] rolled chord opening
      n(0, 1.75, 6, 5, 4, 'down', { technique: 'letRing', velocity: 0.86 }),
      n(0.06, 1.69, 5, 4, 3, 'down', { technique: 'letRing', velocity: 0.82 }),
      n(0.12, 1.63, 4, 2, 1, 'down', { barre: 2, technique: 'letRing', velocity: 0.8 }),
      n(0.18, 1.57, 3, 2, 1, 'down', { barre: 2, technique: 'letRing', velocity: 0.78 }),
      // Open A [x-0-2-2-2-0] desert answer + muted chop
      n(2, 0.5, 5, 0, 0, 'p', { velocity: 0.82 }),
      n(2.5, 0.45, 4, 2, 1, 'i', { technique: 'letRing', velocity: 0.7 }),
      n(2.5, 0.45, 3, 2, 2, 'm', { technique: 'letRing', velocity: 0.72 }),
      n(2.5, 0.45, 2, 2, 3, 'a', { technique: 'letRing', velocity: 0.74 }),
      n(3, 0.25, 4, 0, 0, 'down', { technique: 'muted', velocity: 0.68 }),
      n(3, 0.25, 3, 0, 0, 'down', { technique: 'muted', velocity: 0.7 }),
      n(3, 0.25, 2, 0, 0, 'down', { technique: 'muted', velocity: 0.66 }),
      n(3.5, 0.5, 4, 2, 1, 'i', { technique: 'letRing', velocity: 0.68 }),
      n(3.5, 0.5, 3, 2, 2, 'm', { technique: 'letRing', velocity: 0.7 }),
      n(3.5, 0.5, 2, 2, 3, 'a', { technique: 'letRing', velocity: 0.72 }),
    ],
  },
  // M4: Estevan locks into his exact pulsing Em desert vamp (E:0 -> D:2/G:0/B:0 -> X -> D:2/G:0/B:0 -> A:2)
  buildDesertSlapBar(4, 'Em', EM_SHAPES.Em, undefined, 'groove'),
  // Theme A (M5-8)
  buildDesertSlapBar(5, 'Em', EM_SHAPES.Em, 'Theme A', 'walk'),
  buildDesertSlapBar(6, 'G', EM_SHAPES.G, undefined, 'groove'),
  buildDesertSlapBar(7, 'A', EM_SHAPES.A, undefined, 'groove'),
  buildDesertSlapBar(8, 'Em', EM_SHAPES.Em, undefined, 'groove'),
  // Bridge (M9-12)
  buildDesertSlapBar(9, 'Bm', EM_SHAPES.Bm, 'Bridge', 'bridge'),
  buildDesertSlapBar(10, 'C', EM_SHAPES.C, undefined, 'bridge'),
  buildDesertSlapBar(11, 'B7', EM_SHAPES.B7, undefined, 'bridge'),
  buildDesertSlapBar(12, 'Em', EM_SHAPES.Em, undefined, 'groove'),
  // Theme A' / Solo (M13-16)
  buildDesertSlapBar(13, 'Em', EM_SHAPES.Em, "Theme A' / Solo", 'walk'),
  buildDesertSlapBar(14, 'G', EM_SHAPES.G, undefined, 'groove'),
  buildDesertSlapBar(15, 'A', EM_SHAPES.A, undefined, 'groove'),
  buildDesertSlapBar(16, 'Em', EM_SHAPES.Em, undefined, 'groove'),
  // Outro (M17-20): Reprises the signature opening motif before settling on B7 -> Em
  buildElBuenoOpeningRiffBar(17, 'Outro'),
  buildDesertSlapBar(18, 'G', EM_SHAPES.G, undefined, 'groove'),
  buildBoleroArpBar(19, 'B7', EM_SHAPES.B7, undefined, true),
  buildFinalChordBar(20, 'Em', EM_SHAPES.Em),
];

const elBuenoLead: Measure[] = [
  // Intro (M1-4): Atmospheric vintage-reverb swells answering Estevan's opening Em -> G -> A -> Em statement
  {
    index: 1,
    section: 'Intro',
    chord: 'Em',
    notes: [
      // Lets Estevan's D:0h2p0 -> A:0h2 -> Em lick breathe, then blooms softly on E4
      n(2, 2, 3, 9, 3, 'down', { technique: 'vibrato', velocity: 0.66 }),
    ],
  },
  {
    index: 2,
    chord: 'G',
    notes: [
      n(0.5, 1.5, 2, 8, 2, 'down', { technique: 'vibrato', velocity: 0.74 }),
      n(2, 1, 1, 7, 1, 'up', { velocity: 0.76 }),
      n(3, 1, 1, 10, 4, 'down', { technique: 'letRing', velocity: 0.78 }),
    ],
  },
  {
    index: 3,
    chord: 'A',
    notes: [
      // E Dorian C#5 floating over A major
      n(0.5, 1.5, 1, 9, 3, 'down', { technique: 'vibrato', velocity: 0.8 }),
      n(2, 1, 1, 7, 1, 'up', { technique: 'slideDown', slideTo: 5, velocity: 0.76 }),
      n(3, 1, 1, 5, 1, 'down', { technique: 'vibrato', velocity: 0.76 }),
    ],
  },
  {
    index: 4,
    chord: 'Em',
    notes: [
      n(1, 0.5, 3, 7, 1, 'down', { technique: 'slideUp', slideTo: 9, velocity: 0.76 }),
      n(1.5, 1.5, 3, 9, 3, 'down', { technique: 'vibrato', velocity: 0.82 }),
      n(3, 1, 2, 8, 2, 'up', { technique: 'letRing', velocity: 0.74 }),
    ],
  },
  // Theme A (M5-8)
  {
    index: 5,
    section: 'Theme A',
    chord: 'Em',
    notes: [
      n(0, 1, 2, 5, 1, 'down', { technique: 'vibrato', velocity: 0.84 }),
      n(1, 1, 2, 8, 4, 'down', { technique: 'vibrato', velocity: 0.86 }),
      n(2.5, 0.5, 1, 7, 3, 'down', { velocity: 0.82 }),
      n(3, 0.5, 1, 5, 1, 'up', { technique: 'pullOff', velocity: 0.76 }),
      n(3.5, 0.5, 2, 8, 4, 'down', { velocity: 0.78 }),
    ],
  },
  {
    index: 6,
    chord: 'G',
    notes: [
      n(0, 0.5, 2, 7, 3, 'down', { technique: 'slideUp', slideTo: 8, velocity: 0.8 }),
      n(0.5, 1.5, 2, 8, 4, 'down', { technique: 'vibrato', velocity: 0.86 }),
      n(2, 1, 1, 7, 2, 'up', { velocity: 0.8 }),
      n(3, 1, 1, 10, 4, 'down', { technique: 'vibrato', velocity: 0.88 }),
    ],
  },
  {
    index: 7,
    chord: 'A',
    notes: [
      // E Dorian C#5 singing over A major
      n(0, 1.5, 1, 9, 3, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(1.5, 0.5, 1, 7, 1, 'up', { technique: 'slideDown', slideTo: 5, velocity: 0.8 }),
      n(2, 1, 1, 5, 1, 'down', { technique: 'vibrato', velocity: 0.82 }),
      n(3, 1, 2, 5, 1, 'down', { technique: 'letRing', velocity: 0.76 }),
    ],
  },
  {
    index: 8,
    chord: 'Em',
    notes: [
      n(0, 0.5, 2, 5, 1, 'down', { velocity: 0.8 }),
      n(0.5, 0.5, 2, 7, 3, 'up', { technique: 'hammerOn', velocity: 0.76 }),
      n(1, 1.5, 2, 5, 1, 'down', { technique: 'vibrato', velocity: 0.84 }),
      n(2.5, 1.5, 3, 4, 1, 'down', { technique: 'letRing', velocity: 0.74 }),
    ],
  },
  // Bridge (M9-12)
  {
    index: 9,
    section: 'Bridge',
    chord: 'Bm',
    notes: [
      n(0, 0.5, 2, 7, 1, 'down', { velocity: 0.8 }),
      n(0.5, 1.5, 1, 7, 1, 'up', { technique: 'vibrato', velocity: 0.88 }),
      n(2, 1, 1, 10, 4, 'down', { technique: 'vibrato', velocity: 0.86 }),
      n(3, 1, 1, 7, 1, 'up', { velocity: 0.8 }),
    ],
  },
  {
    index: 10,
    chord: 'C',
    notes: [
      n(0, 1.5, 1, 8, 2, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(1.5, 0.5, 1, 7, 1, 'up', { velocity: 0.8 }),
      n(2, 1, 2, 8, 2, 'down', { technique: 'vibrato', velocity: 0.82 }),
      n(3, 1, 2, 5, 1, 'down', { technique: 'letRing', velocity: 0.76 }),
    ],
  },
  {
    index: 11,
    chord: 'B7',
    notes: [
      // E Harmonic minor D#4 tension on string 3 fret 8
      n(0, 1, 3, 8, 2, 'down', { technique: 'vibrato', velocity: 0.86 }),
      n(1, 0.5, 2, 7, 1, 'up', { velocity: 0.82 }),
      n(1.5, 1, 1, 7, 1, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(2.5, 0.5, 1, 8, 2, 'up', { technique: 'pullOff', velocity: 0.82 }),
      n(3, 0.5, 1, 7, 1, 'down', { velocity: 0.8 }),
      n(3.5, 0.5, 3, 8, 2, 'down', { velocity: 0.84 }),
    ],
  },
  {
    index: 12,
    chord: 'Em',
    notes: [
      ...ds(0, 2, 3, 9, 3, 2, 8, 2, { technique: 'vibrato', velocity: 0.88 }),
      n(2, 1.5, 2, 5, 1, 'down', { technique: 'vibrato', velocity: 0.82 }),
      n(3.5, 0.5, 3, 4, 1, 'down', { velocity: 0.74 }),
    ],
  },
  // Theme A' / Solo (M13-16)
  {
    index: 13,
    section: "Theme A' / Solo",
    chord: 'Em',
    notes: [
      // Parallel desert 3rds climbing Em (5/8 & 3/7)
      ...ds(0, 1, 2, 5, 3, 1, 3, 1, {
        technique: 'slideUp',
        slideToLow: 8,
        slideToHigh: 7,
        velocity: 0.84,
      }),
      ...ds(1, 1, 2, 8, 3, 1, 7, 2, { technique: 'vibrato', velocity: 0.88 }),
      ...ds(2, 1, 2, 10, 3, 1, 8, 1, { velocity: 0.86 }),
      ...ds(3, 1, 2, 12, 3, 1, 10, 1, { technique: 'vibrato', velocity: 0.9 }),
    ],
  },
  {
    index: 14,
    chord: 'G',
    notes: [
      n(0, 0.5, 1, 14, 3, 'down', { velocity: 0.86 }),
      n(0.5, 1, 1, 15, 4, 'up', { technique: 'vibrato', velocity: 0.92 }),
      n(1.5, 0.5, 1, 14, 3, 'down', { technique: 'slideDown', slideTo: 12, velocity: 0.84 }),
      n(2, 0.5, 1, 12, 1, 'down', { velocity: 0.82 }),
      n(2.5, 1.5, 2, 15, 4, 'down', { technique: 'vibrato', velocity: 0.88 }),
    ],
  },
  {
    index: 15,
    chord: 'A',
    notes: [
      ...ds(0, 1.5, 2, 10, 3, 1, 9, 2, { technique: 'vibrato', velocity: 0.9 }),
      n(1.5, 1, 1, 12, 4, 'up', { technique: 'vibrato', velocity: 0.88 }),
      n(2.5, 0.5, 1, 9, 1, 'down', { velocity: 0.82 }),
      n(3, 1, 2, 10, 2, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  {
    index: 16,
    chord: 'Em',
    notes: [
      n(0, 0.5, 2, 12, 3, 'down', { technique: 'slideDown', slideTo: 8, velocity: 0.86 }),
      n(0.5, 1, 2, 8, 2, 'down', { technique: 'vibrato', velocity: 0.84 }),
      n(1.5, 1.5, 2, 5, 1, 'down', { technique: 'vibrato', velocity: 0.84 }),
      n(3, 1, 3, 4, 1, 'down', { technique: 'letRing', velocity: 0.74 }),
    ],
  },
  // Outro (M17-20)
  {
    index: 17,
    section: 'Outro',
    chord: 'Em',
    notes: [
      n(1.5, 0.5, 2, 8, 4, 'down', { velocity: 0.8 }),
      n(2, 0.5, 2, 7, 3, 'up', { technique: 'pullOff', velocity: 0.76 }),
      n(2.5, 1.5, 2, 5, 1, 'down', { technique: 'vibrato', velocity: 0.82 }),
    ],
  },
  {
    index: 18,
    chord: 'G',
    notes: [
      n(0, 1.5, 2, 8, 2, 'down', { technique: 'vibrato', velocity: 0.8 }),
      n(1.5, 1, 1, 7, 1, 'up', { velocity: 0.78 }),
      n(2.5, 1.5, 1, 10, 4, 'down', { technique: 'vibrato', velocity: 0.82 }),
    ],
  },
  {
    index: 19,
    chord: 'B7',
    notes: [
      n(0, 1, 2, 4, 1, 'down', { technique: 'vibrato', velocity: 0.78 }),
      n(1, 1, 2, 7, 4, 'up', { velocity: 0.8 }),
      n(2, 2, 1, 7, 4, 'down', { technique: 'vibrato', velocity: 0.82 }),
    ],
  },
  {
    index: 20,
    chord: 'Em',
    notes: [
      // Shimmering 12th-fret natural harmonics fading into spring reverb
      n(0, 3.5, 3, 12, 3, 'i', { technique: 'harmonic', velocity: 0.72 }),
      n(0.5, 3.2, 2, 12, 3, 'm', { technique: 'harmonic', velocity: 0.74 }),
      n(1, 3, 1, 12, 3, 'a', { technique: 'harmonic', velocity: 0.78 }),
    ],
  },
];

// ============================================================================
// TRACK 2: HERMOSA DRIVE (F# Minor, 93 BPM, 4/4, Standard)
// ============================================================================

const FSHARPM_SHAPES: Record<string, ChordShapeSpec> = {
  'F#m': {
    bass: [6, 2, 1],
    altBass: [5, 4, 3],
    triad: [
      [4, 4, 4],
      [3, 2, 1],
      [2, 2, 1],
    ],
    barre: 2,
    fullVoicing: [
      [6, 2, 1],
      [5, 4, 3],
      [4, 4, 4],
      [3, 2, 1],
      [2, 2, 1],
      [1, 2, 1],
    ],
  },
  E: {
    bass: [6, 0, 0],
    altBass: [5, 2, 2],
    triad: [
      [4, 2, 3],
      [3, 1, 1],
      [2, 0, 0],
    ],
    fullVoicing: [
      [6, 0, 0],
      [5, 2, 2],
      [4, 2, 3],
      [3, 1, 1],
      [2, 0, 0],
      [1, 0, 0],
    ],
  },
  Bm: {
    bass: [5, 2, 1],
    altBass: [4, 4, 3],
    triad: [
      [4, 4, 3],
      [3, 4, 4],
      [2, 3, 2],
    ],
    barre: 2,
    fullVoicing: [
      [5, 2, 1],
      [4, 4, 3],
      [3, 4, 4],
      [2, 3, 2],
      [1, 2, 1],
    ],
  },
  'C#7': {
    bass: [5, 4, 1],
    altBass: [4, 6, 3],
    triad: [
      [3, 4, 1],
      [2, 6, 4],
      [1, 4, 1],
    ],
    barre: 4,
    fullVoicing: [
      [5, 4, 1],
      [4, 6, 3],
      [3, 4, 1],
      [2, 6, 4],
      [1, 4, 1],
    ],
  },
  D: {
    bass: [4, 0, 0],
    altBass: [5, 0, 0],
    triad: [
      [3, 2, 1],
      [2, 3, 3],
      [1, 2, 2],
    ],
    fullVoicing: [
      [4, 0, 0],
      [3, 2, 1],
      [2, 3, 3],
      [1, 2, 2],
    ],
  },
};

const hermosaRhythm: Measure[] = [
  // Intro (M1-2)
  buildAlternatingBarreBar(1, 'F#m', FSHARPM_SHAPES['F#m'], 'Intro', false),
  buildAlternatingBarreBar(2, 'F#m', FSHARPM_SHAPES['F#m'], undefined, true),
  // Theme A (M3-6)
  buildAlternatingBarreBar(3, 'F#m', FSHARPM_SHAPES['F#m'], 'Theme A', true),
  buildAlternatingBarreBar(4, 'E', FSHARPM_SHAPES.E, undefined, true),
  buildAlternatingBarreBar(5, 'Bm', FSHARPM_SHAPES.Bm, undefined, true),
  buildAlternatingBarreBar(6, 'C#7', FSHARPM_SHAPES['C#7'], undefined, true),
  // Theme A Response (M7-10)
  buildAlternatingBarreBar(7, 'F#m', FSHARPM_SHAPES['F#m'], 'Theme A (Cruise)', true),
  buildAlternatingBarreBar(8, 'E', FSHARPM_SHAPES.E, undefined, true),
  buildAlternatingBarreBar(9, 'Bm', FSHARPM_SHAPES.Bm, undefined, true),
  buildAlternatingBarreBar(10, 'C#7', FSHARPM_SHAPES['C#7'], undefined, true),
  // Bridge (M11-14)
  buildBoleroArpBar(11, 'D', FSHARPM_SHAPES.D, 'Bridge', true),
  buildAlternatingBarreBar(12, 'C#7', FSHARPM_SHAPES['C#7'], undefined, true),
  buildAlternatingBarreBar(13, 'F#m', FSHARPM_SHAPES['F#m'], undefined, true),
  buildBoleroArpBar(14, 'E', FSHARPM_SHAPES.E, undefined, true),
  // Theme A' / Solo (M15-18)
  buildAlternatingBarreBar(15, 'F#m', FSHARPM_SHAPES['F#m'], "Theme A' / Solo", true),
  buildAlternatingBarreBar(16, 'D', FSHARPM_SHAPES.D, undefined, true),
  buildAlternatingBarreBar(17, 'Bm', FSHARPM_SHAPES.Bm, undefined, true),
  buildAlternatingBarreBar(18, 'C#7', FSHARPM_SHAPES['C#7'], undefined, true),
  // Outro (M19-20)
  buildBoleroArpBar(19, 'D', FSHARPM_SHAPES.D, 'Outro', false),
  buildFinalChordBar(20, 'F#m', FSHARPM_SHAPES['F#m']),
];

const hermosaLead: Measure[] = [
  // Intro (M1-2)
  {
    index: 1,
    section: 'Intro',
    chord: 'F#m',
    notes: [
      n(0, 2, 3, 11, 3, 'down', { technique: 'letRing', velocity: 0.65 }),
      n(2.5, 1.5, 2, 10, 2, 'up', { technique: 'vibrato', velocity: 0.74 }),
    ],
  },
  {
    index: 2,
    chord: 'F#m',
    notes: [
      n(0, 0.5, 3, 9, 1, 'down', { technique: 'slideUp', slideTo: 11, velocity: 0.78 }),
      n(0.5, 2, 3, 11, 3, 'down', { technique: 'vibrato', velocity: 0.84 }),
      n(2.5, 0.5, 2, 10, 2, 'up', { velocity: 0.76 }),
      n(3, 1, 2, 7, 1, 'down', { technique: 'vibrato', velocity: 0.8 }),
    ],
  },
  // Theme A (M3-6)
  {
    index: 3,
    section: 'Theme A',
    chord: 'F#m',
    notes: [
      n(0, 1, 2, 7, 1, 'down', { technique: 'vibrato', velocity: 0.84 }),
      n(1, 1, 2, 10, 4, 'down', { technique: 'vibrato', velocity: 0.86 }),
      n(2, 1, 1, 9, 3, 'up', { velocity: 0.88 }),
      n(3, 1, 2, 10, 4, 'down', { velocity: 0.82 }),
    ],
  },
  {
    index: 4,
    chord: 'E',
    notes: [
      n(0, 1.5, 2, 9, 3, 'down', { technique: 'vibrato', velocity: 0.86 }),
      n(1.5, 0.5, 2, 7, 1, 'up', { technique: 'slideDown', slideTo: 5, velocity: 0.8 }),
      n(2, 1, 2, 5, 1, 'down', { technique: 'vibrato', velocity: 0.82 }),
      n(3, 1, 2, 9, 4, 'down', { velocity: 0.8 }),
    ],
  },
  {
    index: 5,
    chord: 'Bm',
    notes: [
      n(0, 0.5, 2, 7, 1, 'down', { velocity: 0.8 }),
      n(0.5, 1.5, 1, 7, 1, 'up', { technique: 'vibrato', velocity: 0.88 }),
      n(2, 1, 1, 10, 4, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(3, 1, 1, 7, 1, 'up', { velocity: 0.8 }),
    ],
  },
  {
    index: 6,
    chord: 'C#7',
    notes: [
      // C#7 chord tones: C#5 -> B4 -> G#4 -> E#(F4)
      n(0, 1, 1, 9, 3, 'down', { velocity: 0.86 }),
      n(1, 0.5, 2, 12, 4, 'up', { velocity: 0.8 }),
      n(1.5, 1, 2, 9, 3, 'down', { technique: 'vibrato', velocity: 0.84 }),
      n(2.5, 1.5, 2, 6, 1, 'down', { technique: 'vibrato', velocity: 0.86 }),
    ],
  },
  // Theme A Cruise (M7-10)
  {
    index: 7,
    section: 'Theme A (Cruise)',
    chord: 'F#m',
    notes: [
      n(0, 0.5, 1, 12, 1, 'down', { technique: 'slideUp', slideTo: 14, velocity: 0.86 }),
      n(0.5, 1.5, 1, 14, 3, 'down', { technique: 'vibrato', velocity: 0.92 }),
      n(2, 1, 1, 12, 1, 'up', { velocity: 0.84 }),
      n(3, 1, 1, 9, 1, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  {
    index: 8,
    chord: 'E',
    notes: [
      n(0, 1, 1, 12, 4, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(1, 0.5, 1, 9, 1, 'up', { velocity: 0.8 }),
      n(1.5, 1, 2, 12, 4, 'down', { technique: 'vibrato', velocity: 0.86 }),
      n(2.5, 1.5, 2, 9, 1, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  {
    index: 9,
    chord: 'Bm',
    notes: [
      n(0, 1, 1, 10, 4, 'down', { velocity: 0.86 }),
      n(1, 0.5, 1, 9, 3, 'up', { technique: 'pullOff', velocity: 0.8 }),
      n(1.5, 1, 1, 7, 1, 'down', { technique: 'vibrato', velocity: 0.86 }),
      n(2.5, 1.5, 2, 7, 1, 'down', { technique: 'vibrato', velocity: 0.82 }),
    ],
  },
  {
    index: 10,
    chord: 'C#7',
    notes: [
      n(0, 0.5, 2, 6, 1, 'down', { velocity: 0.8 }),
      n(0.5, 1, 2, 9, 4, 'up', { technique: 'hammerOn', velocity: 0.84 }),
      n(1.5, 1, 1, 9, 3, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(2.5, 1.5, 2, 6, 1, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  // Bridge (M11-14)
  {
    index: 11,
    section: 'Bridge',
    chord: 'D',
    notes: [
      n(0, 0.5, 2, 7, 1, 'down', { velocity: 0.82 }),
      n(0.5, 1.5, 1, 10, 4, 'up', { technique: 'vibrato', velocity: 0.9 }),
      n(2, 0.5, 1, 9, 3, 'down', { velocity: 0.82 }),
      n(2.5, 0.5, 1, 7, 1, 'up', { velocity: 0.8 }),
      n(3, 1, 2, 10, 4, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  {
    index: 12,
    chord: 'C#7',
    notes: [
      n(0, 1, 2, 9, 4, 'down', { velocity: 0.84 }),
      n(1, 0.5, 2, 6, 1, 'up', { velocity: 0.8 }),
      n(1.5, 1, 2, 9, 4, 'down', { velocity: 0.84 }),
      n(2.5, 1.5, 1, 9, 3, 'down', { technique: 'vibrato', velocity: 0.88 }),
    ],
  },
  {
    index: 13,
    chord: 'F#m',
    notes: [
      n(0, 1, 1, 14, 4, 'down', { technique: 'slideDown', slideTo: 12, velocity: 0.9 }),
      n(1, 0.5, 1, 12, 2, 'up', { velocity: 0.82 }),
      n(1.5, 1, 1, 9, 1, 'down', { velocity: 0.84 }),
      n(2.5, 1.5, 2, 10, 2, 'down', { technique: 'vibrato', velocity: 0.86 }),
    ],
  },
  {
    index: 14,
    chord: 'E',
    notes: [
      n(0, 0.5, 2, 9, 1, 'down', { velocity: 0.82 }),
      n(0.5, 1.5, 2, 12, 4, 'up', { technique: 'vibrato', velocity: 0.88 }),
      n(2, 1, 1, 12, 4, 'down', { technique: 'vibrato', velocity: 0.9 }),
      n(3, 1, 2, 9, 1, 'down', { velocity: 0.8 }),
    ],
  },
  // Theme A' / Solo (M15-18)
  {
    index: 15,
    section: "Theme A' / Solo",
    chord: 'F#m',
    notes: [
      ...ds(0, 1, 2, 7, 3, 1, 5, 1, {
        technique: 'slideUp',
        slideToLow: 10,
        slideToHigh: 9,
        velocity: 0.86,
      }),
      ...ds(1, 1.5, 2, 10, 3, 1, 9, 2, { technique: 'vibrato', velocity: 0.9 }),
      n(2.5, 1.5, 1, 14, 4, 'down', { technique: 'vibrato', velocity: 0.92 }),
    ],
  },
  {
    index: 16,
    chord: 'D',
    notes: [
      ...ds(0, 1.5, 2, 10, 2, 1, 10, 3, { technique: 'vibrato', velocity: 0.88 }),
      ...ds(1.5, 1, 2, 7, 3, 1, 5, 1, { velocity: 0.84 }),
      n(2.5, 1.5, 2, 7, 1, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  {
    index: 17,
    chord: 'Bm',
    notes: [
      ...ds(0, 1, 2, 7, 1, 1, 7, 2, { velocity: 0.86 }),
      ...ds(1, 1, 2, 10, 2, 1, 10, 3, { technique: 'vibrato', velocity: 0.88 }),
      n(2, 1, 1, 9, 2, 'up', { velocity: 0.82 }),
      n(3, 1, 1, 7, 1, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  {
    index: 18,
    chord: 'C#7',
    notes: [
      n(0, 1, 2, 9, 4, 'down', { velocity: 0.86 }),
      n(1, 0.5, 2, 6, 1, 'up', { velocity: 0.82 }),
      n(1.5, 1, 3, 6, 1, 'down', { velocity: 0.8 }),
      n(2.5, 0.5, 2, 6, 1, 'up', { technique: 'slideUp', slideTo: 7, velocity: 0.84 }),
      n(3, 1, 2, 7, 2, 'down', { technique: 'vibrato', velocity: 0.86 }),
    ],
  },
  // Outro (M19-20)
  {
    index: 19,
    section: 'Outro',
    chord: 'D',
    notes: [
      n(0, 1, 2, 7, 1, 'down', { velocity: 0.78 }),
      n(1, 1, 2, 10, 4, 'up', { velocity: 0.8 }),
      n(2, 2, 1, 9, 3, 'down', { technique: 'vibrato', velocity: 0.82 }),
    ],
  },
  {
    index: 20,
    chord: 'F#m',
    notes: [
      n(0, 3.8, 1, 14, 3, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
];

// ============================================================================
// TRACK 3: LOS CHICOS TRISTES (C Minor, 88 BPM, 4/4, Standard)
// ============================================================================

const CM_SHAPES: Record<string, ChordShapeSpec> = {
  Cm: {
    bass: [5, 3, 1],
    altBass: [4, 5, 3],
    triad: [
      [4, 5, 3],
      [3, 5, 4],
      [2, 4, 2],
    ],
    barre: 3,
    fullVoicing: [
      [5, 3, 1],
      [4, 5, 3],
      [3, 5, 4],
      [2, 4, 2],
      [1, 3, 1],
    ],
  },
  G7: {
    bass: [6, 3, 1],
    altBass: [5, 5, 3],
    triad: [
      [4, 3, 1],
      [3, 4, 2],
      [2, 3, 1],
    ],
    barre: 3,
    fullVoicing: [
      [6, 3, 1],
      [5, 5, 3],
      [4, 3, 1],
      [3, 4, 2],
      [2, 3, 1],
      [1, 3, 1],
    ],
  },
  Fm: {
    bass: [6, 1, 1],
    altBass: [5, 3, 3],
    triad: [
      [4, 3, 4],
      [3, 1, 1],
      [2, 1, 1],
    ],
    barre: 1,
    fullVoicing: [
      [6, 1, 1],
      [5, 3, 3],
      [4, 3, 4],
      [3, 1, 1],
      [2, 1, 1],
      [1, 1, 1],
    ],
  },
  Bb: {
    bass: [5, 1, 1],
    altBass: [4, 3, 2],
    triad: [
      [4, 3, 2],
      [3, 3, 3],
      [2, 3, 4],
    ],
    barre: 1,
    fullVoicing: [
      [5, 1, 1],
      [4, 3, 2],
      [3, 3, 3],
      [2, 3, 4],
      [1, 1, 1],
    ],
  },
  Eb: {
    bass: [5, 6, 1],
    altBass: [4, 8, 2],
    triad: [
      [4, 8, 2],
      [3, 8, 3],
      [2, 8, 4],
    ],
    barre: 6,
    fullVoicing: [
      [5, 6, 1],
      [4, 8, 2],
      [3, 8, 3],
      [2, 8, 4],
      [1, 6, 1],
    ],
  },
};

const chicosRhythm: Measure[] = [
  // Intro (M1-2)
  buildAlternatingBarreBar(1, 'Cm', CM_SHAPES.Cm, 'Intro', false),
  buildAlternatingBarreBar(2, 'G7', CM_SHAPES.G7, undefined, true),
  // Theme A (M3-6)
  buildAlternatingBarreBar(3, 'Cm', CM_SHAPES.Cm, 'Theme A', true),
  buildAlternatingBarreBar(4, 'G7', CM_SHAPES.G7, undefined, true),
  buildAlternatingBarreBar(5, 'Fm', CM_SHAPES.Fm, undefined, true),
  buildAlternatingBarreBar(6, 'G7', CM_SHAPES.G7, undefined, true),
  // Theme A Cycle (M7-10)
  buildAlternatingBarreBar(7, 'Cm', CM_SHAPES.Cm, 'Theme A (Cycle)', true),
  buildAlternatingBarreBar(8, 'Fm', CM_SHAPES.Fm, undefined, true),
  buildAlternatingBarreBar(9, 'Bb', CM_SHAPES.Bb, undefined, true),
  buildAlternatingBarreBar(10, 'Eb', CM_SHAPES.Eb, undefined, true),
  // Bridge (M11-14)
  buildBoleroArpBar(11, 'Fm', CM_SHAPES.Fm, 'Bridge', true),
  buildBoleroArpBar(12, 'Bb', CM_SHAPES.Bb, undefined, true),
  buildBoleroArpBar(13, 'Eb', CM_SHAPES.Eb, undefined, true),
  buildAlternatingBarreBar(14, 'G7', CM_SHAPES.G7, undefined, false),
  // Theme A' / Solo (M15-18)
  buildAlternatingBarreBar(15, 'Cm', CM_SHAPES.Cm, "Theme A' / Solo", true),
  buildAlternatingBarreBar(16, 'Fm', CM_SHAPES.Fm, undefined, true),
  buildAlternatingBarreBar(17, 'G7', CM_SHAPES.G7, undefined, true),
  buildAlternatingBarreBar(18, 'Cm', CM_SHAPES.Cm, undefined, true),
  // Outro (M19-20)
  buildBoleroArpBar(19, 'G7', CM_SHAPES.G7, 'Outro', false),
  buildFinalChordBar(20, 'Cm', CM_SHAPES.Cm),
];

const chicosLead: Measure[] = [
  // Intro (M1-2)
  {
    index: 1,
    section: 'Intro',
    chord: 'Cm',
    notes: [
      n(1, 1.5, 3, 8, 1, 'down', { technique: 'vibrato', velocity: 0.72 }),
      n(2.5, 1.5, 2, 8, 2, 'up', { technique: 'letRing', velocity: 0.74 }),
    ],
  },
  {
    index: 2,
    chord: 'G7',
    notes: [
      // B natural leading tone setting up C minor
      n(0, 1, 2, 8, 1, 'down', { velocity: 0.78 }),
      n(1, 1, 1, 7, 1, 'up', { technique: 'vibrato', velocity: 0.84 }),
      n(2, 1.5, 1, 10, 4, 'down', { technique: 'vibrato', velocity: 0.86 }),
      n(3.5, 0.5, 1, 7, 1, 'up', { technique: 'slideUp', slideTo: 8, velocity: 0.82 }),
    ],
  },
  // Theme A (M3-6)
  {
    index: 3,
    section: 'Theme A',
    chord: 'Cm',
    notes: [
      n(0, 1.5, 1, 8, 1, 'down', { technique: 'vibrato', velocity: 0.9 }),
      n(1.5, 1, 1, 11, 4, 'up', { technique: 'vibrato', velocity: 0.88 }),
      n(2.5, 0.5, 1, 10, 3, 'down', { velocity: 0.82 }),
      n(3, 1, 1, 8, 1, 'up', { velocity: 0.84 }),
    ],
  },
  {
    index: 4,
    chord: 'G7',
    notes: [
      // Expressive B natural -> D5 -> C5 -> B4 pull-off
      n(0, 1.5, 1, 7, 1, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(1.5, 1, 1, 10, 4, 'up', { velocity: 0.86 }),
      n(2.5, 0.5, 1, 8, 2, 'down', { technique: 'pullOff', velocity: 0.8 }),
      n(3, 1, 1, 7, 1, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  {
    index: 5,
    chord: 'Fm',
    notes: [
      n(0, 1, 1, 8, 3, 'down', { velocity: 0.86 }),
      n(1, 1.5, 2, 9, 4, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(2.5, 0.5, 2, 6, 1, 'up', { velocity: 0.8 }),
      n(3, 1, 2, 9, 4, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  {
    index: 6,
    chord: 'G7',
    notes: [
      n(0, 1, 2, 8, 2, 'down', { velocity: 0.84 }),
      n(1, 0.5, 3, 7, 1, 'up', { velocity: 0.78 }),
      n(1.5, 1, 2, 8, 2, 'down', { velocity: 0.82 }),
      n(2.5, 1, 1, 7, 1, 'up', { technique: 'vibrato', velocity: 0.88 }),
      n(3.5, 0.5, 1, 7, 1, 'down', { technique: 'slideUp', slideTo: 8, velocity: 0.86 }),
    ],
  },
  // Theme A Cycle of Fifths (M7-10)
  {
    index: 7,
    section: 'Theme A (Cycle)',
    chord: 'Cm',
    notes: [
      n(0, 1, 1, 8, 1, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(1, 0.5, 2, 8, 1, 'up', { velocity: 0.8 }),
      n(1.5, 1.5, 1, 11, 4, 'down', { technique: 'vibrato', velocity: 0.9 }),
      n(3, 1, 1, 10, 3, 'up', { velocity: 0.84 }),
    ],
  },
  {
    index: 8,
    chord: 'Fm',
    notes: [
      n(0, 0.5, 1, 8, 1, 'down', { technique: 'slideUp', slideTo: 13, velocity: 0.86 }),
      n(0.5, 1.5, 1, 13, 4, 'down', { technique: 'vibrato', velocity: 0.92 }),
      n(2, 1, 1, 11, 2, 'up', { velocity: 0.84 }),
      n(3, 1, 1, 8, 1, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  {
    index: 9,
    chord: 'Bb',
    notes: [
      n(0, 1.5, 1, 10, 4, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(1.5, 0.5, 1, 6, 1, 'up', { velocity: 0.8 }),
      n(2, 1, 1, 10, 3, 'down', { velocity: 0.86 }),
      n(3, 1, 1, 13, 4, 'up', { technique: 'vibrato', velocity: 0.9 }),
    ],
  },
  {
    index: 10,
    chord: 'Eb',
    notes: [
      n(0, 1.5, 1, 11, 3, 'down', { technique: 'vibrato', velocity: 0.9 }),
      n(1.5, 0.5, 1, 10, 2, 'up', { velocity: 0.82 }),
      n(2, 1, 2, 11, 4, 'down', { technique: 'vibrato', velocity: 0.84 }),
      n(3, 1, 2, 8, 1, 'down', { technique: 'letRing', velocity: 0.8 }),
    ],
  },
  // Bridge (M11-14)
  {
    index: 11,
    section: 'Bridge',
    chord: 'Fm',
    notes: [
      n(0, 0.5, 3, 10, 3, 'down', { velocity: 0.8 }),
      n(0.5, 0.5, 2, 9, 2, 'up', { velocity: 0.82 }),
      n(1, 2, 1, 8, 1, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(3, 1, 2, 9, 2, 'up', { velocity: 0.82 }),
    ],
  },
  {
    index: 12,
    chord: 'Bb',
    notes: [
      n(0, 0.5, 2, 6, 1, 'down', { velocity: 0.8 }),
      n(0.5, 0.5, 2, 11, 4, 'up', { velocity: 0.84 }),
      n(1, 2, 1, 10, 3, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(3, 1, 2, 11, 4, 'down', { velocity: 0.82 }),
    ],
  },
  {
    index: 13,
    chord: 'Eb',
    notes: [
      n(0, 0.5, 2, 8, 1, 'down', { velocity: 0.82 }),
      n(0.5, 1.5, 1, 11, 4, 'up', { technique: 'vibrato', velocity: 0.9 }),
      n(2, 1, 1, 10, 3, 'down', { velocity: 0.84 }),
      n(3, 1, 1, 8, 1, 'up', { velocity: 0.82 }),
    ],
  },
  {
    index: 14,
    chord: 'G7',
    notes: [
      // Dramatic C harmonic minor diminished arpeggio over G7 (D5 - F5 - D5 - B4)
      n(0, 1, 1, 10, 1, 'down', { velocity: 0.86 }),
      n(1, 1, 1, 13, 4, 'up', { technique: 'vibrato', velocity: 0.92 }),
      n(2, 0.5, 1, 10, 1, 'down', { technique: 'slideDown', slideTo: 7, velocity: 0.86 }),
      n(2.5, 1.5, 1, 7, 1, 'down', { technique: 'vibrato', velocity: 0.9 }),
    ],
  },
  // Theme A' / Solo (M15-18)
  {
    index: 15,
    section: "Theme A' / Solo",
    chord: 'Cm',
    notes: [
      // Latin guitar 6ths on strings 3 & 1
      ...ds(0, 1, 3, 8, 1, 1, 8, 2, { technique: 'vibrato', velocity: 0.88 }),
      ...ds(1, 1, 3, 10, 1, 1, 10, 2, { velocity: 0.86 }),
      ...ds(2, 2, 3, 12, 2, 1, 11, 1, { technique: 'vibrato', velocity: 0.92 }),
    ],
  },
  {
    index: 16,
    chord: 'Fm',
    notes: [
      ...ds(0, 1.5, 3, 13, 2, 1, 13, 3, { technique: 'vibrato', velocity: 0.92 }),
      ...ds(1.5, 1, 3, 10, 2, 1, 8, 1, { velocity: 0.86 }),
      ...ds(2.5, 1.5, 3, 5, 2, 1, 4, 1, { technique: 'vibrato', velocity: 0.86 }),
    ],
  },
  {
    index: 17,
    chord: 'G7',
    notes: [
      n(0, 1, 1, 15, 4, 'down', { technique: 'vibrato', velocity: 0.92 }),
      n(1, 0.5, 1, 13, 2, 'up', { velocity: 0.86 }),
      n(1.5, 1, 1, 10, 1, 'down', { technique: 'slideDown', slideTo: 7, velocity: 0.86 }),
      n(2.5, 1, 1, 7, 1, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(3.5, 0.5, 1, 7, 1, 'up', { technique: 'slideUp', slideTo: 8, velocity: 0.88 }),
    ],
  },
  {
    index: 18,
    chord: 'Cm',
    notes: [
      n(0, 1.5, 1, 8, 2, 'down', { technique: 'vibrato', velocity: 0.9 }),
      n(1.5, 0.5, 2, 8, 2, 'up', { velocity: 0.82 }),
      n(2, 1, 3, 8, 3, 'down', { velocity: 0.8 }),
      n(3, 1, 3, 5, 1, 'down', { technique: 'vibrato', velocity: 0.82 }),
    ],
  },
  // Outro (M19-20)
  {
    index: 19,
    section: 'Outro',
    chord: 'G7',
    notes: [
      n(0, 1, 2, 8, 2, 'down', { velocity: 0.78 }),
      n(1, 1.5, 1, 7, 1, 'up', { technique: 'vibrato', velocity: 0.84 }),
      n(2.5, 1.5, 1, 7, 1, 'down', { technique: 'slideUp', slideTo: 8, velocity: 0.82 }),
    ],
  },
  {
    index: 20,
    chord: 'Cm',
    notes: [
      n(0, 3.8, 1, 8, 2, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
];

// ============================================================================
// TRACK 4: THUNDERBIRD (D Minor, 114 BPM, 4/4, Standard)
// ============================================================================

const DM_SHAPES: Record<string, ChordShapeSpec> = {
  Dm: {
    bass: [4, 0, 0],
    altBass: [5, 0, 0],
    triad: [
      [3, 2, 2],
      [2, 3, 3],
      [1, 1, 1],
    ],
    fullVoicing: [
      [4, 0, 0],
      [3, 2, 2],
      [2, 3, 3],
      [1, 1, 1],
    ],
  },
  Am: {
    bass: [5, 0, 0],
    altBass: [4, 2, 2],
    triad: [
      [4, 2, 2],
      [3, 2, 3],
      [2, 1, 1],
    ],
    fullVoicing: [
      [5, 0, 0],
      [4, 2, 2],
      [3, 2, 3],
      [2, 1, 1],
      [1, 0, 0],
    ],
  },
  Bb: {
    bass: [5, 1, 1],
    altBass: [4, 3, 2],
    triad: [
      [4, 3, 2],
      [3, 3, 3],
      [2, 3, 4],
    ],
    barre: 1,
    fullVoicing: [
      [5, 1, 1],
      [4, 3, 2],
      [3, 3, 3],
      [2, 3, 4],
      [1, 1, 1],
    ],
  },
  A7: {
    bass: [5, 0, 0],
    altBass: [4, 2, 2],
    triad: [
      [3, 0, 0],
      [2, 2, 3],
      [1, 0, 0],
    ],
    fullVoicing: [
      [5, 0, 0],
      [4, 2, 2],
      [3, 0, 0],
      [2, 2, 3],
      [1, 0, 0],
    ],
  },
  Gm: {
    bass: [6, 3, 1],
    altBass: [5, 5, 3],
    triad: [
      [4, 5, 4],
      [3, 3, 1],
      [2, 3, 1],
    ],
    barre: 3,
    fullVoicing: [
      [6, 3, 1],
      [5, 5, 3],
      [4, 5, 4],
      [3, 3, 1],
      [2, 3, 1],
      [1, 3, 1],
    ],
  },
  C: {
    bass: [5, 3, 3],
    altBass: [4, 2, 2],
    triad: [
      [4, 2, 2],
      [3, 0, 0],
      [2, 1, 1],
    ],
    fullVoicing: [
      [5, 3, 3],
      [4, 2, 2],
      [3, 0, 0],
      [2, 1, 1],
      [1, 0, 0],
    ],
  },
};

const thunderbirdRhythm: Measure[] = [
  // Intro (M1-2)
  buildMotorikPulseBar(1, 'Dm', DM_SHAPES.Dm, 'Intro', false),
  buildMotorikPulseBar(2, 'Dm', DM_SHAPES.Dm, undefined, true),
  // Theme A (M3-6)
  buildMotorikPulseBar(3, 'Dm', DM_SHAPES.Dm, 'Theme A', true),
  buildMotorikPulseBar(4, 'Am', DM_SHAPES.Am, undefined, false),
  buildMotorikPulseBar(5, 'Bb', DM_SHAPES.Bb, undefined, true),
  buildMotorikPulseBar(6, 'A7', DM_SHAPES.A7, undefined, true),
  // Theme A Drive (M7-10)
  buildMotorikPulseBar(7, 'Dm', DM_SHAPES.Dm, 'Theme A (Drive)', true),
  buildMotorikPulseBar(8, 'Am', DM_SHAPES.Am, undefined, true),
  buildMotorikPulseBar(9, 'Bb', DM_SHAPES.Bb, undefined, true),
  buildMotorikPulseBar(10, 'A7', DM_SHAPES.A7, undefined, true),
  // Bridge (M11-14)
  buildMotorikPulseBar(11, 'Gm', DM_SHAPES.Gm, 'Bridge', true),
  buildMotorikPulseBar(12, 'C', DM_SHAPES.C, undefined, true),
  buildMotorikPulseBar(13, 'Dm', DM_SHAPES.Dm, undefined, false),
  buildMotorikPulseBar(14, 'A7', DM_SHAPES.A7, undefined, true),
  // Theme A' / Solo (M15-18)
  buildMotorikPulseBar(15, 'Dm', DM_SHAPES.Dm, "Theme A' / Solo", true),
  buildMotorikPulseBar(16, 'Gm', DM_SHAPES.Gm, undefined, true),
  buildMotorikPulseBar(17, 'Bb', DM_SHAPES.Bb, undefined, true),
  buildMotorikPulseBar(18, 'A7', DM_SHAPES.A7, undefined, true),
  // Outro (M19-20)
  buildBoleroArpBar(19, 'Gm', DM_SHAPES.Gm, 'Outro', false),
  buildFinalChordBar(20, 'Dm', DM_SHAPES.Dm),
];

const thunderbirdLead: Measure[] = [
  // Intro (M1-2)
  {
    index: 1,
    section: 'Intro',
    chord: 'Dm',
    notes: [
      n(2, 2, 3, 7, 2, 'down', { technique: 'letRing', velocity: 0.7 }),
    ],
  },
  {
    index: 2,
    chord: 'Dm',
    notes: [
      n(0, 0.5, 2, 6, 1, 'down', { technique: 'slideUp', slideTo: 10, velocity: 0.82 }),
      n(0.5, 2, 2, 10, 3, 'down', { technique: 'vibrato', velocity: 0.86 }),
      n(2.5, 1.5, 1, 10, 4, 'up', { technique: 'letRing', velocity: 0.82 }),
    ],
  },
  // Theme A (M3-6)
  {
    index: 3,
    section: 'Theme A',
    chord: 'Dm',
    notes: [
      n(0, 0.5, 2, 10, 1, 'down', { velocity: 0.84 }),
      n(0.5, 1.5, 1, 10, 1, 'up', { technique: 'vibrato', velocity: 0.88 }),
      n(2, 1, 1, 13, 4, 'down', { technique: 'vibrato', velocity: 0.9 }),
      n(3, 1, 1, 10, 1, 'up', { velocity: 0.82 }),
    ],
  },
  {
    index: 4,
    chord: 'Am',
    notes: [
      n(0, 1.5, 1, 12, 4, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(1.5, 0.5, 1, 10, 2, 'up', { velocity: 0.82 }),
      n(2, 1, 1, 8, 1, 'down', { velocity: 0.84 }),
      n(3, 1, 2, 10, 3, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  {
    index: 5,
    chord: 'Bb',
    notes: [
      n(0, 0.5, 2, 11, 2, 'down', { velocity: 0.84 }),
      n(0.5, 1.5, 1, 10, 1, 'up', { technique: 'vibrato', velocity: 0.88 }),
      n(2, 1, 1, 13, 4, 'down', { technique: 'vibrato', velocity: 0.9 }),
      n(3, 1, 1, 10, 1, 'up', { velocity: 0.82 }),
    ],
  },
  {
    index: 6,
    chord: 'A7',
    notes: [
      // C#5 harmonic minor edge over A7
      n(0, 1.5, 1, 9, 1, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(1.5, 1, 1, 12, 4, 'up', { velocity: 0.86 }),
      n(2.5, 0.5, 1, 9, 1, 'down', { velocity: 0.82 }),
      n(3, 1, 2, 10, 2, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  // Theme A Drive (M7-10)
  {
    index: 7,
    section: 'Theme A (Drive)',
    chord: 'Dm',
    notes: [
      ...ds(0, 1, 2, 6, 2, 1, 5, 1, { technique: 'slideUp', slideTo: 10, velocity: 0.86 }),
      ...ds(1, 1.5, 2, 10, 2, 1, 10, 3, { technique: 'vibrato', velocity: 0.9 }),
      ...ds(2.5, 1.5, 2, 6, 2, 1, 5, 1, { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  {
    index: 8,
    chord: 'Am',
    notes: [
      ...ds(0, 1, 2, 5, 1, 1, 5, 2, { velocity: 0.86 }),
      ...ds(1, 1.5, 2, 8, 2, 1, 8, 3, { technique: 'vibrato', velocity: 0.88 }),
      ...ds(2.5, 1.5, 2, 5, 1, 1, 5, 2, { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  {
    index: 9,
    chord: 'Bb',
    notes: [
      ...ds(0, 1, 2, 6, 1, 1, 6, 2, { velocity: 0.86 }),
      ...ds(1, 1.5, 2, 11, 3, 1, 10, 2, { technique: 'vibrato', velocity: 0.9 }),
      n(2.5, 1.5, 1, 13, 4, 'down', { technique: 'vibrato', velocity: 0.9 }),
    ],
  },
  {
    index: 10,
    chord: 'A7',
    notes: [
      ...ds(0, 1.5, 2, 10, 3, 1, 9, 2, { technique: 'vibrato', velocity: 0.9 }),
      n(1.5, 1, 1, 12, 4, 'up', { velocity: 0.86 }),
      n(2.5, 1.5, 2, 10, 2, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  // Bridge (M11-14)
  {
    index: 11,
    section: 'Bridge',
    chord: 'Gm',
    notes: [
      n(0, 0.5, 2, 8, 1, 'down', { velocity: 0.84 }),
      n(0.5, 0.5, 2, 11, 4, 'up', { velocity: 0.84 }),
      n(1, 1.5, 1, 10, 2, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(2.5, 1.5, 1, 15, 4, 'down', { technique: 'vibrato', velocity: 0.92 }),
    ],
  },
  {
    index: 12,
    chord: 'C',
    notes: [
      n(0, 1.5, 1, 12, 4, 'down', { technique: 'vibrato', velocity: 0.88 }),
      n(1.5, 0.5, 1, 10, 2, 'up', { velocity: 0.82 }),
      n(2, 1, 1, 8, 1, 'down', { velocity: 0.84 }),
      n(3, 1, 2, 8, 1, 'down', { technique: 'vibrato', velocity: 0.82 }),
    ],
  },
  {
    index: 13,
    chord: 'Dm',
    notes: [
      n(0, 0.5, 2, 10, 3, 'down', { velocity: 0.84 }),
      n(0.5, 1.5, 1, 10, 4, 'up', { technique: 'vibrato', velocity: 0.88 }),
      n(2, 1, 2, 6, 1, 'down', { velocity: 0.82 }),
      n(3, 1, 3, 7, 2, 'down', { technique: 'vibrato', velocity: 0.82 }),
    ],
  },
  {
    index: 14,
    chord: 'A7',
    notes: [
      n(0, 0.5, 3, 6, 2, 'down', { velocity: 0.82 }),
      n(0.5, 0.5, 2, 5, 1, 'up', { velocity: 0.82 }),
      n(1, 1, 2, 10, 3, 'down', { velocity: 0.86 }),
      n(2, 2, 1, 9, 2, 'down', { technique: 'vibrato', velocity: 0.9 }),
    ],
  },
  // Theme A' / Solo (M15-18)
  {
    index: 15,
    section: "Theme A' / Solo",
    chord: 'Dm',
    notes: [
      n(0, 0.5, 1, 10, 1, 'down', { velocity: 0.88 }),
      n(0.5, 0.5, 1, 12, 3, 'up', { technique: 'hammerOn', velocity: 0.86 }),
      n(1, 1.5, 1, 13, 4, 'down', { technique: 'vibrato', velocity: 0.92 }),
      n(2.5, 1.5, 1, 10, 1, 'down', { technique: 'vibrato', velocity: 0.86 }),
    ],
  },
  {
    index: 16,
    chord: 'Gm',
    notes: [
      n(0, 1, 1, 15, 4, 'down', { technique: 'vibrato', velocity: 0.92 }),
      n(1, 0.5, 1, 13, 2, 'up', { technique: 'pullOff', velocity: 0.84 }),
      n(1.5, 1, 1, 10, 1, 'down', { velocity: 0.84 }),
      n(2.5, 1.5, 2, 11, 2, 'down', { technique: 'vibrato', velocity: 0.86 }),
    ],
  },
  {
    index: 17,
    chord: 'Bb',
    notes: [
      n(0, 0.5, 2, 11, 2, 'down', { velocity: 0.84 }),
      n(0.5, 1, 1, 10, 1, 'up', { velocity: 0.86 }),
      n(1.5, 1.5, 1, 13, 4, 'down', { technique: 'vibrato', velocity: 0.92 }),
      n(3, 1, 1, 10, 1, 'up', { velocity: 0.84 }),
    ],
  },
  {
    index: 18,
    chord: 'A7',
    notes: [
      n(0, 1, 1, 9, 1, 'down', { velocity: 0.88 }),
      n(1, 0.5, 1, 12, 4, 'up', { velocity: 0.88 }),
      n(1.5, 1, 1, 9, 1, 'down', { technique: 'slideDown', slideTo: 5, velocity: 0.86 }),
      n(2.5, 0.5, 1, 5, 1, 'down', { velocity: 0.82 }),
      n(3, 1, 2, 5, 1, 'down', { technique: 'vibrato', velocity: 0.82 }),
    ],
  },
  // Outro (M19-20)
  {
    index: 19,
    section: 'Outro',
    chord: 'Gm',
    notes: [
      n(0, 1, 2, 8, 1, 'down', { velocity: 0.78 }),
      n(1, 1, 2, 11, 4, 'up', { velocity: 0.8 }),
      n(2, 2, 1, 10, 3, 'down', { technique: 'vibrato', velocity: 0.82 }),
    ],
  },
  {
    index: 20,
    chord: 'Dm',
    notes: [
      n(0, 3.5, 4, 12, 3, 'p', { technique: 'harmonic', velocity: 0.74 }),
      n(0.5, 3.3, 1, 10, 1, 'down', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
];

// ============================================================================
// TRACK 5: CIELO GRANDE (G Minor, 81 BPM, 4/4, Standard)
// ============================================================================

const GM_SHAPES: Record<string, ChordShapeSpec> = {
  Gm: {
    bass: [6, 3, 1],
    altBass: [5, 5, 3],
    triad: [
      [3, 3, 1],
      [2, 3, 1],
      [1, 3, 1],
    ],
    barre: 3,
    fullVoicing: [
      [6, 3, 1],
      [5, 5, 3],
      [4, 5, 4],
      [3, 3, 1],
      [2, 3, 1],
      [1, 3, 1],
    ],
  },
  Cm: {
    bass: [5, 3, 1],
    altBass: [4, 5, 3],
    triad: [
      [3, 5, 4],
      [2, 4, 2],
      [1, 3, 1],
    ],
    barre: 3,
    fullVoicing: [
      [5, 3, 1],
      [4, 5, 3],
      [3, 5, 4],
      [2, 4, 2],
      [1, 3, 1],
    ],
  },
  D7: {
    bass: [4, 0, 0],
    altBass: [5, 0, 0],
    triad: [
      [3, 2, 2],
      [2, 1, 1],
      [1, 2, 3],
    ],
    fullVoicing: [
      [4, 0, 0],
      [3, 2, 2],
      [2, 1, 1],
      [1, 2, 3],
    ],
  },
  Eb: {
    bass: [5, 6, 1],
    altBass: [4, 8, 2],
    triad: [
      [3, 8, 3],
      [2, 8, 4],
      [1, 6, 1],
    ],
    barre: 6,
    fullVoicing: [
      [5, 6, 1],
      [4, 8, 2],
      [3, 8, 3],
      [2, 8, 4],
      [1, 6, 1],
    ],
  },
  F: {
    bass: [6, 1, 1],
    altBass: [5, 3, 3],
    triad: [
      [3, 2, 2],
      [2, 1, 1],
      [1, 1, 1],
    ],
    barre: 1,
    fullVoicing: [
      [6, 1, 1],
      [5, 3, 3],
      [4, 3, 4],
      [3, 2, 2],
      [2, 1, 1],
      [1, 1, 1],
    ],
  },
};

const cieloRhythm: Measure[] = [
  // Intro (M1-2)
  buildBoleroArpBar(1, 'Gm', GM_SHAPES.Gm, 'Intro', false),
  buildBoleroArpBar(2, 'Gm', GM_SHAPES.Gm, undefined, true),
  // Theme A (M3-6)
  buildBoleroArpBar(3, 'Gm', GM_SHAPES.Gm, 'Theme A', true),
  buildBoleroArpBar(4, 'Cm', GM_SHAPES.Cm, undefined, true),
  buildBoleroArpBar(5, 'D7', GM_SHAPES.D7, undefined, true),
  buildBoleroArpBar(6, 'Gm', GM_SHAPES.Gm, undefined, false),
  // Theme A Open Sky (M7-10)
  buildBoleroArpBar(7, 'Gm', GM_SHAPES.Gm, 'Theme A (Open Sky)', true),
  buildBoleroArpBar(8, 'Cm', GM_SHAPES.Cm, undefined, true),
  buildBoleroArpBar(9, 'D7', GM_SHAPES.D7, undefined, true),
  buildBoleroArpBar(10, 'Gm', GM_SHAPES.Gm, undefined, true),
  // Bridge (M11-14)
  buildBoleroArpBar(11, 'Eb', GM_SHAPES.Eb, 'Bridge', true),
  buildBoleroArpBar(12, 'F', GM_SHAPES.F, undefined, true),
  buildBoleroArpBar(13, 'Gm', GM_SHAPES.Gm, undefined, true),
  buildBoleroArpBar(14, 'D7', GM_SHAPES.D7, undefined, false),
  // Theme A' / Solo (M15-18)
  buildBoleroArpBar(15, 'Eb', GM_SHAPES.Eb, "Theme A' / Solo", true),
  buildBoleroArpBar(16, 'F', GM_SHAPES.F, undefined, true),
  buildBoleroArpBar(17, 'Cm', GM_SHAPES.Cm, undefined, true),
  buildBoleroArpBar(18, 'D7', GM_SHAPES.D7, undefined, true),
  // Outro (M19-20)
  buildBoleroArpBar(19, 'Eb', GM_SHAPES.Eb, 'Outro', false),
  buildFinalChordBar(20, 'Gm', GM_SHAPES.Gm),
];

const cieloLead: Measure[] = [
  // Intro (M1-2)
  {
    index: 1,
    section: 'Intro',
    chord: 'Gm',
    notes: [
      n(1.5, 2.5, 2, 8, 2, 'm', { technique: 'letRing', velocity: 0.68 }),
    ],
  },
  {
    index: 2,
    chord: 'Gm',
    notes: [
      n(0, 1, 2, 8, 3, 'm', { velocity: 0.74 }),
      n(1, 1, 1, 6, 1, 'a', { velocity: 0.78 }),
      n(2, 2, 1, 10, 4, 'a', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  // Theme A: Aching melodic 3rds (M3-6)
  {
    index: 3,
    section: 'Theme A',
    chord: 'Gm',
    notes: [
      ...ds(0, 1.5, 2, 8, 3, 1, 6, 1, { technique: 'vibrato', velocity: 0.84 }),
      ...ds(1.5, 1, 2, 10, 3, 1, 8, 1, { velocity: 0.84 }),
      ...ds(2.5, 1.5, 2, 11, 3, 1, 10, 2, { technique: 'vibrato', velocity: 0.88 }),
    ],
  },
  {
    index: 4,
    chord: 'Cm',
    notes: [
      ...ds(0, 1.5, 2, 13, 3, 1, 11, 1, { technique: 'vibrato', velocity: 0.88 }),
      ...ds(1.5, 1, 2, 11, 3, 1, 10, 2, { velocity: 0.84 }),
      n(2.5, 1.5, 1, 8, 1, 'a', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  {
    index: 5,
    chord: 'D7',
    notes: [
      // G Harmonic minor F#4 + A4 minor 3rd
      ...ds(0, 1, 2, 10, 2, 1, 10, 3, { velocity: 0.86 }),
      ...ds(1, 1.5, 2, 7, 3, 1, 5, 1, { technique: 'vibrato', velocity: 0.86 }),
      n(2.5, 0.5, 1, 8, 4, 'a', { velocity: 0.82 }),
      n(3, 1, 2, 7, 2, 'm', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  {
    index: 6,
    chord: 'Gm',
    notes: [
      ...ds(0, 2, 2, 8, 3, 1, 6, 1, { technique: 'vibrato', velocity: 0.86 }),
      n(2, 1, 2, 8, 3, 'm', { velocity: 0.78 }),
      n(3, 1, 3, 7, 2, 'i', { technique: 'letRing', velocity: 0.74 }),
    ],
  },
  // Theme A Open Sky: Lush 6ths on G and high e strings (M7-10)
  {
    index: 7,
    section: 'Theme A (Open Sky)',
    chord: 'Gm',
    notes: [
      ...ds(0, 1, 3, 3, 1, 1, 3, 2, { pickLow: 'i', pickHigh: 'a', velocity: 0.82 }),
      ...ds(1, 1.5, 3, 7, 2, 1, 6, 1, { pickLow: 'i', pickHigh: 'a', technique: 'vibrato', velocity: 0.86 }),
      ...ds(2.5, 1.5, 3, 12, 3, 1, 10, 1, { pickLow: 'i', pickHigh: 'a', technique: 'vibrato', velocity: 0.88 }),
    ],
  },
  {
    index: 8,
    chord: 'Cm',
    notes: [
      ...ds(0, 1.5, 3, 8, 1, 1, 8, 2, { pickLow: 'i', pickHigh: 'a', technique: 'vibrato', velocity: 0.88 }),
      ...ds(1.5, 1, 3, 12, 2, 1, 11, 1, { pickLow: 'i', pickHigh: 'a', velocity: 0.88 }),
      ...ds(2.5, 1.5, 3, 8, 1, 1, 8, 2, { pickLow: 'i', pickHigh: 'a', technique: 'vibrato', velocity: 0.86 }),
    ],
  },
  {
    index: 9,
    chord: 'D7',
    notes: [
      ...ds(0, 1.5, 3, 11, 2, 1, 10, 1, { pickLow: 'i', pickHigh: 'a', technique: 'vibrato', velocity: 0.88 }),
      ...ds(1.5, 1, 3, 14, 2, 1, 14, 3, { pickLow: 'i', pickHigh: 'a', velocity: 0.9 }),
      ...ds(2.5, 1.5, 3, 11, 2, 1, 10, 1, { pickLow: 'i', pickHigh: 'a', technique: 'vibrato', velocity: 0.86 }),
    ],
  },
  {
    index: 10,
    chord: 'Gm',
    notes: [
      ...ds(0, 1, 3, 12, 3, 1, 10, 1, { pickLow: 'i', pickHigh: 'a', velocity: 0.86 }),
      ...ds(1, 1.5, 3, 7, 2, 1, 6, 1, { pickLow: 'i', pickHigh: 'a', technique: 'vibrato', velocity: 0.86 }),
      n(2.5, 1.5, 2, 8, 3, 'm', { technique: 'vibrato', velocity: 0.82 }),
    ],
  },
  // Bridge (M11-14)
  {
    index: 11,
    section: 'Bridge',
    chord: 'Eb',
    notes: [
      n(0, 1.5, 1, 11, 3, 'a', { technique: 'vibrato', velocity: 0.88 }),
      n(1.5, 0.5, 1, 10, 2, 'm', { velocity: 0.82 }),
      n(2, 1, 2, 11, 4, 'm', { technique: 'vibrato', velocity: 0.84 }),
      n(3, 1, 2, 8, 1, 'i', { velocity: 0.8 }),
    ],
  },
  {
    index: 12,
    chord: 'F',
    notes: [
      n(0, 1.5, 1, 13, 4, 'a', { technique: 'vibrato', velocity: 0.9 }),
      n(1.5, 0.5, 1, 10, 1, 'm', { velocity: 0.82 }),
      n(2, 1, 1, 8, 1, 'a', { velocity: 0.84 }),
      n(3, 1, 2, 10, 3, 'm', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  {
    index: 13,
    chord: 'Gm',
    notes: [
      n(0, 0.5, 2, 11, 2, 'm', { velocity: 0.84 }),
      n(0.5, 1, 1, 10, 1, 'a', { velocity: 0.86 }),
      n(1.5, 1.5, 1, 15, 4, 'a', { technique: 'vibrato', velocity: 0.92 }),
      n(3, 1, 1, 13, 2, 'm', { velocity: 0.84 }),
    ],
  },
  {
    index: 14,
    chord: 'D7',
    notes: [
      n(0, 1.5, 1, 14, 4, 'a', { technique: 'vibrato', velocity: 0.9 }),
      n(1.5, 1, 1, 10, 1, 'm', { velocity: 0.84 }),
      n(2.5, 0.5, 1, 8, 2, 'a', { velocity: 0.8 }),
      n(3, 1, 2, 7, 1, 'm', { technique: 'vibrato', velocity: 0.84 }),
    ],
  },
  // Theme A' / Solo (M15-18)
  {
    index: 15,
    section: "Theme A' / Solo",
    chord: 'Eb',
    notes: [
      ...ds(0, 1.5, 2, 11, 2, 1, 11, 3, { technique: 'vibrato', velocity: 0.88 }),
      ...ds(1.5, 1, 2, 8, 3, 1, 6, 1, { velocity: 0.84 }),
      n(2.5, 1.5, 1, 11, 4, 'a', { technique: 'vibrato', velocity: 0.88 }),
    ],
  },
  {
    index: 16,
    chord: 'F',
    notes: [
      ...ds(0, 1, 2, 10, 3, 1, 8, 1, { velocity: 0.86 }),
      ...ds(1, 1.5, 2, 13, 2, 1, 13, 3, { technique: 'vibrato', velocity: 0.9 }),
      n(2.5, 1.5, 1, 13, 3, 'a', { technique: 'vibrato', velocity: 0.88 }),
    ],
  },
  {
    index: 17,
    chord: 'Cm',
    notes: [
      ...ds(0, 1.5, 2, 13, 3, 1, 11, 1, { technique: 'vibrato', velocity: 0.9 }),
      ...ds(1.5, 1, 2, 8, 1, 1, 8, 2, { velocity: 0.84 }),
      n(2.5, 0.5, 1, 11, 4, 'a', { velocity: 0.86 }),
      n(3, 1, 1, 10, 3, 'm', { velocity: 0.84 }),
    ],
  },
  {
    index: 18,
    chord: 'D7',
    notes: [
      n(0, 1, 1, 14, 4, 'a', { technique: 'vibrato', velocity: 0.9 }),
      n(1, 0.5, 1, 10, 1, 'm', { velocity: 0.84 }),
      n(1.5, 1, 2, 10, 3, 'm', { velocity: 0.82 }),
      n(2.5, 1.5, 2, 7, 1, 'i', { technique: 'slideUp', slideTo: 8, velocity: 0.84 }),
    ],
  },
  // Outro (M19-20)
  {
    index: 19,
    section: 'Outro',
    chord: 'Eb',
    notes: [
      n(0, 1, 2, 8, 1, 'i', { velocity: 0.76 }),
      n(1, 1, 2, 11, 4, 'm', { velocity: 0.78 }),
      n(2, 2, 1, 11, 4, 'a', { technique: 'vibrato', velocity: 0.82 }),
    ],
  },
  {
    index: 20,
    chord: 'Gm',
    notes: [
      n(0, 3.6, 3, 12, 2, 'i', { technique: 'harmonic', velocity: 0.74 }),
      n(0.5, 3.3, 1, 15, 4, 'a', { technique: 'vibrato', velocity: 0.8 }),
    ],
  },
];

// ============================================================================
// EXPORTED SONGS: ALBUM 1 (EL BUENO Y EL MALO) — PART 1 (TRACKS 1-5)
// ============================================================================

export const EL_BUENO_PART_1: SongData[] = [
  {
    id: 'el-bueno-y-el-malo',
    albumId: 'el-bueno-y-el-malo',
    trackNumber: 1,
    title: 'El Bueno Y El Malo',
    durationLabel: '3:25',
    key: 'E Minor',
    bpm: 64,
    timeSignature: [4, 4],
    tuning: 'standard',
    difficulty: 'Intermediate',
    mood: 'Brooding Spaghetti-Western Noir',
    story:
      'The title track opens the album like a slow standoff under a copper desert sky. Estevan anchors the pulse with low-E bass strikes and crisp percussive muted chops while Alejandro answers in haunting E Dorian and Harmonic Minor slides.',
    electroAcousticTip:
      'Play a clean Fender Telecaster or vintage Silvertone on the neck or middle pickup into a tube amp with generous Spring Reverb (0.55+) and subtle slapback delay. On rhythm, strike the open low E, let D:2/G:0/B:0 bloom, and lightly chop strings 4–2 on beats 2 and 4 for Estevan’s signature dry desert percussion.',
    chords: [
      { name: 'Em', frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0] },
      { name: 'G', frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3] },
      { name: 'A', frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0] },
      {
        name: 'Bm',
        frets: [-1, 2, 4, 4, 3, 2],
        fingers: [0, 1, 3, 4, 2, 1],
        barre: { fret: 2, fromString: 5, toString: 1 },
        baseFret: 2,
      },
      { name: 'C', frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0] },
      { name: 'B7', frets: [-1, 2, 1, 2, 0, 2], fingers: [0, 2, 1, 3, 0, 4] },
    ],
    tracks: {
      lead: {
        role: 'lead',
        guitarist: 'Alejandro Gutiérrez',
        label: 'Lead Guitar (Alejandro)',
        pickingStyle: 'pick',
        measures: elBuenoLead,
      },
      rhythm: {
        role: 'rhythm',
        guitarist: 'Estevan Gutiérrez',
        label: 'Rhythm Guitar (Estevan)',
        pickingStyle: 'fingerstyle',
        measures: elBuenoRhythm,
      },
    },
  },
  {
    id: 'hermosa-drive',
    albumId: 'el-bueno-y-el-malo',
    trackNumber: 2,
    title: 'Hermosa Drive',
    durationLabel: '3:54',
    key: 'F# Minor',
    bpm: 93,
    timeSignature: [4, 4],
    tuning: 'standard',
    difficulty: 'Intermediate',
    mood: 'Sun-Baked Highway Cruise',
    story:
      'Named after a dusty desert corridor, Hermosa Drive glides on a hypnotic alternating bass-chord barre groove in F# Minor while twin-guitar motifs shimmer like heat haze across the asphalt.',
    electroAcousticTip:
      'Dial in a glassy clean middle pickup on a Fender Telecaster or Silvertone with gentle tube-amp optical tremolo and spring reverb for authentic vintage highway shimmer. Keep your index finger relaxed on the 2nd-fret barre for F#m and Bm by rolling slightly onto its bony thumb-side edge.',
    chords: [
      {
        name: 'F#m',
        frets: [2, 4, 4, 2, 2, 2],
        fingers: [1, 3, 4, 1, 1, 1],
        barre: { fret: 2, fromString: 6, toString: 1 },
        baseFret: 2,
      },
      { name: 'E', frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0] },
      {
        name: 'Bm',
        frets: [-1, 2, 4, 4, 3, 2],
        fingers: [0, 1, 3, 4, 2, 1],
        barre: { fret: 2, fromString: 5, toString: 1 },
        baseFret: 2,
      },
      {
        name: 'C#7',
        frets: [-1, 4, 6, 4, 6, 4],
        fingers: [0, 1, 3, 1, 4, 1],
        barre: { fret: 4, fromString: 5, toString: 1 },
        baseFret: 4,
      },
      { name: 'D', frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2] },
    ],
    tracks: {
      lead: {
        role: 'lead',
        guitarist: 'Alejandro Gutiérrez',
        label: 'Lead Guitar (Alejandro)',
        pickingStyle: 'pick',
        measures: hermosaLead,
      },
      rhythm: {
        role: 'rhythm',
        guitarist: 'Estevan Gutiérrez',
        label: 'Rhythm Guitar (Estevan)',
        pickingStyle: 'fingerstyle',
        measures: hermosaRhythm,
      },
    },
  },
  {
    id: 'los-chicos-tristes',
    albumId: 'el-bueno-y-el-malo',
    trackNumber: 3,
    title: 'Los Chicos Tristes',
    durationLabel: '3:49',
    key: 'C Minor',
    bpm: 88,
    timeSignature: [4, 4],
    tuning: 'standard',
    difficulty: 'Advanced',
    mood: 'Melancholic Latin-Western Bolero',
    story:
      'A deeply bittersweet ode built on classic Latin minor barre progressions (Cm – G7 – Fm – Bb – Eb). Alejandro’s weeping C harmonic minor phrases lean into the B-natural leading tone before resolving home with tender vibrato.',
    electroAcousticTip:
      'Select a clean neck pickup with the guitar tone rolled back to around 7 and lush tube-amp spring reverb so the minor barre chords bloom warmly without harshness. On the lead track, lean gently into the B-natural (fret 7, high e) with slow vibrato before sliding into C (fret 8).',
    chords: [
      {
        name: 'Cm',
        frets: [-1, 3, 5, 5, 4, 3],
        fingers: [0, 1, 3, 4, 2, 1],
        barre: { fret: 3, fromString: 5, toString: 1 },
        baseFret: 3,
      },
      {
        name: 'G7',
        frets: [3, 5, 3, 4, 3, 3],
        fingers: [1, 3, 1, 2, 1, 1],
        barre: { fret: 3, fromString: 6, toString: 1 },
        baseFret: 3,
      },
      {
        name: 'Fm',
        frets: [1, 3, 3, 1, 1, 1],
        fingers: [1, 3, 4, 1, 1, 1],
        barre: { fret: 1, fromString: 6, toString: 1 },
        baseFret: 1,
      },
      {
        name: 'Bb',
        frets: [-1, 1, 3, 3, 3, 1],
        fingers: [0, 1, 2, 3, 4, 1],
        barre: { fret: 1, fromString: 5, toString: 1 },
        baseFret: 1,
      },
      {
        name: 'Eb',
        frets: [-1, 6, 8, 8, 8, 6],
        fingers: [0, 1, 2, 3, 4, 1],
        barre: { fret: 6, fromString: 5, toString: 1 },
        baseFret: 6,
      },
    ],
    tracks: {
      lead: {
        role: 'lead',
        guitarist: 'Alejandro Gutiérrez',
        label: 'Lead Guitar (Alejandro)',
        pickingStyle: 'pick',
        measures: chicosLead,
      },
      rhythm: {
        role: 'rhythm',
        guitarist: 'Estevan Gutiérrez',
        label: 'Rhythm Guitar (Estevan)',
        pickingStyle: 'fingerstyle',
        measures: chicosRhythm,
      },
    },
  },
  {
    id: 'thunderbird',
    albumId: 'el-bueno-y-el-malo',
    trackNumber: 4,
    title: 'Thunderbird',
    durationLabel: '3:28',
    key: 'D Minor',
    bpm: 114,
    timeSignature: [4, 4],
    tuning: 'standard',
    difficulty: 'Intermediate',
    mood: 'Hypnotic Desert Motorik',
    story:
      'Propulsive and electric with open-road momentum, Thunderbird rides a tight palm-muted eighth-note pulse across Dm, Am, Bb, and A7 while echoing lead double-stops soar like hawks over red canyon walls.',
    electroAcousticTip:
      'Use a crisp clean Telecaster middle pickup into a vintage tube amp with tight slapback delay and medium spring reverb. Rest the edge of your picking palm lightly right at the bridge saddle so the eighth-note D and A bass strikes stay punchy, then lift cleanly on the "& of 2" and "& of 4" treble stabs.',
    chords: [
      { name: 'Dm', frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1] },
      { name: 'Am', frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0] },
      {
        name: 'Bb',
        frets: [-1, 1, 3, 3, 3, 1],
        fingers: [0, 1, 2, 3, 4, 1],
        barre: { fret: 1, fromString: 5, toString: 1 },
        baseFret: 1,
      },
      { name: 'A7', frets: [-1, 0, 2, 0, 2, 0], fingers: [0, 0, 2, 0, 3, 0] },
      {
        name: 'Gm',
        frets: [3, 5, 5, 3, 3, 3],
        fingers: [1, 3, 4, 1, 1, 1],
        barre: { fret: 3, fromString: 6, toString: 1 },
        baseFret: 3,
      },
      { name: 'C', frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0] },
    ],
    tracks: {
      lead: {
        role: 'lead',
        guitarist: 'Alejandro Gutiérrez',
        label: 'Lead Guitar (Alejandro)',
        pickingStyle: 'pick',
        measures: thunderbirdLead,
      },
      rhythm: {
        role: 'rhythm',
        guitarist: 'Estevan Gutiérrez',
        label: 'Rhythm Guitar (Estevan)',
        pickingStyle: 'pick',
        measures: thunderbirdRhythm,
      },
    },
  },
  {
    id: 'cielo-grande',
    albumId: 'el-bueno-y-el-malo',
    trackNumber: 5,
    title: 'Cielo Grande',
    durationLabel: '2:56',
    key: 'G Minor',
    bpm: 81,
    timeSignature: [4, 4],
    tuning: 'standard',
    difficulty: 'Intermediate',
    mood: 'Vast Open-Sky Serenity',
    story:
      'A luminous G Minor meditation gazing upward into an endless twilight sky. Gentle bolero arpeggios cradle aching parallel 3rds and 6ths across the top three strings.',
    electroAcousticTip:
      'Set a clean Silvertone or Fender neck pickup with deep tube-amp spring reverb and slow, shallow optical tremolo. Use the warm flesh of your picking fingers (p-i-m-a) right over the neck pickup for bell-like sustain, plucking the lead 6ths simultaneously with index and ring fingers so both voices sing evenly.',
    chords: [
      {
        name: 'Gm',
        frets: [3, 5, 5, 3, 3, 3],
        fingers: [1, 3, 4, 1, 1, 1],
        barre: { fret: 3, fromString: 6, toString: 1 },
        baseFret: 3,
      },
      {
        name: 'Cm',
        frets: [-1, 3, 5, 5, 4, 3],
        fingers: [0, 1, 3, 4, 2, 1],
        barre: { fret: 3, fromString: 5, toString: 1 },
        baseFret: 3,
      },
      { name: 'D7', frets: [-1, -1, 0, 2, 1, 2], fingers: [0, 0, 0, 2, 1, 3] },
      {
        name: 'Eb',
        frets: [-1, 6, 8, 8, 8, 6],
        fingers: [0, 1, 2, 3, 4, 1],
        barre: { fret: 6, fromString: 5, toString: 1 },
        baseFret: 6,
      },
      {
        name: 'F',
        frets: [1, 3, 3, 2, 1, 1],
        fingers: [1, 3, 4, 2, 1, 1],
        barre: { fret: 1, fromString: 6, toString: 1 },
        baseFret: 1,
      },
    ],
    tracks: {
      lead: {
        role: 'lead',
        guitarist: 'Alejandro Gutiérrez',
        label: 'Lead Guitar (Alejandro)',
        pickingStyle: 'fingerstyle',
        measures: cieloLead,
      },
      rhythm: {
        role: 'rhythm',
        guitarist: 'Estevan Gutiérrez',
        label: 'Rhythm Guitar (Estevan)',
        pickingStyle: 'fingerstyle',
        measures: cieloRhythm,
      },
    },
  },
];
