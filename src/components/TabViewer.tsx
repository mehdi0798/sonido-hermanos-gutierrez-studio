import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Repeat } from 'lucide-react';
import type {
  ActiveHandState,
  LoopRange,
  SongData,
  StringNumber,
  TabNote,
} from '../types/music';
import {
  getSongSections,
  getTuningSpec,
  stringFretToNoteName,
  techniqueLabel,
} from '../utils/musicTheory';

interface TabViewerProps {
  song: SongData;
  handState: ActiveHandState;
  activeTrack: 'lead' | 'rhythm';
  loop: LoopRange;
  onSeekBeat: (beat: number) => void;
  onSeekMeasure: (measureIndex: number) => void;
  onLoopSection: (startMeasure: number, endMeasure: number) => void;
  onClearLoop: () => void;
}

interface BeatColumn {
  beat: number;
  notes: TabNote[];
  effectiveDuration: number;
  stemKind: 'none' | 'half' | 'quarter' | 'eighth' | 'sixteenth';
  dotted: boolean;
  beamLevel: 0 | 1 | 2;
}

interface TieGhost {
  string: StringNumber;
  fret: number;
}

const TOP_META_H = 32;
const STRING_GAP = 14;
const STAFF_HEIGHT = STRING_GAP * 5; // 70px (strings y=32..102)
const STEM_TOP_Y = TOP_META_H + STAFF_HEIGHT + 13; // 115 (clear of string 6 digits & tie arcs)
const STEM_BOTTOM_Y = STEM_TOP_Y + 18; // 133 (primary horizontal eighth/sixteenth beam Y)
const HALF_STEM_TOP_Y = STEM_BOTTOM_Y - 11; // 122
const ROW_HEIGHT = 148; // generous 15px margin below beams/dots inside SVG viewBox
const TUNING_MARGIN_W = 28;

/**
 * Group simultaneous / rolled strum notes (within 0.14 beats) into crisp engraving columns
 * and derive Songsterr-accurate rhythmic stems, dots, and beam levels.
 */
function buildBeatColumns(notes: TabNote[], beatsPerMeasure: number): BeatColumn[] {
  if (notes.length === 0) return [];

  const sorted = [...notes].sort((a, b) => a.beat - b.beat || a.string - b.string);
  const rawGroups: Array<{ beat: number; notes: TabNote[] }> = [];

  for (const note of sorted) {
    const prev = rawGroups[rawGroups.length - 1];
    if (prev && Math.abs(note.beat - prev.beat) <= 0.14) {
      // Avoid duplicate digits on exact same string in same chord cluster
      if (!prev.notes.some((n) => n.string === note.string)) {
        prev.notes.push(note);
      }
    } else {
      rawGroups.push({ beat: note.beat, notes: [note] });
    }
  }

  return rawGroups.map((group, idx) => {
    const nextGroup = rawGroups[idx + 1];
    const stepToNext = nextGroup
      ? nextGroup.beat - group.beat
      : Math.max(0.25, beatsPerMeasure - group.beat);
    const maxNoteDur = Math.max(...group.notes.map((n) => n.duration));
    const minNoteDur = Math.min(...group.notes.map((n) => n.duration));

    // For single-voice guitar tab rhythm notation (Songsterr style), the stem reflects
    // the rhythmic slot until the next attack, capped by the chord's actual duration.
    const effectiveDuration = Math.min(
      stepToNext,
      group.notes.length > 1 ? maxNoteDur : minNoteDur
    );

    let stemKind: BeatColumn['stemKind'] = 'quarter';
    let dotted = false;
    let beamLevel: 0 | 1 | 2 = 0;

    if (effectiveDuration >= beatsPerMeasure - 0.35 && group.beat <= 0.15) {
      // Whole-bar sustained chord (no stem, just like Songsterr bars 1–7)
      stemKind = 'none';
    } else if (effectiveDuration >= 2.75) {
      stemKind = 'half';
      dotted = true;
    } else if (effectiveDuration >= 1.75) {
      stemKind = 'half';
    } else if (effectiveDuration >= 1.35) {
      stemKind = 'quarter';
      dotted = true;
    } else if (effectiveDuration >= 0.85) {
      stemKind = 'quarter';
    } else if (effectiveDuration >= 0.65) {
      stemKind = 'eighth';
      dotted = true;
      beamLevel = 1;
    } else if (effectiveDuration >= 0.38) {
      stemKind = 'eighth';
      beamLevel = 1;
    } else {
      stemKind = 'sixteenth';
      beamLevel = 2;
    }

    return {
      beat: group.beat,
      notes: group.notes,
      effectiveDuration,
      stemKind,
      dotted,
      beamLevel,
    };
  });
}

/**
 * Partition beamable columns (eighths & sixteenths) into standard music-engraving beam groups
 * (half-bar groups in 4/4, beat/bar groups in 3/4).
 */
function buildBeamGroups(columns: BeatColumn[], beatsPerMeasure: number): number[][] {
  const groups: number[][] = [];
  let current: number[] = [];

  const getMetricBucket = (beat: number): number => {
    if (beatsPerMeasure === 4) {
      return beat < 2 - 0.05 ? 0 : 1;
    }
    if (beatsPerMeasure === 3) {
      return Math.floor((beat + 0.05) / 1.5);
    }
    return Math.floor(beat + 0.05);
  };

  for (let i = 0; i < columns.length; i++) {
    const col = columns[i];
    if (col.beamLevel === 0) {
      if (current.length > 0) {
        groups.push(current);
        current = [];
      }
      continue;
    }

    if (current.length === 0) {
      current.push(i);
    } else {
      const prevCol = columns[current[current.length - 1]];
      const sameBucket = getMetricBucket(col.beat) === getMetricBucket(prevCol.beat);
      const closeEnough = col.beat - prevCol.beat <= 0.8;
      if (sameBucket && closeEnough) {
        current.push(i);
      } else {
        groups.push(current);
        current = [i];
      }
    }
  }

  if (current.length > 0) {
    groups.push(current);
  }
  return groups;
}

function formatFretLabel(note: TabNote): string {
  if (note.technique === 'muted') return 'X';
  if (note.technique === 'harmonic') return `<${note.fret}>`;
  if (note.technique === 'slideUp') {
    return note.slideTo !== undefined ? `${note.fret}/${note.slideTo}` : `${note.fret}/`;
  }
  if (note.technique === 'slideDown') {
    return note.slideTo !== undefined ? `${note.fret}\\${note.slideTo}` : `${note.fret}\\`;
  }
  if (note.technique === 'bend') return `${note.fret}b`;
  return String(note.fret);
}

export const TabViewer: React.FC<TabViewerProps> = ({
  song,
  handState,
  activeTrack,
  loop,
  onSeekBeat,
  onSeekMeasure,
  onLoopSection,
  onClearLoop,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const lastScrolledRowRef = useRef<number>(-1);
  const [sheetWidth, setSheetWidth] = useState(1040);

  // Measure available sheet width smoothly for 1:1 sharp SVG typography
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const update = () => {
      const next = Math.min(1320, Math.max(360, Math.floor(el.clientWidth - 40)));
      setSheetWidth(next);
    };
    update();

    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const track = song.tracks[activeTrack];
  const beatsPerMeasure = song.timeSignature[0];
  const beatUnit = song.timeSignature[1];
  const measures = track.measures;
  const totalMeasures = measures.length;

  const sections = useMemo(() => getSongSections(song), [song]);
  const tuningSpec = useMemo(() => getTuningSpec(song.tuning), [song.tuning]);

  // Tuning labels top-to-bottom: high e (string 1) down to low E / D (string 6)
  const stringLabels = useMemo(() => {
    const reversed = [...tuningSpec.notes].reverse();
    return reversed.map((note, idx) => ({
      stringNum: (idx + 1) as StringNumber,
      letter: idx === 0 ? note[0].toLowerCase() : note[0].toUpperCase(),
      isDropD: song.tuning === 'dropD' && idx === 5,
    }));
  }, [tuningSpec, song.tuning]);

  // Responsive bars per row: 4 measures per row on desktop (Songsterr standard), 3 tablet, 2 narrow
  const measuresPerRow = sheetWidth >= 820 ? 4 : sheetWidth >= 580 ? 3 : 2;

  // Precompute rhythmic columns & cross-bar tie ghosts for every measure
  const engravedMeasures = useMemo(() => {
    const incomingMap: TieGhost[][] = Array.from({ length: totalMeasures }, () => []);
    const outgoingSet: Array<Set<StringNumber>> = Array.from(
      { length: totalMeasures },
      () => new Set()
    );

    for (let mIdx = 0; mIdx < totalMeasures - 1; mIdx++) {
      const cur = measures[mIdx];
      const next = measures[mIdx + 1];
      if (!cur || !next) continue;

      for (const note of cur.notes) {
        const ringsPastBar = note.beat + note.duration > beatsPerMeasure + 0.15;
        if (!ringsPastBar) continue;
        const struckAtNextStart = next.notes.some(
          (nn) => nn.string === note.string && nn.beat < 0.25
        );
        if (!struckAtNextStart) {
          outgoingSet[mIdx].add(note.string);
          if (!incomingMap[mIdx + 1].some((g) => g.string === note.string)) {
            incomingMap[mIdx + 1].push({ string: note.string, fret: note.fret });
          }
        }
      }
    }

    return measures.map((measure, idx) => {
      const columns = buildBeatColumns(measure.notes, beatsPerMeasure);
      const beamGroups = buildBeamGroups(columns, beatsPerMeasure);
      const leadM = song.tracks.lead.measures[idx];
      const rhythmM = song.tracks.rhythm.measures[idx];
      return {
        measure,
        measureNum: idx + 1,
        section: measure.section || leadM?.section || rhythmM?.section,
        chord: measure.chord || rhythmM?.chord || leadM?.chord,
        columns,
        beamGroups,
        incomingTies: incomingMap[idx] ?? [],
        outgoingStrings: outgoingSet[idx] ?? new Set<StringNumber>(),
      };
    });
  }, [measures, totalMeasures, beatsPerMeasure, song.tracks.lead.measures, song.tracks.rhythm.measures]);

  // Slice measures into clean multi-row vertical page systems
  const rows = useMemo(() => {
    const out: Array<{ rowIndex: number; items: typeof engravedMeasures }> = [];
    for (let i = 0; i < engravedMeasures.length; i += measuresPerRow) {
      out.push({
        rowIndex: out.length,
        items: engravedMeasures.slice(i, i + measuresPerRow),
      });
    }
    return out;
  }, [engravedMeasures, measuresPerRow]);

  // Smoothly scroll the active 4-measure row into view only when the playhead enters a new row
  const activeRowIndex = Math.floor(
    Math.max(0, handState.currentMeasure - 1) / measuresPerRow
  );

  useEffect(() => {
    if (activeRowIndex === lastScrolledRowRef.current) return;
    lastScrolledRowRef.current = activeRowIndex;
    const rowEl = rowRefs.current[activeRowIndex];
    if (rowEl) {
      rowEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activeRowIndex]);

  // Reset scroll to top on song change
  useEffect(() => {
    lastScrolledRowRef.current = 0;
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [song.id, activeTrack]);

  const usableStaffWidth = Math.max(300, sheetWidth - TUNING_MARGIN_W - 6);
  const standardMeasureW = usableStaffWidth / measuresPerRow;

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#161618] text-[#f4f4f5] select-none">
      {/* Quiet, Clean Songsterr-Style Sheet Header */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-5 py-2 border-b border-[#27272a] bg-[#19191c]">
        {/* Left: Track identity, tempo & tuning */}
        <div className="flex items-center gap-3 min-w-0 text-xs">
          <span className="font-semibold text-[#f4f4f5] truncate">
            {activeTrack === 'lead' ? 'Lead Guitar' : 'Rhythm Guitar'}
          </span>
          <span className="text-[#52525b]">•</span>
          <span className="text-[#a1a1aa] truncate hidden sm:inline">
            {track.guitarist} ({track.pickingStyle === 'fingerstyle' ? 'Fingerstyle' : 'Pick'})
          </span>
          <span className="text-[#52525b] hidden sm:inline">•</span>
          <span className="font-mono text-[#d4d4d8] whitespace-nowrap">
            ♩ = {song.bpm}
          </span>
          <span
            className={`font-mono text-[11px] whitespace-nowrap ${
              song.tuning === 'dropD' ? 'text-[#f2be6b] font-semibold' : 'text-[#a1a1aa]'
            }`}
          >
            {tuningSpec.name} ({tuningSpec.label})
          </span>
        </div>

        {/* Right: Unobtrusive Section Jump Links */}
        <div className="flex items-center gap-1 overflow-x-auto">
          {sections.map((sec) => {
            const isCurrent =
              handState.currentMeasure >= sec.startMeasure &&
              handState.currentMeasure <= sec.endMeasure;
            const isLooped =
              loop.enabled &&
              loop.startMeasure === sec.startMeasure &&
              loop.endMeasure === sec.endMeasure;

            return (
              <div
                key={`${sec.name}-${sec.startMeasure}`}
                className={`inline-flex items-center rounded-md text-[11px] transition-colors ${
                  isLooped
                    ? 'bg-[#3aa193]/20 text-[#7ee3d4]'
                    : isCurrent
                    ? 'bg-[#2a2520] text-[#f2be6b]'
                    : 'text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-[#232327]'
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    if (e.shiftKey) {
                      if (isLooped) onClearLoop();
                      else onLoopSection(sec.startMeasure, sec.endMeasure);
                    } else {
                      onSeekMeasure(sec.startMeasure);
                    }
                  }}
                  title={`Jump to ${sec.name} (Bar ${sec.startMeasure}) • Shift+Click to loop`}
                  className="px-2 py-1 font-medium whitespace-nowrap"
                >
                  {sec.name}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isLooped) onClearLoop();
                    else onLoopSection(sec.startMeasure, sec.endMeasure);
                  }}
                  title={isLooped ? 'Stop looping section' : `Loop ${sec.name}`}
                  className={`pr-1.5 py-1 opacity-60 hover:opacity-100 ${
                    isLooped ? 'text-[#7ee3d4] opacity-100' : ''
                  }`}
                >
                  <Repeat className="w-2.5 h-2.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Vertically Scrolling Multi-Row Songsterr Tab Sheet */}
      <div
        ref={scrollContainerRef}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-5 py-5"
      >
        <div className="max-w-[1320px] mx-auto space-y-6 pb-8">
          {rows.map((row) => {
            const rowWidth = TUNING_MARGIN_W + row.items.length * standardMeasureW + 4;
            const isActiveRow = row.items.some(
              (item) => item.measureNum === handState.currentMeasure
            );

            return (
              <div
                key={row.rowIndex}
                ref={(el) => {
                  rowRefs.current[row.rowIndex] = el;
                }}
                className="w-full"
              >
                <svg
                  width={rowWidth}
                  height={ROW_HEIGHT}
                  viewBox={`0 0 ${rowWidth} ${ROW_HEIGHT}`}
                  className="block overflow-visible"
                >
                  {/* Left Tuning Margin (e B G D A E) */}
                  {stringLabels.map((st, sIdx) => {
                    const y = TOP_META_H + sIdx * STRING_GAP;
                    return (
                      <text
                        key={st.stringNum}
                        x={TUNING_MARGIN_W - 10}
                        y={y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={st.isDropD ? '#f2be6b' : '#71717a'}
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight={st.isDropD ? '700' : '500'}
                      >
                        {st.letter}
                      </text>
                    );
                  })}

                  {/* 6 Crisp Horizontal String Lines Spanning Full Row */}
                  {stringLabels.map((st, sIdx) => {
                    const y = TOP_META_H + sIdx * STRING_GAP;
                    const rowEndX = TUNING_MARGIN_W + row.items.length * standardMeasureW;
                    return (
                      <line
                        key={`wire-${st.stringNum}`}
                        x1={TUNING_MARGIN_W}
                        y1={y}
                        x2={rowEndX}
                        y2={y}
                        stroke={st.isDropD ? '#524436' : '#3b3b42'}
                        strokeWidth="1"
                      />
                    );
                  })}

                  {/* Left Opening Barline of Row */}
                  <line
                    x1={TUNING_MARGIN_W}
                    y1={TOP_META_H}
                    x2={TUNING_MARGIN_W}
                    y2={TOP_META_H + STAFF_HEIGHT}
                    stroke="#52525b"
                    strokeWidth="1.4"
                  />

                  {/* Render Each Measure in Row */}
                  {row.items.map((item, posInRow) => {
                    const xStart = TUNING_MARGIN_W + posInRow * standardMeasureW;
                    const xEnd = xStart + standardMeasureW;
                    const isFirstBarOfSong = item.measureNum === 1;
                    const isLastBarOfSong = item.measureNum === totalMeasures;
                    const isCurrentBar = item.measureNum === handState.currentMeasure;
                    const inLoop =
                      loop.enabled &&
                      item.measureNum >= loop.startMeasure &&
                      item.measureNum <= loop.endMeasure;

                    const innerLeft = xStart + (isFirstBarOfSong ? 42 : 18);
                    const innerRight = xEnd - 14;
                    const innerW = Math.max(40, innerRight - innerLeft);
                    const beatToX = (b: number) =>
                      innerLeft + (Math.max(0, Math.min(beatsPerMeasure, b)) / beatsPerMeasure) * innerW;

                    const measureBaseBeat = (item.measureNum - 1) * beatsPerMeasure;

                    // Playhead position inside this measure
                    const localPlayBeat = handState.currentBeat - measureBaseBeat;
                    const showPlayhead =
                      isCurrentBar &&
                      localPlayBeat >= -0.05 &&
                      localPlayBeat <= beatsPerMeasure + 0.05;
                    const playheadX = showPlayhead ? beatToX(localPlayBeat) : 0;

                    const handleClickMeasure = (e: React.MouseEvent<SVGRectElement>) => {
                      const svg = e.currentTarget.ownerSVGElement;
                      if (!svg) return;
                      const rect = svg.getBoundingClientRect();
                      const clickX = e.clientX - rect.left;
                      const rawBeat = ((clickX - innerLeft) / innerW) * beatsPerMeasure;
                      const clamped = Math.max(0, Math.min(beatsPerMeasure - 0.125, rawBeat));

                      // Snap cleanly to the nearest note onset column if clicking near a fret digit
                      let bestBeat = Math.round(clamped * 2) / 2;
                      let minDist = 0.28;
                      for (const col of item.columns) {
                        const d = Math.abs(col.beat - clamped);
                        if (d < minDist) {
                          minDist = d;
                          bestBeat = col.beat;
                        }
                      }
                      onSeekBeat(measureBaseBeat + bestBeat);
                    };

                    return (
                      <g key={item.measureNum}>
                        {/* Subtle Loop Shading & Top Accent */}
                        {inLoop && (
                          <>
                            <rect
                              x={xStart}
                              y={TOP_META_H}
                              width={standardMeasureW}
                              height={STAFF_HEIGHT}
                              fill="rgba(58, 161, 147, 0.065)"
                            />
                            <line
                              x1={xStart}
                              y1={TOP_META_H - 1}
                              x2={xEnd}
                              y2={TOP_META_H - 1}
                              stroke="#3aa193"
                              strokeWidth="2"
                            />
                          </>
                        )}

                        {/* Soft Current-Bar Backdrop Tint */}
                        {isCurrentBar && (
                          <rect
                            x={xStart}
                            y={TOP_META_H}
                            width={standardMeasureW}
                            height={STAFF_HEIGHT}
                            fill="rgba(227, 135, 63, 0.05)"
                          />
                        )}

                        {/* Interactive Click Target Across Entire Measure */}
                        <rect
                          x={xStart}
                          y={0}
                          width={standardMeasureW}
                          height={ROW_HEIGHT}
                          fill="transparent"
                          className="cursor-pointer"
                          onClick={handleClickMeasure}
                        />

                        {/* Subtle Measure Number Above Barline */}
                        <text
                          x={xStart + 3}
                          y={14}
                          fill={isCurrentBar ? '#f2be6b' : '#71717a'}
                          fontSize="10"
                          fontFamily="JetBrains Mono, monospace"
                          fontWeight={isCurrentBar ? '700' : '500'}
                          className="pointer-events-none"
                        >
                          {item.measureNum}
                        </text>

                        {/* Clean Section Tag (Only When Section Starts Here) */}
                        {item.section && (
                          <text
                            x={xStart + 22}
                            y={14}
                            fill="#d4d4d8"
                            fontSize="10.5"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                            fontWeight="600"
                            className="pointer-events-none"
                          >
                            {item.section}
                          </text>
                        )}

                        {/* Subtle Chord Name Above Right/Center of Measure */}
                        {item.chord && (
                          <text
                            x={xEnd - 8}
                            y={14}
                            textAnchor="end"
                            fill={isCurrentBar ? '#f2be6b' : '#a1a1aa'}
                            fontSize="11"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                            fontWeight="600"
                            className="pointer-events-none"
                          >
                            {item.chord}
                          </text>
                        )}

                        {/* Clean Big Time Signature at Bar 1 (Songsterr Signature Look!) */}
                        {isFirstBarOfSong && (
                          <g className="pointer-events-none">
                            <rect
                              x={xStart + 9}
                              y={TOP_META_H + 5}
                              width="18"
                              height={STAFF_HEIGHT - 10}
                              fill="#161618"
                            />
                            <text
                              x={xStart + 18}
                              y={TOP_META_H + STAFF_HEIGHT * 0.27}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fill="#e4e4e7"
                              fontSize="24"
                              fontFamily="Plus Jakarta Sans, sans-serif"
                              fontWeight="600"
                            >
                              {beatsPerMeasure}
                            </text>
                            <text
                              x={xStart + 18}
                              y={TOP_META_H + STAFF_HEIGHT * 0.74}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fill="#e4e4e7"
                              fontSize="24"
                              fontFamily="Plus Jakarta Sans, sans-serif"
                              fontWeight="600"
                            >
                              {beatUnit}
                            </text>
                          </g>
                        )}

                        {/* Smooth Songsterr Playhead Highlight Column */}
                        {showPlayhead && (
                          <g className="pointer-events-none">
                            <rect
                              x={Math.max(xStart, playheadX - 11)}
                              y={TOP_META_H - 2}
                              width="22"
                              height={STEM_BOTTOM_Y - TOP_META_H + 8}
                              rx="3"
                              fill="rgba(227, 135, 63, 0.16)"
                            />
                            <line
                              x1={playheadX}
                              y1={TOP_META_H - 4}
                              x2={playheadX}
                              y2={STEM_BOTTOM_Y + 5}
                              stroke="#f2be6b"
                              strokeWidth="1.8"
                            />
                          </g>
                        )}

                        {/* Incoming Cross-Bar Tied Ghost Notes (e.g. (5)) */}
                        {item.incomingTies.map((ghost) => {
                          const gx = beatToX(0);
                          const gy = TOP_META_H + (ghost.string - 1) * STRING_GAP;
                          const text = `(${ghost.fret})`;
                          const rectW = text.length * 7.2 + 4;
                          return (
                            <g key={`ghost-${ghost.string}`} className="pointer-events-none">
                              {/* Incoming curved tie arc from barline */}
                              <path
                                d={`M ${xStart} ${gy + 5} Q ${(xStart + gx) / 2} ${gy + 10} ${gx - rectW / 2 + 1} ${gy + 4}`}
                                fill="none"
                                stroke="#63636e"
                                strokeWidth="1.1"
                              />
                              <rect
                                x={gx - rectW / 2}
                                y={gy - 6.5}
                                width={rectW}
                                height="13"
                                rx="2"
                                fill="#161618"
                              />
                              <text
                                x={gx}
                                y={gy}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fill="#8e8e98"
                                fontSize="11.5"
                                fontFamily="JetBrains Mono, monospace"
                                fontWeight="500"
                              >
                                {text}
                              </text>
                            </g>
                          );
                        })}

                        {/* Rhythmic Horizontal Beams Joining Eighth & Sixteenth Stems */}
                        {item.beamGroups.map((groupIndices, gIdx) => {
                          if (groupIndices.length === 1) {
                            // Isolated eighth / sixteenth flag (Songsterr crisp hook, clamped inside barline)
                            const col = item.columns[groupIndices[0]];
                            const cx = beatToX(col.beat);
                            const flagDir = cx + 9 > xEnd - 3 ? -1 : 1;
                            return (
                              <g key={`flag-${gIdx}`} className="pointer-events-none">
                                <line
                                  x1={cx}
                                  y1={STEM_BOTTOM_Y}
                                  x2={cx + flagDir * 8}
                                  y2={STEM_BOTTOM_Y}
                                  stroke="#a1a1aa"
                                  strokeWidth="2.3"
                                />
                                {col.beamLevel === 2 && (
                                  <line
                                    x1={cx}
                                    y1={STEM_BOTTOM_Y - 4}
                                    x2={cx + flagDir * 7}
                                    y2={STEM_BOTTOM_Y - 4}
                                    stroke="#a1a1aa"
                                    strokeWidth="1.9"
                                  />
                                )}
                              </g>
                            );
                          }

                          const firstX = beatToX(item.columns[groupIndices[0]].beat);
                          const lastX = beatToX(
                            item.columns[groupIndices[groupIndices.length - 1]].beat
                          );

                          // Draw secondary beams for any sixteenth sub-runs
                          const sixteenthSegments: Array<[number, number]> = [];
                          for (let k = 0; k < groupIndices.length; k++) {
                            const c = item.columns[groupIndices[k]];
                            if (c.beamLevel === 2) {
                              const xA = beatToX(c.beat);
                              const nextIdx = groupIndices[k + 1];
                              if (
                                nextIdx !== undefined &&
                                item.columns[nextIdx].beamLevel === 2
                              ) {
                                sixteenthSegments.push([xA, beatToX(item.columns[nextIdx].beat)]);
                              } else {
                                const prevIdx = groupIndices[k - 1];
                                if (
                                  prevIdx === undefined ||
                                  item.columns[prevIdx].beamLevel < 2
                                ) {
                                  sixteenthSegments.push([xA, Math.min(lastX, xA + 8)]);
                                }
                              }
                            }
                          }

                          return (
                            <g key={`beam-${gIdx}`} className="pointer-events-none">
                              <line
                                x1={firstX - 0.6}
                                y1={STEM_BOTTOM_Y}
                                x2={lastX + 0.6}
                                y2={STEM_BOTTOM_Y}
                                stroke="#a1a1aa"
                                strokeWidth="2.4"
                              />
                              {sixteenthSegments.map(([sx1, sx2], sIdx) => (
                                <line
                                  key={sIdx}
                                  x1={sx1}
                                  y1={STEM_BOTTOM_Y - 4}
                                  x2={sx2}
                                  y2={STEM_BOTTOM_Y - 4}
                                  stroke="#a1a1aa"
                                  strokeWidth="1.9"
                                />
                              ))}
                            </g>
                          );
                        })}

                        {/* Note Columns: Rhythmic Stems + Crisp Knockout Fret Digits + Articulations */}
                        {item.columns.map((col, colIdx) => {
                          const cx = beatToX(col.beat);
                          const globalBeat = measureBaseBeat + col.beat;
                          const maxEnd =
                            globalBeat +
                            Math.max(0.22, ...col.notes.map((n) => n.duration));
                          const isColActive =
                            isActiveRow &&
                            handState.currentBeat >= globalBeat - 0.04 &&
                            handState.currentBeat < maxEnd;
                          const isColAttack =
                            isActiveRow &&
                            handState.currentBeat >= globalBeat - 0.04 &&
                            handState.currentBeat < globalBeat + 0.34;

                          const hasVibrato = col.notes.some((n) => n.technique === 'vibrato');

                          return (
                            <g key={`col-${colIdx}`}>
                              {/* Vertical Rhythmic Stem Underneath 6th String */}
                              {col.stemKind !== 'none' && (
                                <g className="pointer-events-none">
                                  <line
                                    x1={cx}
                                    y1={col.stemKind === 'half' ? HALF_STEM_TOP_Y : STEM_TOP_Y}
                                    x2={cx}
                                    y2={STEM_BOTTOM_Y}
                                    stroke={isColAttack ? '#f2be6b' : '#9ca3af'}
                                    strokeWidth="1.3"
                                  />
                                  {col.dotted && (
                                    <circle
                                      cx={cx + 5}
                                      cy={STEM_BOTTOM_Y - 1.5}
                                      r="1.6"
                                      fill={isColAttack ? '#f2be6b' : '#a1a1aa'}
                                    />
                                  )}
                                </g>
                              )}

                              {/* Subtle Vibrato Wave Above Staff */}
                              {hasVibrato && (
                                <text
                                  x={cx}
                                  y={TOP_META_H - 9}
                                  textAnchor="middle"
                                  fill="#a1a1aa"
                                  fontSize="10.5"
                                  fontFamily="JetBrains Mono, monospace"
                                  className="pointer-events-none"
                                >
                                  ~~~
                                </text>
                              )}

                              {/* Individual Fret Digits Sitting Directly ON String Lines */}
                              {col.notes.map((note, nIdx) => {
                                const ny = TOP_META_H + (note.string - 1) * STRING_GAP;
                                const label = formatFretLabel(note);
                                const boxW = Math.max(12, label.length * 7.6 + 5);
                                const pitch = stringFretToNoteName(
                                  note.string,
                                  note.fret,
                                  song.tuning
                                );

                                // Check if previous column in this measure has a note on the same string for H/P slur arc
                                const prevCol = colIdx > 0 ? item.columns[colIdx - 1] : null;
                                const prevSameString =
                                  (note.technique === 'hammerOn' ||
                                    note.technique === 'pullOff') &&
                                  prevCol?.notes.some((pn) => pn.string === note.string);
                                const prevX = prevSameString && prevCol ? beatToX(prevCol.beat) : 0;

                                // Outgoing cross-bar tie arc for notes ringing into the next bar
                                const hasOutgoingTie =
                                  item.outgoingStrings.has(note.string) &&
                                  note.beat + note.duration > beatsPerMeasure + 0.15;

                                return (
                                  <g
                                    key={`n-${nIdx}-${note.string}-${note.fret}`}
                                    className="cursor-pointer"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onSeekBeat(measureBaseBeat + col.beat);
                                    }}
                                  >
                                    <title>
                                      {`${pitch} · String ${note.string}, Fret ${note.fret} · ${techniqueLabel(
                                        note.technique
                                      )}`}
                                    </title>

                                    {/* Hammer-On / Pull-Off Slur Arc */}
                                    {prevSameString && (
                                      <g className="pointer-events-none">
                                        <path
                                          d={`M ${prevX + 4} ${ny - 6} Q ${(prevX + cx) / 2} ${ny - 13} ${cx - 4} ${ny - 6}`}
                                          fill="none"
                                          stroke="#a1a1aa"
                                          strokeWidth="1.1"
                                        />
                                        <text
                                          x={(prevX + cx) / 2}
                                          y={ny - 11}
                                          textAnchor="middle"
                                          fill="#a1a1aa"
                                          fontSize="8.5"
                                          fontFamily="Plus Jakarta Sans, sans-serif"
                                          fontWeight="700"
                                        >
                                          {note.technique === 'hammerOn' ? 'H' : 'P'}
                                        </text>
                                      </g>
                                    )}

                                    {/* Outgoing Cross-Bar Tie Curve */}
                                    {hasOutgoingTie && (
                                      <path
                                        d={`M ${cx + boxW / 2} ${ny + 4} Q ${(cx + xEnd) / 2} ${ny + 10} ${xEnd} ${ny + 5}`}
                                        fill="none"
                                        stroke="#63636e"
                                        strokeWidth="1.1"
                                        className="pointer-events-none"
                                      />
                                    )}

                                    {/* Clean Sheet-Color Background Knockout (Breaks String Line Behind Digit!) */}
                                    <rect
                                      x={cx - boxW / 2}
                                      y={ny - 6.5}
                                      width={boxW}
                                      height="13"
                                      rx="2"
                                      fill={isCurrentBar ? '#1b1816' : '#161618'}
                                    />

                                    {/* Crisp Songsterr Monospace Fret Digit */}
                                    <text
                                      x={cx}
                                      y={ny}
                                      textAnchor="middle"
                                      dominantBaseline="central"
                                      fill={
                                        isColAttack
                                          ? '#fbbf24'
                                          : isColActive
                                          ? '#f6d58e'
                                          : note.technique === 'muted'
                                          ? '#d4d4d8'
                                          : '#f4f4f5'
                                      }
                                      fontSize={isColAttack ? '13.5' : '12.5'}
                                      fontFamily="JetBrains Mono, monospace"
                                      fontWeight="700"
                                    >
                                      {label}
                                    </text>
                                  </g>
                                );
                              })}
                            </g>
                          );
                        })}

                        {/* Right Vertical Barline (Double Final Barline on Last Measure) */}
                        {isLastBarOfSong ? (
                          <g className="pointer-events-none">
                            <line
                              x1={xEnd - 4}
                              y1={TOP_META_H}
                              x2={xEnd - 4}
                              y2={TOP_META_H + STAFF_HEIGHT}
                              stroke="#71717a"
                              strokeWidth="1.1"
                            />
                            <line
                              x1={xEnd}
                              y1={TOP_META_H}
                              x2={xEnd}
                              y2={TOP_META_H + STAFF_HEIGHT}
                              stroke="#a1a1aa"
                              strokeWidth="3"
                            />
                          </g>
                        ) : (
                          <line
                            x1={xEnd}
                            y1={TOP_META_H}
                            x2={xEnd}
                            y2={TOP_META_H + STAFF_HEIGHT}
                            stroke="#52525b"
                            strokeWidth="1.25"
                            className="pointer-events-none"
                          />
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
