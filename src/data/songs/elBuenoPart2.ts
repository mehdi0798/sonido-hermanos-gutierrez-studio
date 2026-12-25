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

// ---------------------------------------------------------------------------
// Concise, Strictly-Typed Note & Pattern Helpers
// ---------------------------------------------------------------------------

interface NoteOptions {
  pick?: PickAction;
  technique?: Technique;
  slideTo?: number;
  barre?: number;
  velocity?: number;
}

/** Create a single TabNote with guaranteed finger/fret consistency. */
function n(
  beat: number,
  duration: number,
  string: StringNumber,
  fret: number,
  finger: FingerNumber,
  opts: NoteOptions = {}
): TabNote {
  const safeFinger: FingerNumber = fret === 0 ? 0 : finger === 0 ? 1 : finger;
  const note: TabNote = {
    beat,
    duration,
    string,
    fret,
    finger: safeFinger,
    pick: opts.pick ?? (string >= 4 ? 'p' : 'down'),
    velocity: opts.velocity ?? 0.8,
  };
  if (opts.technique) note.technique = opts.technique;
  if (opts.slideTo !== undefined) note.slideTo = opts.slideTo;
  if (opts.barre !== undefined) note.barre = opts.barre;
  return note;
}

interface ChordShape {
  bass: [StringNumber, number, FingerNumber];
  altBass: [StringNumber, number, FingerNumber];
  /** [low-mid, mid, high] strings for arpeggios and chord chops */
  upper: Array<[StringNumber, number, FingerNumber]>;
  barre?: number;
  muteFret: number;
}

/** Emit simultaneous chord tones at a single beat with ergonomic picking. */
function chordBlock(
  beat: number,
  duration: number,
  tones: Array<[StringNumber, number, FingerNumber]>,
  opts: {
    barre?: number;
    technique?: Technique;
    velocity?: number;
    pickMode?: 'fingers' | 'down' | 'up';
  } = {}
): TabNote[] {
  const fingerPicks: PickAction[] = ['i', 'm', 'a'];
  return tones.map(([str, fret, finger], idx) => {
    const pick: PickAction =
      opts.pickMode === 'down'
        ? 'down'
        : opts.pickMode === 'up'
          ? 'up'
          : str >= 4
            ? 'p'
            : fingerPicks[Math.min(idx, 2)];
    return n(beat, duration, str, fret, finger, {
      pick,
      technique: opts.technique,
      barre: opts.barre && fret === opts.barre ? opts.barre : undefined,
      velocity: opts.velocity ?? 0.72,
    });
  });
}

/** Percussive muted thumb-slap chop on strings 4, 3, 2 (signature Tres Hermanos groove). */
function percussiveChop(beat: number, fret: number, velocity = 0.56): TabNote[] {
  const f: FingerNumber = fret === 0 ? 0 : 1;
  return [
    n(beat, 0.25, 4, fret, f, { pick: 'down', technique: 'muted', velocity }),
    n(beat, 0.25, 3, fret, f, { pick: 'down', technique: 'muted', velocity }),
    n(beat, 0.25, 2, fret, f, { pick: 'down', technique: 'muted', velocity: velocity * 0.92 }),
  ];
}

/**
 * Tres Hermanos rhythm bar (4/4):
 * Bass on 0, thumb-slap mute on 1, chord answer on 1.5, alt-bass on 2 & 2.5,
 * thumb-slap mute on 3, crisp syncopated chord on 3.5.
 */
function tresHermanosRhythmBar(
  shape: ChordShape,
  variant: 'main' | 'intro' | 'bridge' | 'outroEnd' = 'main'
): TabNote[] {
  const [bStr, bFret, bFin] = shape.bass;
  const [aStr, aFret, aFin] = shape.altBass;
  const bBarre = shape.barre && bFret === shape.barre ? shape.barre : undefined;
  const aBarre = shape.barre && aFret === shape.barre ? shape.barre : undefined;

  if (variant === 'outroEnd') {
    return [
      n(0, 3.8, bStr, bFret, bFin, { pick: 'p', technique: 'letRing', barre: bBarre, velocity: 0.8 }),
      n(0.5, 3.3, shape.upper[0][0], shape.upper[0][1], shape.upper[0][2], {
        pick: 'i',
        technique: 'letRing',
        barre: shape.barre && shape.upper[0][1] === shape.barre ? shape.barre : undefined,
        velocity: 0.7,
      }),
      n(1, 2.8, shape.upper[1][0], shape.upper[1][1], shape.upper[1][2], {
        pick: 'm',
        technique: 'letRing',
        barre: shape.barre && shape.upper[1][1] === shape.barre ? shape.barre : undefined,
        velocity: 0.68,
      }),
      n(1.5, 2.3, shape.upper[2][0], shape.upper[2][1], shape.upper[2][2], {
        pick: 'a',
        technique: 'letRing',
        barre: shape.barre && shape.upper[2][1] === shape.barre ? shape.barre : undefined,
        velocity: 0.66,
      }),
    ];
  }

  if (variant === 'bridge') {
    return [
      n(0, 0.9, bStr, bFret, bFin, { pick: 'p', barre: bBarre, velocity: 0.84 }),
      ...chordBlock(0.5, 0.45, shape.upper, { barre: shape.barre, velocity: 0.7, pickMode: 'fingers' }),
      ...percussiveChop(1, shape.muteFret, 0.58),
      ...chordBlock(1.5, 0.5, shape.upper, { barre: shape.barre, velocity: 0.74, pickMode: 'up' }),
      n(2, 0.9, aStr, aFret, aFin, { pick: 'p', barre: aBarre, velocity: 0.78 }),
      ...chordBlock(2.5, 0.45, shape.upper.slice(0, 2), { barre: shape.barre, velocity: 0.68 }),
      ...percussiveChop(3, shape.muteFret, 0.58),
      ...chordBlock(3.5, 0.45, shape.upper, { barre: shape.barre, velocity: 0.72, pickMode: 'up' }),
    ];
  }

  const baseVel = variant === 'intro' ? 0.76 : 0.84;
  return [
    n(0, 0.85, bStr, bFret, bFin, { pick: 'p', barre: bBarre, velocity: baseVel }),
    ...percussiveChop(1, shape.muteFret, 0.54),
    ...chordBlock(1.5, 0.48, shape.upper, { barre: shape.barre, velocity: 0.7, pickMode: 'fingers' }),
    n(2, 0.5, aStr, aFret, aFin, { pick: 'p', technique: 'palmMute', barre: aBarre, velocity: 0.74 }),
    n(2.5, 0.48, bStr, bFret, bFin, { pick: 'p', barre: bBarre, velocity: 0.72 }),
    ...percussiveChop(3, shape.muteFret, 0.56),
    ...chordBlock(3.5, 0.45, shape.upper, { barre: shape.barre, velocity: 0.72, pickMode: 'up' }),
  ];
}

/**
 * Pueblo Man rhythm bar (4/4):
 * Spacious Ennio Morricone root-fifth thumb pulse + dusty reverberant arpeggio answers.
 */
function puebloRhythmBar(
  shape: ChordShape,
  variant: 'main' | 'sparse' | 'swelling' | 'outroEnd' = 'main'
): TabNote[] {
  const [bStr, bFret, bFin] = shape.bass;
  const [aStr, aFret, aFin] = shape.altBass;
  const bBarre = shape.barre && bFret === shape.barre ? shape.barre : undefined;
  const aBarre = shape.barre && aFret === shape.barre ? shape.barre : undefined;
  const [u0, u1, u2] = shape.upper;

  if (variant === 'outroEnd') {
    return [
      n(0, 3.8, bStr, bFret, bFin, { pick: 'p', technique: 'letRing', barre: bBarre, velocity: 0.82 }),
      n(0.5, 3.2, u0[0], u0[1], u0[2], {
        pick: 'i',
        technique: 'letRing',
        barre: shape.barre && u0[1] === shape.barre ? shape.barre : undefined,
        velocity: 0.68,
      }),
      n(1, 2.8, u1[0], u1[1], u1[2], {
        pick: 'm',
        technique: 'letRing',
        barre: shape.barre && u1[1] === shape.barre ? shape.barre : undefined,
        velocity: 0.68,
      }),
      n(1.5, 2.3, u2[0], u2[1], u2[2], {
        pick: 'a',
        technique: 'letRing',
        barre: shape.barre && u2[1] === shape.barre ? shape.barre : undefined,
        velocity: 0.64,
      }),
    ];
  }

  if (variant === 'sparse') {
    return [
      n(0, 1.5, bStr, bFret, bFin, { pick: 'p', technique: 'letRing', barre: bBarre, velocity: 0.8 }),
      ...chordBlock(1, 0.9, [u0, u1], { barre: shape.barre, technique: 'letRing', velocity: 0.62 }),
      n(2, 1.4, aStr, aFret, aFin, { pick: 'p', technique: 'palmMute', barre: aBarre, velocity: 0.72 }),
      n(3, 0.9, u1[0], u1[1], u1[2], {
        pick: 'm',
        technique: 'letRing',
        barre: shape.barre && u1[1] === shape.barre ? shape.barre : undefined,
        velocity: 0.62,
      }),
    ];
  }

  if (variant === 'swelling') {
    return [
      n(0, 1.2, bStr, bFret, bFin, { pick: 'p', technique: 'letRing', barre: bBarre, velocity: 0.84 }),
      n(0.5, 0.8, u0[0], u0[1], u0[2], {
        pick: 'i',
        barre: shape.barre && u0[1] === shape.barre ? shape.barre : undefined,
        velocity: 0.66,
      }),
      ...chordBlock(1, 0.9, [u1, u2], { barre: shape.barre, technique: 'letRing', velocity: 0.72 }),
      n(2, 1.0, aStr, aFret, aFin, { pick: 'p', barre: aBarre, velocity: 0.76 }),
      n(2.5, 0.7, u0[0], u0[1], u0[2], {
        pick: 'i',
        barre: shape.barre && u0[1] === shape.barre ? shape.barre : undefined,
        velocity: 0.66,
      }),
      n(3, 0.6, u2[0], u2[1], u2[2], {
        pick: 'a',
        technique: 'letRing',
        barre: shape.barre && u2[1] === shape.barre ? shape.barre : undefined,
        velocity: 0.7,
      }),
      n(3.5, 0.45, u1[0], u1[1], u1[2], {
        pick: 'm',
        barre: shape.barre && u1[1] === shape.barre ? shape.barre : undefined,
        velocity: 0.64,
      }),
    ];
  }

  return [
    n(0, 1.3, bStr, bFret, bFin, { pick: 'p', technique: 'letRing', barre: bBarre, velocity: 0.82 }),
    ...chordBlock(1, 0.85, [u0, u1, u2], { barre: shape.barre, technique: 'letRing', velocity: 0.68 }),
    n(2, 1.0, aStr, aFret, aFin, { pick: 'p', technique: 'palmMute', barre: aBarre, velocity: 0.75 }),
    n(2.5, 0.7, u0[0], u0[1], u0[2], {
      pick: 'i',
      barre: shape.barre && u0[1] === shape.barre ? shape.barre : undefined,
      velocity: 0.64,
    }),
    n(3, 0.6, u1[0], u1[1], u1[2], {
      pick: 'm',
      technique: 'letRing',
      barre: shape.barre && u1[1] === shape.barre ? shape.barre : undefined,
      velocity: 0.68,
    }),
    n(3.5, 0.45, u2[0], u2[1], u2[2], {
      pick: 'a',
      barre: shape.barre && u2[1] === shape.barre ? shape.barre : undefined,
      velocity: 0.64,
    }),
  ];
}

/**
 * La Verdad Drop-D drone arpeggio bar (4/4):
 * Deep resonating bass pedal + hypnotic 8th-note clean electric roll.
 */
function dropDArpeggioBar(
  shape: ChordShape,
  variant: 'drone' | 'rolling' | 'solemn' | 'outroEnd' = 'rolling'
): TabNote[] {
  const [bStr, bFret, bFin] = shape.bass;
  const [aStr, aFret, aFin] = shape.altBass;
  const bBarre = shape.barre && bFret === shape.barre ? shape.barre : undefined;
  const aBarre = shape.barre && aFret === shape.barre ? shape.barre : undefined;
  const [u0, u1, u2] = shape.upper;
  const uBarre = (f: number) => (shape.barre && f === shape.barre ? shape.barre : undefined);

  if (variant === 'outroEnd') {
    return [
      n(0, 3.8, bStr, bFret, bFin, { pick: 'p', technique: 'letRing', barre: bBarre, velocity: 0.86 }),
      n(0.5, 3.3, aStr, aFret, aFin, { pick: 'p', technique: 'letRing', barre: aBarre, velocity: 0.72 }),
      n(1, 2.8, u0[0], u0[1], u0[2], { pick: 'i', technique: 'letRing', barre: uBarre(u0[1]), velocity: 0.7 }),
      n(1.5, 2.3, u1[0], u1[1], u1[2], { pick: 'm', technique: 'letRing', barre: uBarre(u1[1]), velocity: 0.68 }),
      n(2, 1.8, u2[0], u2[1], u2[2], { pick: 'a', technique: 'letRing', barre: uBarre(u2[1]), velocity: 0.66 }),
    ];
  }

  if (variant === 'solemn') {
    return [
      n(0, 2.0, bStr, bFret, bFin, { pick: 'p', technique: 'letRing', barre: bBarre, velocity: 0.86 }),
      n(0.5, 1.2, u0[0], u0[1], u0[2], { pick: 'i', technique: 'letRing', barre: uBarre(u0[1]), velocity: 0.68 }),
      n(1, 1.0, u1[0], u1[1], u1[2], { pick: 'm', technique: 'letRing', barre: uBarre(u1[1]), velocity: 0.7 }),
      n(1.5, 0.9, u2[0], u2[1], u2[2], { pick: 'a', technique: 'letRing', barre: uBarre(u2[1]), velocity: 0.72 }),
      n(2, 1.8, aStr, aFret, aFin, { pick: 'p', technique: 'letRing', barre: aBarre, velocity: 0.76 }),
      ...chordBlock(2.5, 0.9, [u0, u1], { barre: shape.barre, technique: 'letRing', velocity: 0.66 }),
      n(3, 0.8, u2[0], u2[1], u2[2], { pick: 'a', technique: 'letRing', barre: uBarre(u2[1]), velocity: 0.68 }),
      n(3.5, 0.45, u1[0], u1[1], u1[2], { pick: 'm', barre: uBarre(u1[1]), velocity: 0.62 }),
    ];
  }

  return [
    n(0, 2.0, bStr, bFret, bFin, { pick: 'p', technique: 'letRing', barre: bBarre, velocity: variant === 'drone' ? 0.88 : 0.84 }),
    n(0.5, 1.0, aStr, aFret, aFin, { pick: 'p', technique: 'letRing', barre: aBarre, velocity: 0.7 }),
    n(1, 1.0, u0[0], u0[1], u0[2], { pick: 'i', technique: 'letRing', barre: uBarre(u0[1]), velocity: 0.7 }),
    n(1.5, 0.9, u1[0], u1[1], u1[2], { pick: 'm', technique: 'letRing', barre: uBarre(u1[1]), velocity: 0.72 }),
    n(2, 1.5, bStr, bFret, bFin, { pick: 'p', technique: 'letRing', barre: bBarre, velocity: 0.76 }),
    n(2.5, 0.8, u2[0], u2[1], u2[2], { pick: 'a', technique: 'letRing', barre: uBarre(u2[1]), velocity: 0.72 }),
    n(3, 0.7, u1[0], u1[1], u1[2], { pick: 'm', technique: 'letRing', barre: uBarre(u1[1]), velocity: 0.68 }),
    n(3.5, 0.45, u0[0], u0[1], u0[2], { pick: 'i', barre: uBarre(u0[1]), velocity: 0.64 }),
  ];
}

/**
 * Los Amantes Latin Waltz rhythm bar (STRICTLY 3/4: beats 0, 1, 2 < 3!):
 * Classic romantic `ONE (bass) - two (chord) - three (chord/arpeggio)`.
 */
function waltzRhythmBar(
  shape: ChordShape,
  variant: 'classic' | 'arpeggio' | 'sway' | 'outroEnd' = 'classic'
): TabNote[] {
  const [bStr, bFret, bFin] = shape.bass;
  const bBarre = shape.barre && bFret === shape.barre ? shape.barre : undefined;
  const [u0, u1, u2] = shape.upper;
  const uBarre = (f: number) => (shape.barre && f === shape.barre ? shape.barre : undefined);

  if (variant === 'outroEnd') {
    return [
      n(0, 2.8, bStr, bFret, bFin, { pick: 'p', technique: 'letRing', barre: bBarre, velocity: 0.82 }),
      n(0.5, 2.3, u0[0], u0[1], u0[2], { pick: 'i', technique: 'letRing', barre: uBarre(u0[1]), velocity: 0.7 }),
      n(1, 1.8, u1[0], u1[1], u1[2], { pick: 'm', technique: 'letRing', barre: uBarre(u1[1]), velocity: 0.68 }),
      n(1.5, 1.3, u2[0], u2[1], u2[2], { pick: 'a', technique: 'letRing', barre: uBarre(u2[1]), velocity: 0.66 }),
    ];
  }

  if (variant === 'arpeggio') {
    return [
      n(0, 1.5, bStr, bFret, bFin, { pick: 'p', technique: 'letRing', barre: bBarre, velocity: 0.82 }),
      n(0.5, 0.8, u0[0], u0[1], u0[2], { pick: 'i', technique: 'letRing', barre: uBarre(u0[1]), velocity: 0.64 }),
      n(1, 0.9, u1[0], u1[1], u1[2], { pick: 'm', technique: 'letRing', barre: uBarre(u1[1]), velocity: 0.72 }),
      n(1.5, 0.7, u2[0], u2[1], u2[2], { pick: 'a', technique: 'letRing', barre: uBarre(u2[1]), velocity: 0.7 }),
      n(2, 0.8, u1[0], u1[1], u1[2], { pick: 'm', technique: 'letRing', barre: uBarre(u1[1]), velocity: 0.66 }),
      n(2.5, 0.45, u0[0], u0[1], u0[2], { pick: 'i', barre: uBarre(u0[1]), velocity: 0.6 }),
    ];
  }

  if (variant === 'sway') {
    return [
      n(0, 1.2, bStr, bFret, bFin, { pick: 'p', technique: 'letRing', barre: bBarre, velocity: 0.84 }),
      ...chordBlock(1, 0.85, [u0, u1, u2], { barre: shape.barre, technique: 'letRing', velocity: 0.74 }),
      n(2, 0.6, u0[0], u0[1], u0[2], { pick: 'i', barre: uBarre(u0[1]), velocity: 0.62 }),
      ...chordBlock(2.5, 0.45, [u1, u2], { barre: shape.barre, velocity: 0.64 }),
    ];
  }

  // Classic 1-2-3 Latin waltz
  return [
    n(0, 1.2, bStr, bFret, bFin, { pick: 'p', technique: 'letRing', barre: bBarre, velocity: 0.84 }),
    ...chordBlock(1, 0.8, [u0, u1, u2], { barre: shape.barre, velocity: 0.72 }),
    ...chordBlock(2, 0.8, [u0, u1, u2], { barre: shape.barre, velocity: 0.64 }),
  ];
}

/**
 * Dorado Valley beginner-friendly open-position arpeggio bar (4/4):
 * Warm golden dusk fingerpicking roll.
 */
function doradoArpeggioBar(
  shape: ChordShape,
  variant: 'openRoll' | 'warmStrum' | 'outroEnd' = 'openRoll'
): TabNote[] {
  const [bStr, bFret, bFin] = shape.bass;
  const [aStr, aFret, aFin] = shape.altBass;
  const bBarre = shape.barre && bFret === shape.barre ? shape.barre : undefined;
  const aBarre = shape.barre && aFret === shape.barre ? shape.barre : undefined;
  const [u0, u1, u2] = shape.upper;
  const uBarre = (f: number) => (shape.barre && f === shape.barre ? shape.barre : undefined);

  if (variant === 'outroEnd') {
    return [
      n(0, 3.8, bStr, bFret, bFin, { pick: 'p', technique: 'letRing', barre: bBarre, velocity: 0.82 }),
      n(0.5, 3.3, aStr, aFret, aFin, { pick: 'p', technique: 'letRing', barre: aBarre, velocity: 0.72 }),
      n(1, 2.8, u0[0], u0[1], u0[2], { pick: 'i', technique: 'letRing', barre: uBarre(u0[1]), velocity: 0.7 }),
      n(1.5, 2.3, u1[0], u1[1], u1[2], { pick: 'm', technique: 'letRing', barre: uBarre(u1[1]), velocity: 0.68 }),
      n(2, 1.8, u2[0], u2[1], u2[2], { pick: 'a', technique: 'letRing', barre: uBarre(u2[1]), velocity: 0.66 }),
    ];
  }

  if (variant === 'warmStrum') {
    return [
      n(0, 1.4, bStr, bFret, bFin, { pick: 'p', technique: 'letRing', barre: bBarre, velocity: 0.82 }),
      n(0.5, 0.9, u0[0], u0[1], u0[2], { pick: 'i', technique: 'letRing', barre: uBarre(u0[1]), velocity: 0.68 }),
      ...chordBlock(1, 0.9, [u0, u1, u2], { barre: shape.barre, technique: 'letRing', velocity: 0.72 }),
      n(2, 1.0, aStr, aFret, aFin, { pick: 'p', technique: 'letRing', barre: aBarre, velocity: 0.74 }),
      n(2.5, 0.8, u1[0], u1[1], u1[2], { pick: 'm', technique: 'letRing', barre: uBarre(u1[1]), velocity: 0.68 }),
      n(3, 0.7, u2[0], u2[1], u2[2], { pick: 'a', technique: 'letRing', barre: uBarre(u2[1]), velocity: 0.7 }),
      n(3.5, 0.45, u1[0], u1[1], u1[2], { pick: 'm', barre: uBarre(u1[1]), velocity: 0.64 }),
    ];
  }

  return [
    n(0, 1.5, bStr, bFret, bFin, { pick: 'p', technique: 'letRing', barre: bBarre, velocity: 0.82 }),
    n(0.5, 1.0, aStr, aFret, aFin, { pick: 'p', technique: 'letRing', barre: aBarre, velocity: 0.7 }),
    n(1, 1.0, u0[0], u0[1], u0[2], { pick: 'i', technique: 'letRing', barre: uBarre(u0[1]), velocity: 0.7 }),
    n(1.5, 0.9, u1[0], u1[1], u1[2], { pick: 'm', technique: 'letRing', barre: uBarre(u1[1]), velocity: 0.72 }),
    n(2, 1.0, u2[0], u2[1], u2[2], { pick: 'a', technique: 'letRing', barre: uBarre(u2[1]), velocity: 0.74 }),
    n(2.5, 0.8, u1[0], u1[1], u1[2], { pick: 'm', technique: 'letRing', barre: uBarre(u1[1]), velocity: 0.68 }),
    n(3, 0.7, u0[0], u0[1], u0[2], { pick: 'i', technique: 'letRing', barre: uBarre(u0[1]), velocity: 0.66 }),
    n(3.5, 0.45, u1[0], u1[1], u1[2], { pick: 'm', barre: uBarre(u1[1]), velocity: 0.64 }),
  ];
}

// ===========================================================================
// TRACK 6: TRES HERMANOS (feat. Dan Auerbach) — C Minor | 95 BPM | 4/4 | Standard
// ===========================================================================

const TRES_CHORDS: ChordDiagram[] = [
  {
    name: 'Cm',
    frets: [-1, 3, 5, 5, 4, 3],
    fingers: [0, 1, 3, 4, 2, 1],
    barre: { fret: 3, fromString: 5, toString: 1 },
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
    name: 'G7',
    frets: [3, 5, 3, 4, 3, 3],
    fingers: [1, 3, 1, 2, 1, 1],
    barre: { fret: 3, fromString: 6, toString: 1 },
    baseFret: 3,
  },
  {
    name: 'Ab',
    frets: [4, 6, 6, 5, 4, 4],
    fingers: [1, 3, 4, 2, 1, 1],
    barre: { fret: 4, fromString: 6, toString: 1 },
    baseFret: 4,
  },
  {
    name: 'Cm7',
    frets: [-1, 3, 5, 3, 4, 3],
    fingers: [0, 1, 3, 1, 2, 1],
    barre: { fret: 3, fromString: 5, toString: 1 },
    baseFret: 3,
  },
];

const TRES_SHAPES: Record<string, ChordShape> = {
  Cm: {
    bass: [5, 3, 1],
    altBass: [4, 5, 3],
    upper: [[3, 5, 4], [2, 4, 2], [1, 3, 1]],
    barre: 3,
    muteFret: 3,
  },
  Fm: {
    bass: [6, 1, 1],
    altBass: [5, 3, 3],
    upper: [[3, 1, 1], [2, 1, 1], [1, 1, 1]],
    barre: 1,
    muteFret: 1,
  },
  G7: {
    bass: [6, 3, 1],
    altBass: [4, 3, 1],
    upper: [[3, 4, 2], [2, 3, 1], [1, 3, 1]],
    barre: 3,
    muteFret: 3,
  },
  Ab: {
    bass: [6, 4, 1],
    altBass: [5, 6, 3],
    upper: [[3, 5, 2], [2, 4, 1], [1, 4, 1]],
    barre: 4,
    muteFret: 4,
  },
  Cm7: {
    bass: [5, 3, 1],
    altBass: [4, 5, 3],
    upper: [[3, 3, 1], [2, 4, 2], [1, 3, 1]],
    barre: 3,
    muteFret: 3,
  },
};

const TRES_PLAN: Array<{ section?: string; chord: string; variant?: 'main' | 'intro' | 'bridge' | 'outroEnd' }> = [
  // Intro (1-2)
  { section: 'Intro', chord: 'Cm', variant: 'intro' },
  { chord: 'Cm', variant: 'intro' },
  // Theme A (3-6)
  { section: 'Theme A', chord: 'Cm', variant: 'main' },
  { chord: 'Fm', variant: 'main' },
  { chord: 'G7', variant: 'main' },
  { chord: 'Cm', variant: 'main' },
  // Bridge (7-10)
  { section: 'Bridge', chord: 'Ab', variant: 'bridge' },
  { chord: 'G7', variant: 'bridge' },
  { chord: 'Fm', variant: 'bridge' },
  { chord: 'G7', variant: 'bridge' },
  // Theme A' / Solo (11-14)
  { section: "Theme A' / Solo", chord: 'Cm', variant: 'main' },
  { chord: 'Fm', variant: 'main' },
  { chord: 'G7', variant: 'main' },
  { chord: 'Cm7', variant: 'main' },
  // Outro (15-18)
  { section: 'Outro', chord: 'Ab', variant: 'bridge' },
  { chord: 'G7', variant: 'bridge' },
  { chord: 'Cm', variant: 'intro' },
  { chord: 'Cm', variant: 'outroEnd' },
];

const TRES_LEAD_NOTES: TabNote[][] = [
  // M1 (Intro - Cm): Space for Estevan's thumb-slap groove; quiet low C-Eb pickup on beat 3
  [
    n(3, 0.5, 4, 10, 3, { pick: 'down', velocity: 0.72 }), // C4
    n(3.5, 0.5, 3, 8, 1, { pick: 'up', technique: 'slideUp', slideTo: 10, velocity: 0.78 }), // Eb4 -> F4
  ],
  // M2 (Intro - Cm): Smoky western-blues call settling on G4 -> Eb4 -> C4
  [
    n(0, 1.0, 2, 8, 1, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // G4
    n(1.5, 0.5, 3, 8, 1, { pick: 'down', velocity: 0.78 }), // Eb4
    n(2, 0.5, 3, 10, 3, { pick: 'up', technique: 'pullOff', velocity: 0.76 }), // F4
    n(2.5, 0.5, 3, 8, 1, { pick: 'down', velocity: 0.76 }), // Eb4
    n(3, 1.0, 4, 10, 3, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // C4
  ],
  // M3 (Theme A - Cm): Soulful C minor call in 8th position
  [
    n(0, 0.5, 2, 8, 1, { pick: 'down', velocity: 0.84 }), // G4
    n(0.5, 0.5, 1, 8, 1, { pick: 'up', velocity: 0.86 }), // C5
    n(1, 0.5, 1, 10, 3, { pick: 'down', technique: 'slideUp', slideTo: 11, velocity: 0.88 }), // D5/Eb5
    n(1.5, 1.0, 1, 11, 4, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // Eb5
    n(2.5, 0.5, 1, 10, 3, { pick: 'up', velocity: 0.8 }), // D5
    n(3, 0.5, 1, 8, 1, { pick: 'down', velocity: 0.82 }), // C5
    n(3.5, 0.5, 2, 8, 1, { pick: 'up', velocity: 0.78 }), // G4
  ],
  // M4 (Theme A - Fm): Expressive bend & answer over Fm (Ab4, C5, F4)
  [
    n(0, 1.0, 2, 9, 2, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // Ab4
    n(1.5, 0.5, 3, 10, 3, { pick: 'down', technique: 'bend', slideTo: 12, velocity: 0.86 }), // F4 -> G4 bend
    n(2, 0.5, 3, 10, 3, { pick: 'down', velocity: 0.8 }), // F4
    n(2.5, 0.5, 3, 8, 1, { pick: 'up', velocity: 0.78 }), // Eb4
    n(3, 1.0, 3, 10, 3, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // F4
  ],
  // M5 (Theme A - G7): Harmonic-minor bite with B natural (str2/12, str1/7)
  [
    n(0, 0.5, 2, 8, 1, { pick: 'down', velocity: 0.82 }), // G4
    n(0.5, 0.5, 2, 9, 2, { pick: 'up', technique: 'slideUp', slideTo: 12, velocity: 0.86 }), // Ab4 -> B4
    n(1, 1.0, 2, 12, 4, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // B4
    n(2, 0.5, 1, 10, 2, { pick: 'down', velocity: 0.84 }), // D5
    n(2.5, 0.5, 2, 12, 4, { pick: 'up', velocity: 0.8 }), // B4
    n(3, 0.5, 2, 9, 2, { pick: 'down', velocity: 0.78 }), // Ab4
    n(3.5, 0.5, 2, 8, 1, { pick: 'up', velocity: 0.8 }), // G4
  ],
  // M6 (Theme A - Cm): Warm resolution back to C5 -> G4 -> C4
  [
    n(0, 1.5, 1, 8, 1, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // C5
    n(2, 0.5, 2, 8, 1, { pick: 'down', velocity: 0.8 }), // G4
    n(2.5, 0.5, 3, 8, 1, { pick: 'up', technique: 'hammerOn', velocity: 0.78 }), // Eb4
    n(3, 1.0, 4, 10, 3, { pick: 'down', technique: 'letRing', velocity: 0.82 }), // C4
  ],
  // M7 (Bridge - Ab): Rich western double-stop 3rds (Ab4+C5, G4+Bb4)
  [
    n(0, 1.5, 2, 9, 2, { pick: 'down', technique: 'letRing', velocity: 0.84 }), // Ab4
    n(0, 1.5, 1, 8, 1, { pick: 'down', technique: 'letRing', velocity: 0.86 }), // C5
    n(2, 0.5, 1, 11, 4, { pick: 'down', velocity: 0.84 }), // Eb5
    n(2.5, 0.5, 1, 8, 1, { pick: 'up', velocity: 0.8 }), // C5
    n(3, 1.0, 2, 9, 2, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // Ab4
  ],
  // M8 (Bridge - G7): Dramatic Spanish-Western G7 turnaround (G4+B4)
  [
    n(0, 1.0, 2, 8, 2, { pick: 'down', velocity: 0.84 }), // G4
    n(0, 1.0, 1, 7, 1, { pick: 'down', velocity: 0.84 }), // B4
    n(1.5, 0.5, 1, 10, 4, { pick: 'down', velocity: 0.84 }), // D5
    n(2, 0.5, 1, 7, 1, { pick: 'up', velocity: 0.82 }), // B4
    n(2.5, 0.5, 2, 8, 2, { pick: 'down', velocity: 0.8 }), // G4
    n(3, 1.0, 3, 10, 4, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // F4
  ],
  // M9 (Bridge - Fm): Longing blues bend up to G4 then falling to F4-Ab4
  [
    n(0, 1.0, 2, 6, 1, { pick: 'down', technique: 'slideUp', slideTo: 9, velocity: 0.84 }), // F4 -> Ab4
    n(1, 1.0, 2, 9, 3, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // Ab4
    n(2, 0.5, 1, 8, 2, { pick: 'down', velocity: 0.84 }), // C5
    n(2.5, 0.5, 2, 9, 3, { pick: 'up', velocity: 0.8 }), // Ab4
    n(3, 1.0, 3, 10, 4, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // F4
  ],
  // M10 (Bridge - G7): Rising pickup tension into the solo
  [
    n(0, 1.0, 3, 7, 1, { pick: 'down', velocity: 0.82 }), // D4
    n(1, 0.5, 2, 8, 2, { pick: 'down', velocity: 0.84 }), // G4
    n(1.5, 0.5, 2, 9, 3, { pick: 'up', velocity: 0.84 }), // Ab4
    n(2, 1.0, 2, 12, 4, { pick: 'down', technique: 'vibrato', velocity: 0.9 }), // B4
    n(3, 0.5, 1, 10, 2, { pick: 'down', velocity: 0.86 }), // D5
    n(3.5, 0.5, 1, 11, 3, { pick: 'up', velocity: 0.88 }), // Eb5
  ],
  // M11 (Theme A' / Solo - Cm): Dan Auerbach gritty blues call + Alejandro echo
  [
    n(0, 0.5, 1, 8, 1, { pick: 'down', velocity: 0.9 }), // C5
    n(0.5, 0.5, 1, 11, 4, { pick: 'up', technique: 'pullOff', velocity: 0.88 }), // Eb5
    n(1, 0.5, 1, 8, 1, { pick: 'down', velocity: 0.86 }), // C5
    n(1.5, 0.5, 2, 11, 4, { pick: 'up', technique: 'bend', slideTo: 13, velocity: 0.9 }), // Bb4 -> C5
    n(2, 1.0, 1, 8, 1, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // C5
    n(3, 0.5, 2, 8, 1, { pick: 'down', velocity: 0.82 }), // G4
    n(3.5, 0.5, 3, 8, 1, { pick: 'up', technique: 'hammerOn', velocity: 0.8 }), // Eb4
  ],
  // M12 (Theme A' / Solo - Fm): High register crying F5 -> Eb5 -> C5
  [
    n(0, 0.5, 1, 11, 1, { pick: 'down', technique: 'slideUp', slideTo: 13, velocity: 0.9 }), // Eb5 -> F5
    n(0.5, 1.0, 1, 13, 3, { pick: 'down', technique: 'vibrato', velocity: 0.92 }), // F5
    n(1.5, 0.5, 1, 11, 1, { pick: 'up', velocity: 0.86 }), // Eb5
    n(2, 0.5, 1, 8, 1, { pick: 'down', velocity: 0.84 }), // C5
    n(2.5, 0.5, 2, 9, 2, { pick: 'up', velocity: 0.82 }), // Ab4
    n(3, 1.0, 2, 11, 4, { pick: 'down', technique: 'bend', slideTo: 13, velocity: 0.88 }), // Bb4 -> C5
  ],
  // M13 (Theme A' / Solo - G7): Sparkling harmonic-minor descent over G7
  [
    n(0, 0.5, 1, 10, 2, { pick: 'down', velocity: 0.88 }), // D5
    n(0.5, 0.5, 1, 11, 3, { pick: 'up', technique: 'pullOff', velocity: 0.86 }), // Eb5
    n(1, 0.5, 1, 10, 2, { pick: 'down', velocity: 0.84 }), // D5
    n(1.5, 0.5, 2, 12, 4, { pick: 'up', velocity: 0.86 }), // B4
    n(2, 0.5, 2, 8, 1, { pick: 'down', velocity: 0.84 }), // G4
    n(2.5, 0.5, 3, 10, 3, { pick: 'up', velocity: 0.8 }), // F4
    n(3, 1.0, 2, 12, 4, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // B4
  ],
  // M14 (Theme A' / Solo - Cm7): Soulful Bb4-G4-C5 resolution
  [
    n(0, 1.0, 1, 8, 1, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // C5
    n(1, 0.5, 2, 11, 4, { pick: 'down', velocity: 0.84 }), // Bb4
    n(1.5, 0.5, 2, 8, 1, { pick: 'up', velocity: 0.82 }), // G4
    n(2, 0.5, 3, 8, 1, { pick: 'down', technique: 'hammerOn', velocity: 0.8 }), // Eb4
    n(2.5, 0.5, 3, 10, 3, { pick: 'up', velocity: 0.82 }), // F4
    n(3, 1.0, 2, 8, 1, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // G4
  ],
  // M15 (Outro - Ab): Sunset reprise
  [
    n(0, 1.5, 2, 9, 2, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // Ab4
    n(1.5, 0.5, 1, 8, 1, { pick: 'up', velocity: 0.8 }), // C5
    n(2, 1.0, 2, 9, 2, { pick: 'down', technique: 'slideDown', slideTo: 8, velocity: 0.78 }), // Ab4 -> G4
    n(3, 1.0, 3, 8, 1, { pick: 'down', velocity: 0.76 }), // Eb4
  ],
  // M16 (Outro - G7): Lingering G7 sigh
  [
    n(0, 1.0, 2, 8, 2, { pick: 'down', velocity: 0.8 }), // G4
    n(1, 1.0, 1, 7, 1, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // B4
    n(2, 1.0, 2, 8, 2, { pick: 'down', velocity: 0.76 }), // G4
    n(3, 1.0, 3, 10, 4, { pick: 'down', technique: 'slideDown', slideTo: 8, velocity: 0.74 }), // F4 -> Eb4
  ],
  // M17 (Outro - Cm): Sparse echoing twilight motif
  [
    n(0, 1.5, 3, 8, 1, { pick: 'down', technique: 'vibrato', velocity: 0.78 }), // Eb4
    n(2, 0.5, 2, 8, 1, { pick: 'down', velocity: 0.76 }), // G4
    n(2.5, 1.5, 1, 8, 1, { pick: 'up', technique: 'vibrato', velocity: 0.78 }), // C5
  ],
  // M18 (Outro - Cm): Final resonant Cm dyad (G4 + C5)
  [
    n(0, 3.8, 2, 8, 1, { pick: 'down', technique: 'letRing', barre: 8, velocity: 0.76 }), // G4
    n(0, 3.8, 1, 8, 1, { pick: 'down', technique: 'letRing', barre: 8, velocity: 0.78 }), // C5
  ],
];

const tresHermanos: SongData = {
  id: 'tres-hermanos',
  albumId: 'el-bueno-y-el-malo',
  trackNumber: 6,
  title: 'Tres Hermanos',
  featuredArtist: 'Dan Auerbach',
  durationLabel: '3:21',
  key: 'C Minor',
  bpm: 95,
  timeSignature: [4, 4],
  tuning: 'standard',
  difficulty: 'Intermediate',
  mood: 'Smoky Desert Blues • Percussive Call-and-Response',
  story:
    'Featuring producer Dan Auerbach sitting in as the honorary "third brother" at Easy Eye Sound in Nashville, Tres Hermanos locks into Estevan’s hypnotic thumb-slap rhythm while soulful western-blues lead lines trade phrases across the dust.',
  electroAcousticTip:
    'Use the neck single-coil pickup into a warm clean tube amp with spring reverb and a hint of slapback delay. Drop your picking-hand thumb onto the D, G, and B strings on beats 2 and 4 so the muted percussive chops snap cleanly between bass notes.',
  chords: TRES_CHORDS,
  tracks: {
    lead: {
      role: 'lead',
      guitarist: 'Alejandro Gutiérrez & Dan Auerbach',
      label: 'Lead Guitar',
      pickingStyle: 'pick',
      measures: TRES_PLAN.map((p, idx): Measure => ({
        index: idx + 1,
        section: p.section,
        chord: p.chord,
        notes: TRES_LEAD_NOTES[idx],
      })),
    },
    rhythm: {
      role: 'rhythm',
      guitarist: 'Estevan Gutiérrez',
      label: 'Rhythm Guitar',
      pickingStyle: 'fingerstyle',
      measures: TRES_PLAN.map((p, idx): Measure => ({
        index: idx + 1,
        section: p.section,
        chord: p.chord,
        notes: tresHermanosRhythmBar(TRES_SHAPES[p.chord], p.variant ?? 'main'),
      })),
    },
  },
};

// ===========================================================================
// TRACK 7: PUEBLO MAN — G Minor | 85 BPM | 4/4 | Standard
// ===========================================================================

const PUEBLO_CHORDS: ChordDiagram[] = [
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
    frets: [-1, 6, 8, 8, 8, 6],
    fingers: [0, 1, 2, 3, 4, 1],
    barre: { fret: 6, fromString: 5, toString: 1 },
    baseFret: 6,
  },
  {
    name: 'D7',
    frets: [-1, -1, 0, 2, 1, 2],
    fingers: [0, 0, 0, 2, 1, 3],
    baseFret: 1,
  },
  {
    name: 'Cm',
    frets: [-1, 3, 5, 5, 4, 3],
    fingers: [0, 1, 3, 4, 2, 1],
    barre: { fret: 3, fromString: 5, toString: 1 },
    baseFret: 3,
  },
];

const PUEBLO_SHAPES: Record<string, ChordShape> = {
  Gm: {
    bass: [6, 3, 1],
    altBass: [5, 5, 3],
    upper: [[3, 3, 1], [2, 3, 1], [1, 3, 1]],
    barre: 3,
    muteFret: 3,
  },
  F: {
    bass: [6, 1, 1],
    altBass: [5, 3, 3],
    upper: [[3, 2, 2], [2, 1, 1], [1, 1, 1]],
    barre: 1,
    muteFret: 1,
  },
  Eb: {
    bass: [5, 6, 1],
    altBass: [4, 8, 2],
    upper: [[3, 8, 3], [2, 8, 4], [1, 6, 1]],
    barre: 6,
    muteFret: 6,
  },
  D7: {
    bass: [4, 0, 0],
    altBass: [5, 0, 0],
    upper: [[3, 2, 2], [2, 1, 1], [1, 2, 3]],
    muteFret: 2,
  },
  Cm: {
    bass: [5, 3, 1],
    altBass: [4, 5, 3],
    upper: [[3, 5, 4], [2, 4, 2], [1, 3, 1]],
    barre: 3,
    muteFret: 3,
  },
};

const PUEBLO_PLAN: Array<{ section?: string; chord: string; variant?: 'main' | 'sparse' | 'swelling' | 'outroEnd' }> = [
  // Intro (1-2)
  { section: 'Intro', chord: 'Gm', variant: 'sparse' },
  { chord: 'Gm', variant: 'sparse' },
  // Theme A (3-6)
  { section: 'Theme A', chord: 'Gm', variant: 'main' },
  { chord: 'F', variant: 'main' },
  { chord: 'Eb', variant: 'main' },
  { chord: 'D7', variant: 'main' },
  // Bridge (7-10)
  { section: 'Bridge', chord: 'Cm', variant: 'swelling' },
  { chord: 'D7', variant: 'swelling' },
  { chord: 'Gm', variant: 'main' },
  { chord: 'D7', variant: 'swelling' },
  // Theme A' / Solo (11-14)
  { section: "Theme A' / Solo", chord: 'Gm', variant: 'swelling' },
  { chord: 'F', variant: 'swelling' },
  { chord: 'Eb', variant: 'swelling' },
  { chord: 'D7', variant: 'swelling' },
  // Outro (15-18)
  { section: 'Outro', chord: 'Cm', variant: 'main' },
  { chord: 'D7', variant: 'sparse' },
  { chord: 'Gm', variant: 'sparse' },
  { chord: 'Gm', variant: 'outroEnd' },
];

const PUEBLO_LEAD_NOTES: TabNote[][] = [
  // M1 (Intro - Gm): Wide frontier space; lone low G3-Bb3 echo on beat 2.5
  [
    n(2, 1.0, 3, 7, 2, { pick: 'down', technique: 'vibrato', velocity: 0.72 }), // D4
    n(3, 1.0, 2, 8, 3, { pick: 'down', technique: 'letRing', velocity: 0.76 }), // G4
  ],
  // M2 (Intro - Gm): Haunting Morricone slide up to high D5
  [
    n(0, 0.5, 1, 6, 1, { pick: 'down', technique: 'slideUp', slideTo: 10, velocity: 0.84 }), // Bb4 -> D5
    n(0.5, 2.0, 1, 10, 3, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // D5
    n(3, 0.5, 1, 8, 1, { pick: 'up', velocity: 0.78 }), // C5
    n(3.5, 0.5, 2, 11, 4, { pick: 'down', velocity: 0.8 }), // Bb4
  ],
  // M3 (Theme A - Gm): Spacious singing frontier theme
  [
    n(0, 1.5, 1, 10, 3, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // D5
    n(1.5, 0.5, 1, 8, 1, { pick: 'up', velocity: 0.82 }), // C5
    n(2, 1.0, 2, 11, 4, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // Bb4
    n(3, 1.0, 2, 8, 1, { pick: 'down', velocity: 0.8 }), // G4
  ],
  // M4 (Theme A - F): Warm descending sigh into A4 -> C5 -> F4
  [
    n(0, 1.5, 2, 10, 3, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // A4
    n(1.5, 0.5, 1, 8, 1, { pick: 'up', velocity: 0.82 }), // C5
    n(2, 1.0, 2, 10, 3, { pick: 'down', technique: 'slideDown', slideTo: 6, velocity: 0.8 }), // A4 -> F4
    n(3, 1.0, 2, 6, 1, { pick: 'down', technique: 'vibrato', velocity: 0.78 }), // F4
  ],
  // M5 (Theme A - Eb): Ringing high-register Bb4 -> G4 -> Eb4
  [
    n(0, 1.0, 2, 8, 1, { pick: 'down', technique: 'slideUp', slideTo: 11, velocity: 0.84 }), // G4 -> Bb4
    n(1, 1.0, 2, 11, 4, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // Bb4
    n(2, 1.0, 2, 8, 1, { pick: 'down', velocity: 0.82 }), // G4
    n(3, 1.0, 3, 8, 2, { pick: 'down', technique: 'vibrato', velocity: 0.8 }), // Eb4
  ],
  // M6 (Theme A - D7): Dramatic spaghetti-western F#4 resolution (str2/7)
  [
    n(0, 1.5, 2, 7, 1, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // F#4
    n(1.5, 0.5, 2, 10, 4, { pick: 'up', velocity: 0.82 }), // A4
    n(2, 1.0, 1, 8, 2, { pick: 'down', velocity: 0.84 }), // C5
    n(3, 1.0, 2, 7, 1, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // F#4
  ],
  // M7 (Bridge - Cm): Aching Eb5 -> D5 -> C5 bend & release
  [
    n(0, 1.0, 1, 11, 4, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // Eb5
    n(1, 0.5, 1, 10, 3, { pick: 'up', velocity: 0.84 }), // D5
    n(1.5, 0.5, 1, 8, 1, { pick: 'down', velocity: 0.82 }), // C5
    n(2, 1.5, 2, 8, 1, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // G4
    n(3.5, 0.5, 1, 8, 1, { pick: 'up', velocity: 0.8 }), // C5
  ],
  // M8 (Bridge - D7): High tension A4 -> C5 -> F#4
  [
    n(0, 1.0, 2, 10, 3, { pick: 'down', technique: 'bend', slideTo: 11, velocity: 0.86 }), // A4 -> Bb4 half bend
    n(1, 1.0, 2, 10, 3, { pick: 'down', velocity: 0.82 }), // A4
    n(2, 2.0, 2, 7, 1, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // F#4
  ],
  // M9 (Bridge - Gm): Proud desert stance on G4 -> Bb4 -> D5
  [
    n(0, 1.0, 2, 8, 1, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // G4
    n(1, 0.5, 2, 11, 4, { pick: 'down', velocity: 0.84 }), // Bb4
    n(1.5, 0.5, 1, 10, 3, { pick: 'up', velocity: 0.86 }), // D5
    n(2, 2.0, 1, 15, 4, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // G5
  ],
  // M10 (Bridge - D7): Sweeping slide down from F#5 -> D5 -> A4
  [
    n(0, 1.5, 1, 14, 3, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // F#5
    n(1.5, 0.5, 1, 14, 3, { pick: 'down', technique: 'slideDown', slideTo: 10, velocity: 0.84 }), // F#5 -> D5
    n(2, 1.0, 1, 10, 1, { pick: 'down', velocity: 0.82 }), // D5
    n(3, 1.0, 2, 10, 1, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // A4
  ],
  // M11 (Theme A' / Solo - Gm): Soaring high-register bend into G5 + twin-note warmth
  [
    n(0, 1.0, 1, 10, 1, { pick: 'down', technique: 'slideUp', slideTo: 15, velocity: 0.9 }), // D5 -> G5
    n(1, 1.0, 1, 15, 4, { pick: 'down', technique: 'vibrato', velocity: 0.9 }), // G5
    n(2, 0.5, 1, 13, 2, { pick: 'down', velocity: 0.86 }), // F5
    n(2.5, 0.5, 1, 11, 1, { pick: 'up', velocity: 0.84 }), // Eb5
    n(3, 1.0, 1, 10, 1, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // D5
  ],
  // M12 (Theme A' / Solo - F): Expressive vocal descent F5 -> D5 -> C5 -> A4 over F
  [
    n(0, 1.0, 1, 13, 3, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // F5
    n(1, 0.5, 1, 10, 1, { pick: 'up', velocity: 0.84 }), // D5
    n(1.5, 0.5, 1, 8, 1, { pick: 'down', velocity: 0.84 }), // C5
    n(2, 1.0, 2, 13, 4, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // C5
    n(3, 1.0, 2, 10, 1, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // A4
  ],
  // M13 (Theme A' / Solo - Eb): Shimmering double-stop 6th (G4 + Eb5) -> sliding Bb4 -> G4
  [
    n(0, 1.5, 2, 8, 1, { pick: 'down', technique: 'letRing', velocity: 0.84 }), // G4
    n(0, 1.5, 1, 11, 4, { pick: 'down', technique: 'letRing', velocity: 0.88 }), // Eb5
    n(2, 0.5, 1, 10, 3, { pick: 'down', velocity: 0.84 }), // D5
    n(2.5, 0.5, 2, 11, 4, { pick: 'up', velocity: 0.82 }), // Bb4
    n(3, 1.0, 2, 8, 1, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // G4
  ],
  // M14 (Theme A' / Solo - D7): Crying Morricone bend & F#4 hang
  [
    n(0, 1.0, 2, 10, 3, { pick: 'down', technique: 'bend', slideTo: 11, velocity: 0.88 }), // A4 -> Bb4
    n(1, 1.0, 1, 8, 2, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // C5
    n(2, 1.0, 2, 10, 4, { pick: 'down', technique: 'slideDown', slideTo: 7, velocity: 0.84 }), // A4 -> F#4
    n(3, 1.0, 2, 7, 1, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // F#4
  ],
  // M15 (Outro - Cm): Sunset descent
  [
    n(0, 1.5, 1, 8, 1, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // C5
    n(1.5, 0.5, 2, 11, 4, { pick: 'up', velocity: 0.78 }), // Bb4
    n(2, 1.0, 2, 8, 1, { pick: 'down', velocity: 0.78 }), // G4
    n(3, 1.0, 3, 8, 2, { pick: 'down', technique: 'vibrato', velocity: 0.76 }), // Eb4
  ],
  // M16 (Outro - D7): Distant bell-like D7 cadence
  [
    n(0, 1.5, 2, 7, 1, { pick: 'down', technique: 'vibrato', velocity: 0.8 }), // F#4
    n(2, 1.0, 2, 10, 4, { pick: 'down', velocity: 0.78 }), // A4
    n(3, 1.0, 3, 7, 1, { pick: 'down', technique: 'letRing', velocity: 0.76 }), // D4
  ],
  // M17 (Outro - Gm): Slow slide into final twilight G4
  [
    n(0, 1.0, 2, 11, 4, { pick: 'down', technique: 'slideDown', slideTo: 8, velocity: 0.8 }), // Bb4 -> G4
    n(1, 1.5, 2, 8, 1, { pick: 'down', technique: 'vibrato', velocity: 0.8 }), // G4
    n(3, 1.0, 1, 10, 3, { pick: 'down', technique: 'letRing', velocity: 0.76 }), // D5
  ],
  // M18 (Outro - Gm): Lingering G minor fifth (G4 + D5) fading into desert wind
  [
    n(0, 3.8, 2, 8, 1, { pick: 'down', technique: 'letRing', velocity: 0.76 }), // G4
    n(0, 3.8, 1, 10, 3, { pick: 'down', technique: 'letRing', velocity: 0.78 }), // D5
  ],
];

const puebloMan: SongData = {
  id: 'pueblo-man',
  albumId: 'el-bueno-y-el-malo',
  trackNumber: 7,
  title: 'Pueblo Man',
  durationLabel: '2:48',
  key: 'G Minor',
  bpm: 85,
  timeSignature: [4, 4],
  tuning: 'standard',
  difficulty: 'Intermediate',
  mood: 'Spacious Morricone Frontier • Sun-Baked Solitude',
  story:
    'A dusty Ennio Morricone desert ballad cast in G minor: Estevan anchors the wide horizon with a steady root-fifth thumb pulse while Alejandro lets high-register slides, crying bends, and long vibrato notes hang in the hot air.',
  electroAcousticTip:
    'Dial in a Fender-style bridge/middle single-coil tone through a warm clean tube amp, generous spring reverb (55%+), and gentle vintage optical tremolo so Alejandro’s high D5 and G5 bends shimmer like heat waves above Estevan’s palm-muted root-fifth bass.',
  chords: PUEBLO_CHORDS,
  tracks: {
    lead: {
      role: 'lead',
      guitarist: 'Alejandro Gutiérrez',
      label: 'Lead Guitar',
      pickingStyle: 'pick',
      measures: PUEBLO_PLAN.map((p, idx): Measure => ({
        index: idx + 1,
        section: p.section,
        chord: p.chord,
        notes: PUEBLO_LEAD_NOTES[idx],
      })),
    },
    rhythm: {
      role: 'rhythm',
      guitarist: 'Estevan Gutiérrez',
      label: 'Rhythm Guitar',
      pickingStyle: 'fingerstyle',
      measures: PUEBLO_PLAN.map((p, idx): Measure => ({
        index: idx + 1,
        section: p.section,
        chord: p.chord,
        notes: puebloRhythmBar(PUEBLO_SHAPES[p.chord], p.variant ?? 'main'),
      })),
    },
  },
};

// ===========================================================================
// TRACK 8: LA VERDAD — D Minor | 90 BPM | 4/4 | DROP D (D A D G B e)
// ===========================================================================
// Drop D String 6 pitches: 0=D2, 2=E2, 3=F2, 5=G2, 7=A2, 8=Bb2

const LA_VERDAD_CHORDS: ChordDiagram[] = [
  {
    name: 'Dm',
    // Drop D: D2 (open str6), A2, D3, A3, D4, F4
    frets: [0, 0, 0, 2, 3, 1],
    fingers: [0, 0, 0, 2, 3, 1],
    baseFret: 1,
  },
  {
    name: 'C',
    // C3, E3, G3, C4, E4 (low D muted)
    frets: [-1, 3, 2, 0, 1, 0],
    fingers: [0, 3, 2, 0, 1, 0],
    baseFret: 1,
  },
  {
    name: 'Bb',
    // Bb2, F3, Bb3, D4, F4 (low D muted)
    frets: [-1, 1, 3, 3, 3, 1],
    fingers: [0, 1, 2, 3, 4, 1],
    barre: { fret: 1, fromString: 5, toString: 1 },
    baseFret: 1,
  },
  {
    name: 'A7',
    // A2, E3, G3, C#4, E4 (low D muted)
    frets: [-1, 0, 2, 0, 2, 0],
    fingers: [0, 0, 2, 0, 3, 0],
    baseFret: 1,
  },
  {
    name: 'Gm',
    // Drop D Gm voicing: G2 (str6/5), D3 (str5/5), D3 (str4/0), Bb3 (str3/3), D4 (str2/3), G4 (str1/3)
    frets: [5, 5, 0, 3, 3, 3],
    fingers: [2, 3, 0, 1, 1, 1],
    barre: { fret: 3, fromString: 3, toString: 1 },
    baseFret: 3,
  },
];

const LA_VERDAD_SHAPES: Record<string, ChordShape> = {
  Dm: {
    bass: [6, 0, 0], // Low D2 drone!
    altBass: [4, 0, 0], // D3 octave
    upper: [[3, 2, 2], [2, 3, 3], [1, 1, 1]], // A3, D4, F4
    muteFret: 2,
  },
  C: {
    bass: [5, 3, 3], // C3
    altBass: [4, 2, 2], // E3
    upper: [[3, 0, 0], [2, 1, 1], [1, 0, 0]], // G3, C4, E4
    muteFret: 1,
  },
  Bb: {
    bass: [5, 1, 1], // Bb2
    altBass: [4, 3, 2], // F3
    upper: [[3, 3, 3], [2, 3, 4], [1, 1, 1]], // Bb3, D4, F4
    barre: 1,
    muteFret: 1,
  },
  A7: {
    bass: [5, 0, 0], // A2
    altBass: [4, 2, 2], // E3
    upper: [[3, 0, 0], [2, 2, 3], [1, 0, 0]], // G3, C#4, E4
    muteFret: 2,
  },
  Gm: {
    bass: [6, 5, 2], // Low G2 on Drop D string 6!
    altBass: [4, 0, 0], // Open D3 fifth
    upper: [[3, 3, 1], [2, 3, 1], [1, 3, 1]], // Bb3, D4, G4
    barre: 3,
    muteFret: 3,
  },
};

const LA_VERDAD_PLAN: Array<{ section?: string; chord: string; variant?: 'drone' | 'rolling' | 'solemn' | 'outroEnd' }> = [
  // Intro (1-2)
  { section: 'Intro', chord: 'Dm', variant: 'drone' },
  { chord: 'Dm', variant: 'drone' },
  // Theme A (3-6)
  { section: 'Theme A', chord: 'Dm', variant: 'rolling' },
  { chord: 'C', variant: 'rolling' },
  { chord: 'Bb', variant: 'rolling' },
  { chord: 'A7', variant: 'solemn' },
  // Bridge (7-10)
  { section: 'Bridge', chord: 'Gm', variant: 'solemn' },
  { chord: 'A7', variant: 'solemn' },
  { chord: 'Dm', variant: 'drone' },
  { chord: 'A7', variant: 'solemn' },
  // Theme A' / Solo (11-14)
  { section: "Theme A' / Solo", chord: 'Dm', variant: 'rolling' },
  { chord: 'C', variant: 'rolling' },
  { chord: 'Bb', variant: 'rolling' },
  { chord: 'A7', variant: 'solemn' },
  // Outro (15-18)
  { section: 'Outro', chord: 'Gm', variant: 'solemn' },
  { chord: 'A7', variant: 'solemn' },
  { chord: 'Dm', variant: 'drone' },
  { chord: 'Dm', variant: 'outroEnd' },
];

const LA_VERDAD_LEAD_NOTES: TabNote[][] = [
  // M1 (Intro - Dm): Open D4 natural harmonic & solemn space over Drop-D drone
  [
    n(0, 2.0, 4, 12, 4, { pick: 'down', technique: 'harmonic', velocity: 0.72 }), // D4 harmonic
    n(2.5, 1.5, 3, 7, 1, { pick: 'down', technique: 'vibrato', velocity: 0.76 }), // D4
  ],
  // M2 (Intro - Dm): Soaring entry slide A4 -> D5
  [
    n(0, 1.5, 2, 10, 3, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // A4
    n(1.5, 0.5, 1, 8, 1, { pick: 'up', technique: 'slideUp', slideTo: 10, velocity: 0.84 }), // C5 -> D5
    n(2, 2.0, 1, 10, 3, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // D5
  ],
  // M3 (Theme A - Dm): Solemn reverb-drenched melody (F5 - E5 - D5 - A4)
  [
    n(0, 1.5, 1, 13, 4, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // F5
    n(1.5, 0.5, 1, 12, 3, { pick: 'up', velocity: 0.84 }), // E5
    n(2, 1.0, 1, 10, 1, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // D5
    n(3, 1.0, 2, 10, 1, { pick: 'down', velocity: 0.82 }), // A4
  ],
  // M4 (Theme A - C): Warm luminous C major reflection (E5 - C5 - G4)
  [
    n(0, 1.5, 1, 12, 4, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // E5
    n(1.5, 0.5, 1, 10, 2, { pick: 'up', velocity: 0.82 }), // D5
    n(2, 1.0, 1, 8, 1, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // C5
    n(3, 1.0, 2, 8, 1, { pick: 'down', velocity: 0.8 }), // G4
  ],
  // M5 (Theme A - Bb): Tender descent (D5 - Bb4 - F4)
  [
    n(0, 1.0, 1, 10, 4, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // D5
    n(1, 1.0, 1, 6, 1, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // Bb4
    n(2, 1.0, 2, 6, 1, { pick: 'down', velocity: 0.8 }), // F4
    n(3, 1.0, 2, 8, 3, { pick: 'down', technique: 'slideUp', slideTo: 10, velocity: 0.82 }), // G4 -> A4
  ],
  // M6 (Theme A - A7): Sacred D harmonic minor C#5 (str1/9) & A4
  [
    n(0, 1.5, 1, 9, 2, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // C#5
    n(1.5, 0.5, 1, 10, 3, { pick: 'up', velocity: 0.84 }), // D5
    n(2, 1.0, 1, 9, 2, { pick: 'down', technique: 'slideDown', slideTo: 5, velocity: 0.82 }), // C#5 -> A4
    n(3, 1.0, 1, 5, 1, { pick: 'down', technique: 'vibrato', velocity: 0.8 }), // A4
  ],
  // M7 (Bridge - Gm): Harmonized double-stop 3rds over deep Drop-D Gm (G4+Bb4 -> A4+C5)
  [
    n(0, 1.5, 2, 8, 2, { pick: 'down', technique: 'letRing', velocity: 0.84 }), // G4
    n(0, 1.5, 1, 6, 1, { pick: 'down', technique: 'letRing', velocity: 0.86 }), // Bb4
    n(2, 1.0, 2, 10, 3, { pick: 'down', technique: 'letRing', velocity: 0.84 }), // A4
    n(2, 1.0, 1, 8, 1, { pick: 'down', technique: 'letRing', velocity: 0.86 }), // C5
    n(3, 1.0, 1, 10, 3, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // D5
  ],
  // M8 (Bridge - A7): Poignant E5 -> C#5 -> A4 over A7
  [
    n(0, 1.5, 1, 12, 4, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // E5
    n(1.5, 0.5, 1, 9, 1, { pick: 'up', velocity: 0.84 }), // C#5
    n(2, 2.0, 2, 10, 2, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // A4
  ],
  // M9 (Bridge - Dm): Resonant cathedral dyad (F4+D5) over low D2 pedal
  [
    n(0, 1.5, 2, 10, 1, { pick: 'down', technique: 'letRing', barre: 10, velocity: 0.86 }), // A4
    n(0, 1.5, 1, 10, 1, { pick: 'down', technique: 'letRing', barre: 10, velocity: 0.88 }), // D5
    n(2, 1.0, 1, 13, 4, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // F5
    n(3, 1.0, 1, 10, 1, { pick: 'down', velocity: 0.84 }), // D5
  ],
  // M10 (Bridge - A7): Sustained E5 harmonic shimmer & climbing phrase
  [
    n(0, 1.5, 1, 12, 4, { pick: 'down', technique: 'harmonic', velocity: 0.84 }), // E5 harmonic
    n(2, 0.5, 2, 10, 2, { pick: 'down', velocity: 0.82 }), // A4
    n(2.5, 0.5, 1, 9, 1, { pick: 'up', velocity: 0.84 }), // C#5
    n(3, 1.0, 1, 12, 4, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // E5
  ],
  // M11 (Theme A' / Solo - Dm): Soaring upper-neck peak (F5 -> G5 -> F5 -> D5)
  [
    n(0, 1.0, 1, 13, 1, { pick: 'down', technique: 'slideUp', slideTo: 15, velocity: 0.9 }), // F5 -> G5
    n(1, 1.0, 1, 15, 3, { pick: 'down', technique: 'vibrato', velocity: 0.92 }), // G5
    n(2, 0.5, 1, 13, 1, { pick: 'down', velocity: 0.86 }), // F5
    n(2.5, 0.5, 1, 12, 1, { pick: 'up', velocity: 0.84 }), // E5
    n(3, 1.0, 1, 10, 1, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // D5
  ],
  // M12 (Theme A' / Solo - C): Flowing legato cascade over C
  [
    n(0, 1.0, 1, 12, 3, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // E5
    n(1, 0.5, 1, 10, 1, { pick: 'up', technique: 'hammerOn', velocity: 0.84 }), // D5
    n(1.5, 0.5, 1, 12, 3, { pick: 'down', technique: 'pullOff', velocity: 0.84 }), // E5
    n(2, 0.5, 1, 10, 1, { pick: 'down', velocity: 0.82 }), // D5
    n(2.5, 0.5, 1, 8, 1, { pick: 'up', velocity: 0.82 }), // C5
    n(3, 1.0, 2, 8, 1, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // G4
  ],
  // M13 (Theme A' / Solo - Bb): Singing Bb triad arpeggio melody
  [
    n(0, 1.0, 1, 10, 4, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // D5
    n(1, 0.5, 1, 8, 2, { pick: 'up', velocity: 0.84 }), // C5
    n(1.5, 0.5, 1, 6, 1, { pick: 'down', velocity: 0.84 }), // Bb4
    n(2, 1.0, 2, 10, 4, { pick: 'down', technique: 'slideDown', slideTo: 6, velocity: 0.82 }), // A4 -> F4
    n(3, 1.0, 2, 6, 1, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // F4
  ],
  // M14 (Theme A' / Solo - A7): Expressive A7 longing phrase
  [
    n(0, 1.0, 2, 8, 3, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // G4
    n(1, 1.0, 1, 5, 1, { pick: 'down', technique: 'slideUp', slideTo: 9, velocity: 0.86 }), // A4 -> C#5
    n(2, 2.0, 1, 9, 3, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // C#5
  ],
  // M15 (Outro - Gm): Deep solemn return
  [
    n(0, 1.5, 1, 6, 1, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // Bb4
    n(1.5, 0.5, 1, 5, 1, { pick: 'up', velocity: 0.78 }), // A4
    n(2, 2.0, 2, 8, 4, { pick: 'down', technique: 'vibrato', velocity: 0.8 }), // G4
  ],
  // M16 (Outro - A7): Quiet confession into C#4 -> E4 -> A4
  [
    n(0, 1.0, 2, 5, 1, { pick: 'down', velocity: 0.78 }), // E4
    n(1, 1.0, 2, 2, 1, { pick: 'down', technique: 'vibrato', velocity: 0.8 }), // C#4
    n(2, 2.0, 1, 5, 4, { pick: 'down', technique: 'vibrato', velocity: 0.8 }), // A4
  ],
  // M17 (Outro - Dm): Slow prayer descending to D4
  [
    n(0, 1.5, 2, 6, 3, { pick: 'down', technique: 'vibrato', velocity: 0.8 }), // F4
    n(1.5, 0.5, 2, 5, 2, { pick: 'up', velocity: 0.76 }), // E4
    n(2, 2.0, 2, 3, 1, { pick: 'down', technique: 'vibrato', velocity: 0.78 }), // D4
  ],
  // M18 (Outro - Dm): Final harmonic cathedral ring (D4 + A4 + D5)
  [
    n(0, 3.8, 3, 7, 1, { pick: 'down', technique: 'letRing', velocity: 0.76 }), // D4
    n(0, 3.8, 2, 10, 4, { pick: 'down', technique: 'letRing', velocity: 0.78 }), // A4
    n(0, 3.8, 1, 10, 3, { pick: 'down', technique: 'letRing', velocity: 0.78 }), // D5
  ],
];

const laVerdad: SongData = {
  id: 'la-verdad',
  albumId: 'el-bueno-y-el-malo',
  trackNumber: 8,
  title: 'La Verdad',
  durationLabel: '3:58',
  key: 'D Minor',
  bpm: 90,
  timeSignature: [4, 4],
  tuning: 'dropD',
  difficulty: 'Intermediate',
  mood: 'Solemn Drop-D Meditation • Reverberant & Sacred',
  story:
    'Tuned down to Drop D (D-A-D-G-B-e), La Verdad unlocks a subterranean low-D resonance that anchors Estevan’s hypnotic arpeggios while Alejandro’s solemn, cathedral-like lead lines soar above.',
  electroAcousticTip:
    'Tune your 6th string down a whole step to D2 and switch to the neck single-coil pickup on a warm clean tube amp with deep spring reverb. Let the open low D2 bloom across every Dm arpeggio and lean into the 5th-fret Drop-D Gm bass for cathedral-like weight.',
  chords: LA_VERDAD_CHORDS,
  tracks: {
    lead: {
      role: 'lead',
      guitarist: 'Alejandro Gutiérrez',
      label: 'Lead Guitar',
      pickingStyle: 'pick',
      measures: LA_VERDAD_PLAN.map((p, idx): Measure => ({
        index: idx + 1,
        section: p.section,
        chord: p.chord,
        notes: LA_VERDAD_LEAD_NOTES[idx],
      })),
    },
    rhythm: {
      role: 'rhythm',
      guitarist: 'Estevan Gutiérrez',
      label: 'Rhythm Guitar',
      pickingStyle: 'fingerstyle',
      measures: LA_VERDAD_PLAN.map((p, idx): Measure => ({
        index: idx + 1,
        section: p.section,
        chord: p.chord,
        notes: dropDArpeggioBar(LA_VERDAD_SHAPES[p.chord], p.variant ?? 'rolling'),
      })),
    },
  },
};

// ===========================================================================
// TRACK 9: LOS AMANTES — F# Minor | 115 BPM | 3/4 WALTZ | Standard
// ===========================================================================
// STRICT 3/4 TIME: Every note beat MUST satisfy 0 <= beat < 3!

const LOS_AMANTES_CHORDS: ChordDiagram[] = [
  {
    name: 'F#m',
    frets: [2, 4, 4, 2, 2, 2],
    fingers: [1, 3, 4, 1, 1, 1],
    barre: { fret: 2, fromString: 6, toString: 1 },
    baseFret: 2,
  },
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
  {
    name: 'D',
    frets: [-1, -1, 0, 2, 3, 2],
    fingers: [0, 0, 0, 1, 3, 2],
    baseFret: 1,
  },
  {
    name: 'A',
    frets: [-1, 0, 2, 2, 2, 0],
    fingers: [0, 0, 1, 2, 3, 0],
    baseFret: 1,
  },
];

const LOS_AMANTES_SHAPES: Record<string, ChordShape> = {
  'F#m': {
    bass: [6, 2, 1],
    altBass: [5, 4, 3],
    upper: [[3, 2, 1], [2, 2, 1], [1, 2, 1]],
    barre: 2,
    muteFret: 2,
  },
  Bm: {
    bass: [5, 2, 1],
    altBass: [4, 4, 3],
    upper: [[3, 4, 4], [2, 3, 2], [1, 2, 1]],
    barre: 2,
    muteFret: 2,
  },
  'C#7': {
    bass: [5, 4, 1],
    altBass: [4, 6, 3],
    upper: [[3, 4, 1], [2, 6, 4], [1, 4, 1]],
    barre: 4,
    muteFret: 4,
  },
  D: {
    bass: [4, 0, 0],
    altBass: [5, 0, 0],
    upper: [[3, 2, 1], [2, 3, 3], [1, 2, 2]],
    muteFret: 2,
  },
  A: {
    bass: [5, 0, 0],
    altBass: [4, 2, 1],
    upper: [[3, 2, 2], [2, 2, 3], [1, 0, 0]],
    muteFret: 2,
  },
};

const LOS_AMANTES_PLAN: Array<{
  section?: string;
  chord: string;
  variant?: 'classic' | 'arpeggio' | 'sway' | 'outroEnd';
}> = [
  // Intro (1-4)
  { section: 'Intro', chord: 'F#m', variant: 'classic' },
  { chord: 'F#m', variant: 'classic' },
  { chord: 'Bm', variant: 'classic' },
  { chord: 'C#7', variant: 'sway' },
  // Theme A (5-8)
  { section: 'Theme A', chord: 'F#m', variant: 'classic' },
  { chord: 'Bm', variant: 'classic' },
  { chord: 'C#7', variant: 'classic' },
  { chord: 'F#m', variant: 'sway' },
  // Bridge (9-12)
  { section: 'Bridge', chord: 'D', variant: 'arpeggio' },
  { chord: 'A', variant: 'arpeggio' },
  { chord: 'Bm', variant: 'classic' },
  { chord: 'C#7', variant: 'sway' },
  // Theme A' / Solo (13-16)
  { section: "Theme A' / Solo", chord: 'F#m', variant: 'classic' },
  { chord: 'Bm', variant: 'sway' },
  { chord: 'C#7', variant: 'classic' },
  { chord: 'F#m', variant: 'sway' },
  // Outro (17-20)
  { section: 'Outro', chord: 'D', variant: 'arpeggio' },
  { chord: 'C#7', variant: 'arpeggio' },
  { chord: 'F#m', variant: 'classic' },
  { chord: 'F#m', variant: 'outroEnd' },
];

const LOS_AMANTES_LEAD_NOTES: TabNote[][] = [
  // M1 (Intro - F#m): Waltz establishes; gentle pickup bell F#4 on beat 2
  [
    n(2, 1.0, 2, 7, 1, { pick: 'down', technique: 'letRing', velocity: 0.72 }), // F#4
  ],
  // M2 (Intro - F#m): Graceful rising pickup F#4 - G#4 - A4
  [
    n(0, 1.5, 2, 7, 1, { pick: 'down', technique: 'vibrato', velocity: 0.78 }), // F#4
    n(1.5, 0.5, 2, 9, 3, { pick: 'up', velocity: 0.78 }), // G#4
    n(2, 1.0, 2, 10, 4, { pick: 'down', technique: 'letRing', velocity: 0.8 }), // A4
  ],
  // M3 (Intro - Bm): Singing B4 -> D5 -> B4 waltz sigh
  [
    n(0, 1.5, 1, 7, 1, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // B4
    n(1.5, 0.5, 1, 10, 4, { pick: 'up', velocity: 0.82 }), // D5
    n(2, 1.0, 1, 7, 1, { pick: 'down', velocity: 0.8 }), // B4
  ],
  // M4 (Intro - C#7): Romantic harmonic-minor turn (G#4 -> E#4 -> C#5)
  [
    n(0, 1.0, 2, 9, 3, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // G#4
    n(1, 1.0, 2, 6, 1, { pick: 'down', velocity: 0.8 }), // E#4 (F4)
    n(2, 1.0, 1, 9, 4, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // C#5
  ],
  // M5 (Theme A - F#m): Iconic lyrical legato melody (C#5 - A4 - F#4)
  [
    n(0, 1.5, 1, 9, 3, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // C#5
    n(1.5, 0.5, 1, 7, 2, { pick: 'up', technique: 'pullOff', velocity: 0.82 }), // B4
    n(2, 0.5, 1, 5, 1, { pick: 'down', velocity: 0.82 }), // A4
    n(2.5, 0.5, 2, 7, 3, { pick: 'up', velocity: 0.8 }), // F#4
  ],
  // M6 (Theme A - Bm): Tender ornament hammer-on/pull-off over Bm
  [
    n(0, 1.0, 1, 7, 2, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // B4
    n(1, 0.5, 1, 5, 1, { pick: 'down', technique: 'hammerOn', velocity: 0.82 }), // A4
    n(1.5, 0.5, 1, 7, 2, { pick: 'up', technique: 'pullOff', velocity: 0.82 }), // B4
    n(2, 1.0, 1, 10, 4, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // D5
  ],
  // M7 (Theme A - C#7): Longing C#5 -> G#4 -> E#4 sigh
  [
    n(0, 1.5, 1, 9, 4, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // C#5
    n(1.5, 0.5, 2, 9, 3, { pick: 'up', velocity: 0.82 }), // G#4
    n(2, 1.0, 2, 6, 1, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // E#4
  ],
  // M8 (Theme A - F#m): Warm loving resolution to F#4 -> A4 -> C#5
  [
    n(0, 1.5, 2, 7, 2, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // F#4
    n(1.5, 0.5, 1, 5, 1, { pick: 'up', velocity: 0.82 }), // A4
    n(2, 1.0, 1, 9, 4, { pick: 'down', technique: 'slideUp', slideTo: 10, velocity: 0.84 }), // C#5 -> D5
  ],
  // M9 (Bridge - D): Radiant golden waltz lift (D5 - F#5 - D5)
  [
    n(0, 1.0, 1, 10, 1, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // D5
    n(1, 1.0, 1, 14, 4, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // F#5
    n(2, 1.0, 1, 10, 1, { pick: 'down', velocity: 0.82 }), // D5
  ],
  // M10 (Bridge - A): Sweet sunlit answer (C#5 - E5 - C#5)
  [
    n(0, 1.0, 1, 9, 1, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // C#5
    n(1, 1.0, 1, 12, 4, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // E5
    n(2, 1.0, 1, 9, 1, { pick: 'down', velocity: 0.82 }), // C#5
  ],
  // M11 (Bridge - Bm): Waltz whirl down B4 -> A4 -> G#4 -> F#4
  [
    n(0, 1.0, 1, 7, 3, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // B4
    n(1, 0.5, 1, 5, 1, { pick: 'down', velocity: 0.82 }), // A4
    n(1.5, 0.5, 1, 7, 3, { pick: 'up', velocity: 0.82 }), // B4
    n(2, 1.0, 2, 7, 2, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // F#4
  ],
  // M12 (Bridge - C#7): Dramatic sweeping slide up into the climax
  [
    n(0, 1.0, 2, 9, 3, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // G#4
    n(1, 1.0, 1, 9, 3, { pick: 'down', technique: 'slideUp', slideTo: 13, velocity: 0.86 }), // C#5 -> E#5
    n(2, 1.0, 1, 13, 3, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // E#5
  ],
  // M13 (Theme A' / Solo - F#m): Passionate upper-octave F#5 climax
  [
    n(0, 1.5, 1, 14, 4, { pick: 'down', technique: 'vibrato', velocity: 0.92 }), // F#5
    n(1.5, 0.5, 1, 12, 2, { pick: 'up', velocity: 0.86 }), // E5
    n(2, 1.0, 1, 14, 4, { pick: 'down', technique: 'slideDown', slideTo: 10, velocity: 0.86 }), // F#5 -> D5
  ],
  // M14 (Theme A' / Solo - Bm): Romantic duet 3rd dyad (B4+D5 -> A4+C#5)
  [
    n(0, 1.5, 2, 12, 3, { pick: 'down', technique: 'letRing', velocity: 0.86 }), // B4
    n(0, 1.5, 1, 10, 1, { pick: 'down', technique: 'letRing', velocity: 0.88 }), // D5
    n(1.5, 0.5, 1, 9, 1, { pick: 'up', velocity: 0.84 }), // C#5
    n(2, 1.0, 1, 7, 1, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // B4
  ],
  // M15 (Theme A' / Solo - C#7): Graceful singing trill & resolution
  [
    n(0, 0.5, 1, 9, 2, { pick: 'down', technique: 'hammerOn', velocity: 0.86 }), // C#5
    n(0.5, 0.5, 1, 10, 3, { pick: 'up', technique: 'pullOff', velocity: 0.84 }), // D5
    n(1, 1.0, 1, 9, 2, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // C#5
    n(2, 1.0, 2, 9, 2, { pick: 'down', technique: 'slideDown', slideTo: 6, velocity: 0.82 }), // G#4 -> E#4
  ],
  // M16 (Theme A' / Solo - F#m): Heartfelt embrace on F#4 + A4
  [
    n(0, 1.5, 2, 7, 2, { pick: 'down', technique: 'letRing', velocity: 0.84 }), // F#4
    n(0, 1.5, 1, 5, 1, { pick: 'down', technique: 'letRing', velocity: 0.86 }), // A4
    n(2, 1.0, 1, 9, 4, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // C#5
  ],
  // M17 (Outro - D): Gentle waltz fade
  [
    n(0, 1.5, 1, 10, 4, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // D5
    n(1.5, 0.5, 1, 9, 3, { pick: 'up', velocity: 0.78 }), // C#5
    n(2, 1.0, 1, 5, 1, { pick: 'down', velocity: 0.78 }), // A4
  ],
  // M18 (Outro - C#7): Whispered dominant pause
  [
    n(0, 1.5, 2, 9, 3, { pick: 'down', technique: 'vibrato', velocity: 0.8 }), // G#4
    n(1.5, 0.5, 2, 6, 1, { pick: 'up', velocity: 0.76 }), // E#4
    n(2, 1.0, 1, 4, 1, { pick: 'down', technique: 'vibrato', velocity: 0.78 }), // G#4
  ],
  // M19 (Outro - F#m): Soft nostalgic slide down to F#4
  [
    n(0, 1.5, 1, 5, 3, { pick: 'down', technique: 'slideDown', slideTo: 2, velocity: 0.78 }), // A4 -> F#4
    n(1.5, 1.5, 1, 2, 1, { pick: 'down', technique: 'vibrato', velocity: 0.78 }), // F#4
  ],
  // M20 (Outro - F#m): Final tender F#m embrace (C#4 + F#4 + A4)
  [
    n(0, 2.8, 3, 6, 2, { pick: 'down', technique: 'letRing', velocity: 0.74 }), // C#4
    n(0, 2.8, 2, 7, 3, { pick: 'down', technique: 'letRing', velocity: 0.76 }), // F#4
    n(0, 2.8, 1, 5, 1, { pick: 'down', technique: 'letRing', velocity: 0.78 }), // A4
  ],
];

const losAmantes: SongData = {
  id: 'los-amantes',
  albumId: 'el-bueno-y-el-malo',
  trackNumber: 9,
  title: 'Los Amantes',
  durationLabel: '2:36',
  key: 'F# Minor',
  bpm: 115,
  timeSignature: [3, 4],
  tuning: 'standard',
  difficulty: 'Intermediate',
  mood: 'Romantic Candlelit Latin Waltz • 3/4 Sway',
  story:
    'Cast in a sweeping 3/4 Latin waltz, Los Amantes channels classic Mexican and Ecuadorian guitar duos. Estevan’s gentle "ONE-two-three" bass-chord sway cradles Alejandro’s singing legato phrases like lovers dancing under warm evening lanterns.',
  electroAcousticTip:
    'Roll back your guitar’s tone knob slightly on the neck single-coil pickup through a warm clean tube amp with soft spring reverb and subtle tremolo. Lean gently into beat 1 with your thumb and lighten beats 2 and 3 to feel the romantic 3/4 waltz sway.',
  chords: LOS_AMANTES_CHORDS,
  tracks: {
    lead: {
      role: 'lead',
      guitarist: 'Alejandro Gutiérrez',
      label: 'Lead Guitar',
      pickingStyle: 'pick',
      measures: LOS_AMANTES_PLAN.map((p, idx): Measure => ({
        index: idx + 1,
        section: p.section,
        chord: p.chord,
        notes: LOS_AMANTES_LEAD_NOTES[idx],
      })),
    },
    rhythm: {
      role: 'rhythm',
      guitarist: 'Estevan Gutiérrez',
      label: 'Rhythm Guitar',
      pickingStyle: 'fingerstyle',
      measures: LOS_AMANTES_PLAN.map((p, idx): Measure => ({
        index: idx + 1,
        section: p.section,
        chord: p.chord,
        notes: waltzRhythmBar(LOS_AMANTES_SHAPES[p.chord], p.variant ?? 'classic'),
      })),
    },
  },
};

// ===========================================================================
// TRACK 10: DORADO VALLEY — A Minor | 105 BPM | 4/4 | Standard | Beginner
// ===========================================================================

const DORADO_CHORDS: ChordDiagram[] = [
  {
    name: 'Am',
    frets: [-1, 0, 2, 2, 1, 0],
    fingers: [0, 0, 2, 3, 1, 0],
    baseFret: 1,
  },
  {
    name: 'G',
    frets: [3, 2, 0, 0, 0, 3],
    fingers: [2, 1, 0, 0, 0, 3],
    baseFret: 1,
  },
  {
    name: 'F',
    // Accessible open-position F voicing (mini index barre on B & high e)
    frets: [-1, -1, 3, 2, 1, 1],
    fingers: [0, 0, 3, 2, 1, 1],
    barre: { fret: 1, fromString: 2, toString: 1 },
    baseFret: 1,
  },
  {
    name: 'E7',
    frets: [0, 2, 0, 1, 0, 0],
    fingers: [0, 2, 0, 1, 0, 0],
    baseFret: 1,
  },
  {
    name: 'Dm',
    frets: [-1, -1, 0, 2, 3, 1],
    fingers: [0, 0, 0, 2, 3, 1],
    baseFret: 1,
  },
];

const DORADO_SHAPES: Record<string, ChordShape> = {
  Am: {
    bass: [5, 0, 0],
    altBass: [4, 2, 2],
    upper: [[3, 2, 3], [2, 1, 1], [1, 0, 0]],
    muteFret: 2,
  },
  G: {
    bass: [6, 3, 2],
    altBass: [4, 0, 0],
    upper: [[3, 0, 0], [2, 0, 0], [1, 3, 3]],
    muteFret: 3,
  },
  F: {
    bass: [4, 3, 3],
    altBass: [3, 2, 2],
    upper: [[3, 2, 2], [2, 1, 1], [1, 1, 1]],
    barre: 1,
    muteFret: 1,
  },
  E7: {
    bass: [6, 0, 0],
    altBass: [4, 0, 0],
    upper: [[3, 1, 1], [2, 0, 0], [1, 0, 0]],
    muteFret: 1,
  },
  Dm: {
    bass: [4, 0, 0],
    altBass: [3, 2, 2],
    upper: [[3, 2, 2], [2, 3, 3], [1, 1, 1]],
    muteFret: 2,
  },
};

const DORADO_PLAN: Array<{ section?: string; chord: string; variant?: 'openRoll' | 'warmStrum' | 'outroEnd' }> = [
  // Intro (1-2)
  { section: 'Intro', chord: 'Am', variant: 'openRoll' },
  { chord: 'Am', variant: 'openRoll' },
  // Theme A (3-6)
  { section: 'Theme A', chord: 'Am', variant: 'openRoll' },
  { chord: 'G', variant: 'openRoll' },
  { chord: 'F', variant: 'openRoll' },
  { chord: 'E7', variant: 'warmStrum' },
  // Bridge (7-10)
  { section: 'Bridge', chord: 'Dm', variant: 'warmStrum' },
  { chord: 'Am', variant: 'openRoll' },
  { chord: 'E7', variant: 'warmStrum' },
  { chord: 'Am', variant: 'openRoll' },
  // Theme A' / Solo (11-14)
  { section: "Theme A' / Solo", chord: 'Am', variant: 'warmStrum' },
  { chord: 'G', variant: 'warmStrum' },
  { chord: 'F', variant: 'warmStrum' },
  { chord: 'E7', variant: 'warmStrum' },
  // Outro (15-18)
  { section: 'Outro', chord: 'Dm', variant: 'openRoll' },
  { chord: 'Am', variant: 'openRoll' },
  { chord: 'E7', variant: 'openRoll' },
  { chord: 'Am', variant: 'outroEnd' },
];

const DORADO_LEAD_NOTES: TabNote[][] = [
  // M1 (Intro - Am): Open desert breeze; warm open E4 & A4 bell on beat 2
  [
    n(2, 1.0, 1, 0, 0, { pick: 'down', technique: 'letRing', velocity: 0.72 }), // E4
    n(3, 1.0, 2, 1, 1, { pick: 'up', technique: 'letRing', velocity: 0.74 }), // C4
  ],
  // M2 (Intro - Am): Golden dusk entry slide D4 -> E4 -> A4
  [
    n(0, 1.0, 2, 3, 1, { pick: 'down', technique: 'slideUp', slideTo: 5, velocity: 0.8 }), // D4 -> E4
    n(1, 1.0, 2, 5, 3, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // E4
    n(2, 2.0, 1, 5, 3, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // A4
  ],
  // M3 (Theme A - Am): Accessible, singing open-road melody
  [
    n(0, 1.5, 1, 5, 1, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // A4
    n(1.5, 0.5, 1, 7, 3, { pick: 'up', velocity: 0.82 }), // B4
    n(2, 1.0, 1, 8, 4, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // C5
    n(3, 1.0, 1, 5, 1, { pick: 'down', velocity: 0.82 }), // A4
  ],
  // M4 (Theme A - G): Sunlit horizon over G (G4 - B4 - D5)
  [
    n(0, 1.5, 1, 3, 1, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // G4
    n(1.5, 0.5, 1, 5, 3, { pick: 'up', velocity: 0.82 }), // A4
    n(2, 1.0, 1, 7, 4, { pick: 'down', technique: 'slideDown', slideTo: 3, velocity: 0.82 }), // B4 -> G4
    n(3, 1.0, 1, 3, 1, { pick: 'down', velocity: 0.8 }), // G4
  ],
  // M5 (Theme A - F): Warm glowing F phrase (F4 - A4 - C5 - A4)
  [
    n(0, 1.0, 1, 1, 1, { pick: 'down', technique: 'slideUp', slideTo: 5, velocity: 0.82 }), // F4 -> A4
    n(1, 1.0, 1, 5, 3, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // A4
    n(2, 1.0, 1, 3, 1, { pick: 'down', velocity: 0.8 }), // G4
    n(3, 1.0, 1, 1, 1, { pick: 'down', technique: 'vibrato', velocity: 0.8 }), // F4
  ],
  // M6 (Theme A - E7): Gentle Spanish dusk color with G#4 (str1/4)
  [
    n(0, 1.5, 1, 0, 0, { pick: 'down', technique: 'letRing', velocity: 0.82 }), // E4
    n(1.5, 0.5, 1, 4, 3, { pick: 'up', velocity: 0.84 }), // G#4
    n(2, 1.0, 1, 7, 4, { pick: 'down', technique: 'slideDown', slideTo: 4, velocity: 0.82 }), // B4 -> G#4
    n(3, 1.0, 1, 4, 2, { pick: 'down', technique: 'vibrato', velocity: 0.8 }), // G#4
  ],
  // M7 (Bridge - Dm): Tender reflective Dm melody (F4 - A4 - D5)
  [
    n(0, 1.0, 2, 6, 2, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // F4
    n(1, 1.0, 1, 5, 1, { pick: 'down', velocity: 0.84 }), // A4
    n(2, 1.5, 1, 10, 4, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // D5
    n(3.5, 0.5, 1, 8, 2, { pick: 'up', velocity: 0.82 }), // C5
  ],
  // M8 (Bridge - Am): Returning home smoothly (A4 - E4 - C4)
  [
    n(0, 1.5, 1, 5, 1, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // A4
    n(1.5, 0.5, 2, 5, 1, { pick: 'up', velocity: 0.8 }), // E4
    n(2, 1.0, 2, 1, 1, { pick: 'down', technique: 'hammerOn', velocity: 0.8 }), // C4
    n(3, 1.0, 2, 3, 3, { pick: 'down', velocity: 0.8 }), // D4
  ],
  // M9 (Bridge - E7): Warm E7 swell (E4 - G#4 - B4)
  [
    n(0, 1.0, 2, 5, 2, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // E4
    n(1, 1.0, 1, 4, 1, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // G#4
    n(2, 2.0, 1, 7, 4, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // B4
  ],
  // M10 (Bridge - Am): Glowing open-sky pause before the golden solo
  [
    n(0, 2.0, 1, 5, 1, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // A4
    n(2, 0.5, 1, 7, 3, { pick: 'down', velocity: 0.82 }), // B4
    n(2.5, 0.5, 1, 8, 4, { pick: 'up', velocity: 0.84 }), // C5
    n(3, 1.0, 1, 10, 4, { pick: 'down', technique: 'slideUp', slideTo: 12, velocity: 0.86 }), // D5 -> E5
  ],
  // M11 (Theme A' / Solo - Am): Golden-hour high-neck cruising melody (E5 - C5 - A4)
  [
    n(0, 1.5, 1, 12, 4, { pick: 'down', technique: 'vibrato', velocity: 0.88 }), // E5
    n(1.5, 0.5, 1, 10, 2, { pick: 'up', velocity: 0.84 }), // D5
    n(2, 1.0, 1, 8, 1, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // C5
    n(3, 1.0, 2, 10, 3, { pick: 'down', velocity: 0.84 }), // A4
  ],
  // M12 (Theme A' / Solo - G): Breezy double-stop 3rds (G4+B4 -> A4+C5 -> G4+B4)
  [
    n(0, 1.5, 2, 8, 2, { pick: 'down', technique: 'letRing', velocity: 0.84 }), // G4
    n(0, 1.5, 1, 7, 1, { pick: 'down', technique: 'letRing', velocity: 0.86 }), // B4
    n(2, 1.0, 2, 10, 3, { pick: 'down', technique: 'letRing', velocity: 0.84 }), // A4
    n(2, 1.0, 1, 8, 1, { pick: 'down', technique: 'letRing', velocity: 0.86 }), // C5
    n(3, 1.0, 1, 7, 1, { pick: 'down', technique: 'vibrato', velocity: 0.84 }), // B4
  ],
  // M13 (Theme A' / Solo - F): Soaring F major dusk line (C5 -> A4 -> F4)
  [
    n(0, 1.0, 1, 8, 3, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // C5
    n(1, 0.5, 1, 5, 1, { pick: 'up', velocity: 0.84 }), // A4
    n(1.5, 0.5, 1, 8, 3, { pick: 'down', velocity: 0.84 }), // C5
    n(2, 1.0, 2, 6, 2, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // F4
    n(3, 1.0, 1, 5, 1, { pick: 'down', velocity: 0.82 }), // A4
  ],
  // M14 (Theme A' / Solo - E7): Warm sliding resolution (G#4 -> B4 -> E5)
  [
    n(0, 1.0, 2, 9, 3, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // G#4
    n(1, 1.0, 1, 7, 1, { pick: 'down', technique: 'slideUp', slideTo: 12, velocity: 0.86 }), // B4 -> E5
    n(2, 2.0, 1, 12, 4, { pick: 'down', technique: 'vibrato', velocity: 0.86 }), // E5
  ],
  // M15 (Outro - Dm): Quiet sunset farewell
  [
    n(0, 1.5, 1, 10, 4, { pick: 'down', technique: 'vibrato', velocity: 0.82 }), // D5
    n(1.5, 0.5, 1, 8, 2, { pick: 'up', velocity: 0.78 }), // C5
    n(2, 2.0, 1, 5, 1, { pick: 'down', technique: 'vibrato', velocity: 0.8 }), // A4
  ],
  // M16 (Outro - Am): Soft floating descent
  [
    n(0, 1.5, 1, 8, 4, { pick: 'down', technique: 'slideDown', slideTo: 5, velocity: 0.8 }), // C5 -> A4
    n(1.5, 1.5, 1, 5, 1, { pick: 'down', technique: 'vibrato', velocity: 0.8 }), // A4
    n(3, 1.0, 1, 0, 0, { pick: 'down', technique: 'letRing', velocity: 0.76 }), // E4
  ],
  // M17 (Outro - E7): Lingering dusk sigh on G#4 -> B4 -> E4
  [
    n(0, 1.5, 1, 4, 2, { pick: 'down', technique: 'vibrato', velocity: 0.78 }), // G#4
    n(1.5, 0.5, 1, 7, 4, { pick: 'up', velocity: 0.76 }), // B4
    n(2, 2.0, 1, 0, 0, { pick: 'down', technique: 'letRing', velocity: 0.76 }), // E4
  ],
  // M18 (Outro - Am): Final golden Am chime (E4 + A4)
  [
    n(0, 3.8, 2, 5, 1, { pick: 'down', technique: 'letRing', barre: 5, velocity: 0.76 }), // E4
    n(0, 3.8, 1, 5, 1, { pick: 'down', technique: 'letRing', barre: 5, velocity: 0.78 }), // A4
  ],
];

const doradoValley: SongData = {
  id: 'dorado-valley',
  albumId: 'el-bueno-y-el-malo',
  trackNumber: 10,
  title: 'Dorado Valley',
  durationLabel: '3:26',
  key: 'A Minor',
  bpm: 105,
  timeSignature: [4, 4],
  tuning: 'standard',
  difficulty: 'Beginner',
  mood: 'Golden Dusk Road-Trip • Warm & Accessible',
  story:
    'The serene album closer of El Bueno Y El Malo. Built around welcoming open-position A minor arpeggios, Dorado Valley lets beginning and seasoned players alike glide down sun-lit desert highways with effortless, glowing slides.',
  electroAcousticTip:
    'Select a glassy neck-and-middle single-coil pickup blend into a warm clean tube amp with lush spring reverb and light slapback delay. Let every open string ring smoothly across Am, G, F, and E7 while keeping your fretting hand relaxed on the 5th-fret A4 slides.',
  chords: DORADO_CHORDS,
  tracks: {
    lead: {
      role: 'lead',
      guitarist: 'Alejandro Gutiérrez',
      label: 'Lead Guitar',
      pickingStyle: 'pick',
      measures: DORADO_PLAN.map((p, idx): Measure => ({
        index: idx + 1,
        section: p.section,
        chord: p.chord,
        notes: DORADO_LEAD_NOTES[idx],
      })),
    },
    rhythm: {
      role: 'rhythm',
      guitarist: 'Estevan Gutiérrez',
      label: 'Rhythm Guitar',
      pickingStyle: 'fingerstyle',
      measures: DORADO_PLAN.map((p, idx): Measure => ({
        index: idx + 1,
        section: p.section,
        chord: p.chord,
        notes: doradoArpeggioBar(DORADO_SHAPES[p.chord], p.variant ?? 'openRoll'),
      })),
    },
  },
};

export const EL_BUENO_PART_2: SongData[] = [
  tresHermanos,
  puebloMan,
  laVerdad,
  losAmantes,
  doradoValley,
];
