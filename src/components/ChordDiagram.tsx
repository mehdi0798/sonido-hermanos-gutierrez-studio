import React from 'react';
import type { ChordDiagram as ChordDiagramData } from '../types/music';

interface ChordDiagramProps {
  chord: ChordDiagramData;
  isActive?: boolean;
  isPreviewing?: boolean;
  compact?: boolean;
  onClick?: (chord: ChordDiagramData) => void;
}

const FINGER_FILL: Record<number, string> = {
  0: '#c9b396',
  1: '#e3873f',
  2: '#3aa193',
  3: '#f2be6b',
  4: '#e06d53',
};

export const ChordDiagram: React.FC<ChordDiagramProps> = ({
  chord,
  isActive = false,
  isPreviewing = false,
  compact = false,
  onClick,
}) => {
  // Determine starting baseFret for the 5-fret window
  const frettedValues = chord.frets.filter((f) => f > 0);
  const minFret = frettedValues.length > 0 ? Math.min(...frettedValues) : 1;
  const maxFret = frettedValues.length > 0 ? Math.max(...frettedValues) : 1;
  const baseFret =
    chord.baseFret && chord.baseFret >= 1
      ? chord.baseFret
      : maxFret > 5
      ? minFret
      : 1;

  // SVG layout geometry
  const width = 104;
  const height = 106;
  const leftPad = 20;
  const topPad = 20;
  const stringGap = 13;
  const fretGap = 15.5;
  const numFrets = 5;
  const gridWidth = stringGap * 5;
  const gridHeight = fretGap * numFrets;

  // String index: array index 0 = string 6 (Low E, leftmost), index 5 = string 1 (High e, rightmost)
  const stringNumToX = (stringNum: number) => leftPad + (6 - stringNum) * stringGap;
  const idxToX = (idx: number) => leftPad + idx * stringGap;
  const fretToY = (fret: number) => topPad + (fret - baseFret + 0.5) * fretGap;

  const barreRelFret = chord.barre ? chord.barre.fret - baseFret + 1 : -1;
  const showBarre =
    chord.barre !== undefined && barreRelFret >= 1 && barreRelFret <= numFrets;

  const interactive = Boolean(onClick);

  return (
    <button
      type="button"
      onClick={() => onClick?.(chord)}
      title={`Click to audition ${chord.name} & pose 3D hand`}
      className={`group relative flex flex-col items-center rounded-xl border transition-all duration-200 text-left ${
        compact ? 'px-2 pt-1.5 pb-1 min-w-[84px]' : 'px-3 pt-2 pb-1.5 min-w-[108px]'
      } ${
        isPreviewing
          ? 'bg-[#2a1c13] border-[#3aa193] shadow-[0_0_18px_rgba(58,161,147,0.32)] ring-1 ring-[#3aa193]/60'
          : isActive
          ? 'bg-[#251810] border-[#e3873f] shadow-[0_0_16px_rgba(227,135,63,0.28)]'
          : 'bg-[#18110d]/95 border-[#312219] hover:border-[#e3873f]/65 hover:bg-[#221711]'
      } ${interactive ? 'cursor-pointer' : 'cursor-default'}`}
    >
      {/* Active / 3D Preview micro-indicator */}
      <div className="w-full flex items-center justify-between gap-1 mb-0.5">
        <span
          className={`font-sans font-bold tracking-tight truncate ${
            compact ? 'text-xs' : 'text-sm'
          } ${
            isPreviewing
              ? 'text-[#7ce0d2]'
              : isActive
              ? 'text-[#f2be6b]'
              : 'text-[#f4eadc]'
          }`}
        >
          {chord.name}
        </span>
        {isPreviewing ? (
          <span className="shrink-0 rounded px-1 py-0.5 text-[8px] font-mono font-bold uppercase tracking-wider bg-[#3aa193]/25 text-[#7ce0d2] border border-[#3aa193]/40">
            3D
          </span>
        ) : isActive ? (
          <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-[#e3873f] shadow-[0_0_8px_#e3873f]" />
        ) : null}
      </div>

      {/* Guitar Fretboard Chord Box SVG */}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className={compact ? 'w-[74px] h-[75px]' : 'w-[92px] h-[94px]'}
        aria-label={`${chord.name} guitar chord diagram`}
      >
        {/* Subtle dark rosewood fretboard backdrop */}
        <rect
          x={leftPad}
          y={topPad}
          width={gridWidth}
          height={gridHeight}
          rx="1.5"
          fill="#120c09"
        />

        {/* Base fret indicator when starting above fret 1 */}
        {baseFret > 1 && (
          <text
            x={leftPad - 5}
            y={topPad + fretGap * 0.68}
            textAnchor="end"
            fill="#f2be6b"
            fontSize="8.5"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="600"
          >
            {baseFret}fr
          </text>
        )}

        {/* Nut or top fret wire */}
        <line
          x1={leftPad - 1}
          y1={topPad}
          x2={leftPad + gridWidth + 1}
          y2={topPad}
          stroke={baseFret === 1 ? '#f4eadc' : '#6c5240'}
          strokeWidth={baseFret === 1 ? '3.2' : '1.1'}
          strokeLinecap="round"
        />

        {/* Horizontal fret wires */}
        {Array.from({ length: numFrets }, (_, i) => {
          const y = topPad + (i + 1) * fretGap;
          return (
            <line
              key={i}
              x1={leftPad}
              y1={y}
              x2={leftPad + gridWidth}
              y2={y}
              stroke="#4d382b"
              strokeWidth="1"
            />
          );
        })}

        {/* 6 Vertical Guitar Strings (Low E thicker -> High e thinner) */}
        {Array.from({ length: 6 }, (_, idx) => {
          const x = idxToX(idx);
          const strokeWidth = 1.45 - idx * 0.14;
          return (
            <line
              key={idx}
              x1={x}
              y1={topPad}
              x2={x}
              y2={topPad + gridHeight}
              stroke="#8c6e58"
              strokeWidth={strokeWidth}
            />
          );
        })}

        {/* Open (○) and Muted (×) Markers Above Nut */}
        {chord.frets.map((fret, idx) => {
          const x = idxToX(idx);
          const y = topPad - 8.5;
          if (fret < 0) {
            return (
              <g key={`mute-${idx}`} stroke="#8a7260" strokeWidth="1.35" strokeLinecap="round">
                <line x1={x - 3} y1={y - 3} x2={x + 3} y2={y + 3} />
                <line x1={x + 3} y1={y - 3} x2={x - 3} y2={y + 3} />
              </g>
            );
          }
          if (fret === 0) {
            return (
              <circle
                key={`open-${idx}`}
                cx={x}
                cy={y}
                r="3.4"
                fill="none"
                stroke="#f2be6b"
                strokeWidth="1.4"
              />
            );
          }
          return null;
        })}

        {/* Index Finger Barre Arc / Capsule */}
        {showBarre && chord.barre && (() => {
          const xA = stringNumToX(chord.barre.fromString);
          const xB = stringNumToX(chord.barre.toString);
          const minX = Math.min(xA, xB);
          const maxX = Math.max(xA, xB);
          const y = fretToY(chord.barre.fret);
          return (
            <g>
              <rect
                x={minX - 5.2}
                y={y - 5.2}
                width={maxX - minX + 10.4}
                height="10.4"
                rx="5.2"
                fill={FINGER_FILL[1]}
                stroke="#120c09"
                strokeWidth="0.9"
              />
              <text
                x={(minX + maxX) / 2}
                y={y + 3}
                textAnchor="middle"
                fill="#120c09"
                fontSize="7.8"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="800"
              >
                1
              </text>
            </g>
          );
        })()}

        {/* Individual Fretted Finger Dots */}
        {chord.frets.map((fret, idx) => {
          if (fret <= 0) return null;
          const relFret = fret - baseFret + 1;
          if (relFret < 1 || relFret > numFrets) return null;

          // Skip dots already covered by the barre capsule
          const stringNum = 6 - idx;
          if (showBarre && chord.barre && fret === chord.barre.fret) {
            const lowS = Math.min(chord.barre.fromString, chord.barre.toString);
            const highS = Math.max(chord.barre.fromString, chord.barre.toString);
            if (stringNum >= lowS && stringNum <= highS) {
              return null;
            }
          }

          const x = idxToX(idx);
          const y = fretToY(fret);
          const finger = chord.fingers[idx] ?? 1;
          const fill = FINGER_FILL[finger] ?? FINGER_FILL[1];

          return (
            <g key={`dot-${idx}`}>
              <circle
                cx={x}
                cy={y}
                r="5.6"
                fill={fill}
                stroke="#120c09"
                strokeWidth="0.9"
              />
              {finger > 0 && (
                <text
                  x={x}
                  y={y + 2.8}
                  textAnchor="middle"
                  fill="#120c09"
                  fontSize="7.8"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="800"
                >
                  {finger}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </button>
  );
};
