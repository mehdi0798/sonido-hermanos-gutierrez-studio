import type {
  ChordDiagram,
  Measure,
  ScheduledNoteEvent,
  SongData,
  StringNumber,
  TabNote,
  TuningId,
  TuningSpec,
} from '../types/music';

export const TUNINGS: Record<TuningId, TuningSpec> = {
  standard: {
    id: 'standard',
    name: 'Standard',
    label: 'E A D G B e',
    notes: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'],
    midi: [40, 45, 50, 55, 59, 64],
  },
  dropD: {
    id: 'dropD',
    name: 'Drop D',
    label: 'D A D G B e',
    notes: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'],
    midi: [38, 45, 50, 55, 59, 64],
  },
};

const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

export function getTuningSpec(id: TuningId): TuningSpec {
  return TUNINGS[id] ?? TUNINGS.standard;
}

/**
 * Convert guitar string (1 = high e, 6 = low E) and fret (0..20) into MIDI pitch.
 */
export function stringFretToMidi(
  stringNum: StringNumber,
  fret: number,
  tuningId: TuningId = 'standard'
): number {
  const spec = getTuningSpec(tuningId);
  const idx = 6 - stringNum; // 6 -> 0 (low E), 1 -> 5 (high e)
  return spec.midi[idx] + fret;
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function stringFretToFrequency(
  stringNum: StringNumber,
  fret: number,
  tuningId: TuningId = 'standard'
): number {
  return midiToFrequency(stringFretToMidi(stringNum, fret, tuningId));
}

export function midiToNoteName(midi: number): string {
  const octave = Math.floor(midi / 12) - 1;
  const pitch = NOTE_NAMES[((midi % 12) + 12) % 12];
  return `${pitch}${octave}`;
}

export function stringFretToNoteName(
  stringNum: StringNumber,
  fret: number,
  tuningId: TuningId = 'standard'
): string {
  return midiToNoteName(stringFretToMidi(stringNum, fret, tuningId));
}

export function getSongTotalMeasures(song: SongData): number {
  return Math.max(song.tracks.lead.measures.length, song.tracks.rhythm.measures.length);
}

export function getSongTotalBeats(song: SongData): number {
  const beatsPerMeasure = song.timeSignature[0];
  return getSongTotalMeasures(song) * beatsPerMeasure;
}

export interface SongSectionMarker {
  name: string;
  startMeasure: number;
  endMeasure: number;
}

export function getSongSections(song: SongData): SongSectionMarker[] {
  const total = getSongTotalMeasures(song);
  const markers: SongSectionMarker[] = [];

  for (let i = 0; i < total; i++) {
    const leadM = song.tracks.lead.measures[i];
    const rhythmM = song.tracks.rhythm.measures[i];
    const section = leadM?.section || rhythmM?.section;
    if (section) {
      if (markers.length > 0) {
        markers[markers.length - 1].endMeasure = i;
      }
      markers.push({
        name: section,
        startMeasure: i + 1,
        endMeasure: total,
      });
    }
  }

  if (markers.length === 0) {
    markers.push({ name: 'Full Piece', startMeasure: 1, endMeasure: total });
  }
  return markers;
}

/**
 * Compile both guitar tracks of a SongData into sorted global-beat events.
 */
export function compileSongTimeline(song: SongData): {
  events: ScheduledNoteEvent[];
  leadEvents: ScheduledNoteEvent[];
  rhythmEvents: ScheduledNoteEvent[];
  measureChords: string[];
  measureSections: string[];
} {
  const beatsPerMeasure = song.timeSignature[0];
  const totalMeasures = getSongTotalMeasures(song);
  const measureChords: string[] = [];
  const measureSections: string[] = [];

  let activeSection = 'Intro';
  let activeChord = song.chords[0]?.name ?? song.key;

  for (let m = 0; m < totalMeasures; m++) {
    const lm = song.tracks.lead.measures[m];
    const rm = song.tracks.rhythm.measures[m];
    const sec = lm?.section || rm?.section;
    if (sec) activeSection = sec;
    const ch = rm?.chord || lm?.chord;
    if (ch) activeChord = ch;
    measureSections.push(activeSection);
    measureChords.push(activeChord);
  }

  const flattenTrack = (track: 'lead' | 'rhythm', measures: Measure[]): ScheduledNoteEvent[] => {
    const out: ScheduledNoteEvent[] = [];
    measures.forEach((measure, idx) => {
      const mIdx = idx + 1;
      const baseBeat = idx * beatsPerMeasure;
      const sec = measureSections[idx] ?? 'Main';
      const ch = measure.chord || measureChords[idx] || '';

      measure.notes.forEach((note, nIdx) => {
        const globalBeat = baseBeat + note.beat;
        out.push({
          id: `${track}-${mIdx}-${nIdx}-${note.string}-${note.fret}`,
          track,
          measureIndex: mIdx,
          section: sec,
          chord: ch,
          globalBeat,
          endGlobalBeat: globalBeat + Math.max(0.18, note.duration),
          note,
        });
      });
    });
    return out.sort((a, b) => a.globalBeat - b.globalBeat || a.note.string - b.note.string);
  };

  const leadEvents = flattenTrack('lead', song.tracks.lead.measures);
  const rhythmEvents = flattenTrack('rhythm', song.tracks.rhythm.measures);
  const events = [...leadEvents, ...rhythmEvents].sort(
    (a, b) => a.globalBeat - b.globalBeat || (a.track === 'rhythm' ? -1 : 1)
  );

  return { events, leadEvents, rhythmEvents, measureChords, measureSections };
}

/**
 * Convert a ChordDiagram into playable TabNotes for audition & 3D hand posing.
 */
export function chordDiagramToTabNotes(chord: ChordDiagram): TabNote[] {
  const notes: TabNote[] = [];
  for (let i = 0; i < 6; i++) {
    const fret = chord.frets[i];
    if (fret < 0) continue;
    const stringNum = (6 - i) as StringNumber;
    const finger = (chord.fingers[i] ?? 0) as 0 | 1 | 2 | 3 | 4;
    notes.push({
      beat: i * 0.04,
      duration: 2.5,
      string: stringNum,
      fret,
      finger: fret === 0 ? 0 : finger || 1,
      pick: 'down',
      technique: 'letRing',
      barre: chord.barre && fret === chord.barre.fret ? chord.barre.fret : undefined,
      velocity: 0.78,
    });
  }
  return notes;
}

export function techniqueSymbol(tech?: TabNote['technique'], slideTo?: number): string {
  switch (tech) {
    case 'hammerOn':
      return 'h';
    case 'pullOff':
      return 'p';
    case 'slideUp':
      return slideTo !== undefined ? `/${slideTo}` : '/';
    case 'slideDown':
      return slideTo !== undefined ? `\\${slideTo}` : '\\';
    case 'vibrato':
      return '~';
    case 'bend':
      return 'b';
    case 'palmMute':
      return '·';
    case 'muted':
      return 'x';
    case 'harmonic':
      return '<>';
    default:
      return '';
  }
}

export function techniqueLabel(tech?: TabNote['technique']): string {
  switch (tech) {
    case 'hammerOn':
      return 'Hammer-On';
    case 'pullOff':
      return 'Pull-Off';
    case 'slideUp':
      return 'Slide Up';
    case 'slideDown':
      return 'Slide Down';
    case 'vibrato':
      return 'Vibrato';
    case 'bend':
      return 'String Bend';
    case 'palmMute':
      return 'Palm Mute';
    case 'muted':
      return 'Percussive Slap / Mute';
    case 'harmonic':
      return 'Natural Harmonic';
    case 'letRing':
      return 'Let Ring';
    default:
      return 'Clean Tone';
  }
}

/**
 * Generate a printable ASCII guitar tablature sheet for any song and track.
 */
export function exportSongToAsciiTab(song: SongData, trackRole: 'lead' | 'rhythm'): string {
  const track = song.tracks[trackRole];
  const tuning = getTuningSpec(song.tuning);
  const beatsPerMeasure = song.timeSignature[0];
  const subdivisions = 2; // eighth-note grid per beat
  const colsPerMeasure = beatsPerMeasure * subdivisions;
  const colWidth = 4;

  const stringLabels = [...tuning.notes]
    .reverse()
    .map((n, idx) => (idx === 0 ? n[0].toLowerCase() : n[0].toUpperCase()));

  const lines: string[] = [
    `========================================================================`,
    `HERMANOS GUTIÉRREZ — ${song.title.toUpperCase()}`,
    `Track: ${track.label} (${track.guitarist})`,
    `Key: ${song.key} | Tempo: ${song.bpm} BPM | Time: ${song.timeSignature[0]}/${song.timeSignature[1]} | Tuning: ${tuning.name} (${tuning.label})`,
    `Electric Guitar Tip: ${song.electroAcousticTip}`,
    `========================================================================`,
    ``,
  ];

  const measuresPerRow = 4;
  for (let start = 0; start < track.measures.length; start += measuresPerRow) {
    const slice = track.measures.slice(start, start + measuresPerRow);
    let header = '  ';
    let chordRow = '  ';
    const staff = stringLabels.map((lbl) => `${lbl}|`);

    slice.forEach((m) => {
      const mWidth = colsPerMeasure * colWidth + 1;
      const secTag = m.section ? `[${m.section}] ` : '';
      const hText = `${secTag}M${m.index}`;
      header += hText.padEnd(mWidth, ' ');
      chordRow += (m.chord ?? '').padEnd(mWidth, ' ');

      const grid: string[][] = Array.from({ length: 6 }, () =>
        Array.from({ length: colsPerMeasure }, () => '----')
      );

      m.notes.forEach((n) => {
        const col = Math.min(
          colsPerMeasure - 1,
          Math.max(0, Math.round(n.beat * subdivisions))
        );
        const row = n.string - 1;
        let token = n.technique === 'muted' ? 'x' : String(n.fret);
        if (n.technique === 'slideUp') token += '/';
        else if (n.technique === 'slideDown') token += '\\';
        else if (n.technique === 'hammerOn') token += 'h';
        else if (n.technique === 'pullOff') token += 'p';
        else if (n.technique === 'vibrato') token += '~';
        else if (n.technique === 'bend') token += 'b';
        else if (n.technique === 'harmonic') token = `<${n.fret}>`;
        grid[row][col] = token.padEnd(colWidth, '-').slice(0, colWidth);
      });

      for (let r = 0; r < 6; r++) {
        staff[r] += grid[r].join('') + '|';
      }
    });

    lines.push(header.trimEnd());
    lines.push(chordRow.trimEnd());
    lines.push(...staff);
    lines.push('');
  }

  lines.push('Legend: / slide up | \\ slide down | h hammer-on | p pull-off | ~ vibrato | b bend | x percussive mute | <> harmonic');
  return lines.join('\n');
}
