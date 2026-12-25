import { ALBUMS, ALL_SONGS } from '../src/data/albums';
import { getTuningSpec, stringFretToMidi } from '../src/utils/musicTheory';
import type { Measure, SongData } from '../src/types/music';

interface Issue {
  song: string;
  track?: string;
  measure?: number;
  message: string;
  severity: 'error' | 'warn';
}

const issues: Issue[] = [];

function addIssue(issue: Issue) {
  issues.push(issue);
}

console.log('=== SONIDO Tab & Music Integrity Audit ===\n');

// 1. Verify albums & track counts
if (ALBUMS.length !== 2) {
  addIssue({ song: 'GLOBAL', message: `Expected 2 albums, found ${ALBUMS.length}`, severity: 'error' });
}

const elBueno = ALBUMS.find((a) => a.id === 'el-bueno-y-el-malo');
const eternamente = ALBUMS.find((a) => a.id === 'eternamente');

if (!elBueno || elBueno.songs.length !== 10) {
  addIssue({
    song: 'El Bueno Y El Malo',
    message: `Expected 10 tracks in El Bueno Y El Malo, found ${elBueno?.songs.length ?? 0}`,
    severity: 'error',
  });
}

if (!eternamente || eternamente.songs.length !== 12) {
  addIssue({
    song: 'Eternamente',
    message: `Expected 12 tracks in Eternamente, found ${eternamente?.songs.length ?? 0}`,
    severity: 'error',
  });
}

const seenIds = new Set<string>();
let totalMeasures = 0;
let totalNotes = 0;

function auditTrack(song: SongData, trackRole: 'lead' | 'rhythm', measures: Measure[]) {
  const beatsPerMeasure = song.timeSignature[0];

  if (measures.length < 16) {
    addIssue({
      song: song.title,
      track: trackRole,
      message: `Only ${measures.length} measures (minimum 16 required)`,
      severity: 'error',
    });
  }

  let trackNoteCount = 0;

  measures.forEach((m, idx) => {
    totalMeasures++;
    if (m.index !== idx + 1) {
      addIssue({
        song: song.title,
        track: trackRole,
        measure: idx + 1,
        message: `Measure index mismatch: got ${m.index}, expected ${idx + 1}`,
        severity: 'error',
      });
    }

    // Group simultaneous notes by beat (rounded to 3 decimals)
    const byBeat = new Map<number, typeof m.notes>();

    m.notes.forEach((n) => {
      trackNoteCount++;
      totalNotes++;

      if (n.beat < 0 || n.beat >= beatsPerMeasure) {
        addIssue({
          song: song.title,
          track: trackRole,
          measure: m.index,
          message: `Beat ${n.beat} out of range [0, ${beatsPerMeasure})`,
          severity: 'error',
        });
      }

      if (n.duration <= 0) {
        addIssue({
          song: song.title,
          track: trackRole,
          measure: m.index,
          message: `Non-positive duration ${n.duration} at beat ${n.beat}`,
          severity: 'error',
        });
      }

      if (n.string < 1 || n.string > 6 || !Number.isInteger(n.string)) {
        addIssue({
          song: song.title,
          track: trackRole,
          measure: m.index,
          message: `Invalid string ${n.string}`,
          severity: 'error',
        });
      }

      if (n.fret < 0 || n.fret > 20 || !Number.isInteger(n.fret)) {
        addIssue({
          song: song.title,
          track: trackRole,
          measure: m.index,
          message: `Invalid fret ${n.fret}`,
          severity: 'error',
        });
      }

      if (n.fret === 0 && n.finger !== 0 && n.technique !== 'muted') {
        addIssue({
          song: song.title,
          track: trackRole,
          measure: m.index,
          message: `Open string (fret 0) has finger ${n.finger} instead of 0 at beat ${n.beat}`,
          severity: 'error',
        });
      }

      if (n.fret > 0 && (n.finger < 1 || n.finger > 4)) {
        addIssue({
          song: song.title,
          track: trackRole,
          measure: m.index,
          message: `Fretted note (fret ${n.fret}) has invalid finger ${n.finger} at beat ${n.beat}`,
          severity: 'error',
        });
      }

      if (n.slideTo !== undefined && (n.slideTo < 0 || n.slideTo > 20)) {
        addIssue({
          song: song.title,
          track: trackRole,
          measure: m.index,
          message: `Invalid slideTo fret ${n.slideTo}`,
          severity: 'error',
        });
      }

      // Sanity MIDI check
      const midi = stringFretToMidi(n.string, n.fret, song.tuning);
      if (midi < 36 || midi > 96) {
        addIssue({
          song: song.title,
          track: trackRole,
          measure: m.index,
          message: `Unexpected MIDI pitch ${midi} (s${n.string} f${n.fret})`,
          severity: 'warn',
        });
      }

      const key = Math.round(n.beat * 1000);
      const arr = byBeat.get(key) ?? [];
      arr.push(n);
      byBeat.set(key, arr);
    });

    // Check simultaneous chords/double-stops for duplicate strings or impossible stretches
    byBeat.forEach((group, beatKey) => {
      const usedStrings = new Set<number>();
      const frettedFrets: number[] = [];

      group.forEach((n) => {
        if (usedStrings.has(n.string)) {
          addIssue({
            song: song.title,
            track: trackRole,
            measure: m.index,
            message: `Duplicate simultaneous note on string ${n.string} at beat ${beatKey / 1000}`,
            severity: 'error',
          });
        }
        usedStrings.add(n.string);
        if (n.fret > 0 && n.technique !== 'muted') {
          frettedFrets.push(n.fret);
        }
      });

      if (frettedFrets.length >= 2) {
        const span = Math.max(...frettedFrets) - Math.min(...frettedFrets);
        if (span > 5) {
          addIssue({
            song: song.title,
            track: trackRole,
            measure: m.index,
            message: `Wide simultaneous fret span (${span} frets: ${frettedFrets.join(',')}) at beat ${beatKey / 1000}`,
            severity: 'error',
          });
        }
      }
    });
  });

  if (trackNoteCount < 24) {
    addIssue({
      song: song.title,
      track: trackRole,
      message: `Suspiciously few notes (${trackNoteCount}) in ${trackRole} track`,
      severity: 'warn',
    });
  }
}

ALL_SONGS.forEach((song) => {
  if (seenIds.has(song.id)) {
    addIssue({ song: song.title, message: `Duplicate song ID: ${song.id}`, severity: 'error' });
  }
  seenIds.add(song.id);

  const tuning = getTuningSpec(song.tuning);
  if (!tuning) {
    addIssue({ song: song.title, message: `Unknown tuning: ${song.tuning}`, severity: 'error' });
  }

  if (song.chords.length < 3) {
    addIssue({ song: song.title, message: `Only ${song.chords.length} chord diagrams defined`, severity: 'error' });
  }

  song.chords.forEach((ch) => {
    if (ch.frets.length !== 6 || ch.fingers.length !== 6) {
      addIssue({ song: song.title, message: `Chord ${ch.name} does not have 6 string entries`, severity: 'error' });
    }
  });

  const leadLen = song.tracks.lead.measures.length;
  const rhythmLen = song.tracks.rhythm.measures.length;
  if (leadLen !== rhythmLen) {
    addIssue({
      song: song.title,
      message: `Measure count mismatch: lead=${leadLen}, rhythm=${rhythmLen}`,
      severity: 'error',
    });
  }

  auditTrack(song, 'lead', song.tracks.lead.measures);
  auditTrack(song, 'rhythm', song.tracks.rhythm.measures);

  console.log(
    `  ✓ [${song.albumId === 'el-bueno-y-el-malo' ? 'EBYEM' : 'ETERN'} #${String(song.trackNumber).padStart(2, '0')}] ${song.title.padEnd(24)} | ${song.key.padEnd(18)} | ${String(song.bpm).padStart(3)} BPM | ${song.timeSignature[0]}/${song.timeSignature[1]} | ${song.tuning.padEnd(8)} | ${leadLen} bars | ${song.chords.length} chords`
  );
});

const errors = issues.filter((i) => i.severity === 'error');
const warns = issues.filter((i) => i.severity === 'warn');

console.log(`\nSummary: ${ALBUMS.length} albums | ${ALL_SONGS.length} songs | ${totalMeasures} track-measures | ${totalNotes} tab notes`);
console.log(`Errors: ${errors.length} | Warnings: ${warns.length}`);

if (warns.length > 0) {
  console.log('\nWarnings:');
  warns.forEach((w) => console.log(`  [WARN] ${w.song} (${w.track ?? '-'} M${w.measure ?? '-'}): ${w.message}`));
}

if (errors.length > 0) {
  console.error('\nErrors:');
  errors.forEach((e) => console.error(`  [ERR]  ${e.song} (${e.track ?? '-'} M${e.measure ?? '-'}): ${e.message}`));
  process.exit(1);
}

console.log('\nALL TAB INTEGRITY CHECKS PASSED!');
