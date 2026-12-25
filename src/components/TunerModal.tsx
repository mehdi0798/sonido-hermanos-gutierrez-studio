import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Mic, MicOff, Radio, Volume2, X } from 'lucide-react';
import type { StringNumber, TuningId } from '../types/music';
import { GuitarTunerEngine, type TunerReading } from '../engine/tunerEngine';
import { getTuningSpec, midiToFrequency } from '../utils/musicTheory';

interface TunerModalProps {
  isOpen: boolean;
  initialTuning: TuningId;
  onClose: () => void;
}

const EMPTY_READING: TunerReading = {
  frequency: null,
  noteName: '—',
  targetString: null,
  cents: 0,
  clarity: 0,
  isInTune: false,
};

export const TunerModal: React.FC<TunerModalProps> = ({ isOpen, initialTuning, onClose }) => {
  const tunerRef = useRef<GuitarTunerEngine | null>(null);
  const [tuning, setTuning] = useState<TuningId>(initialTuning);
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [reading, setReading] = useState<TunerReading>(EMPTY_READING);
  const [ringingString, setRingingString] = useState<StringNumber | null>(null);

  // Sync initialTuning whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setTuning(initialTuning);
      setMicError(null);
    } else {
      tunerRef.current?.stopMic();
      setMicActive(false);
      setReading(EMPTY_READING);
    }
  }, [isOpen, initialTuning]);

  // Create engine once & clean up on unmount
  useEffect(() => {
    tunerRef.current = new GuitarTunerEngine();
    return () => {
      tunerRef.current?.stopMic();
      tunerRef.current = null;
    };
  }, []);

  // Update engine tuning when user toggles Standard / Drop D
  useEffect(() => {
    tunerRef.current?.setTuning(tuning);
  }, [tuning]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const spec = getTuningSpec(tuning);
  const clampedCents = Math.max(-50, Math.min(50, reading.cents));
  const needleAngle = (clampedCents / 50) * 68; // -68deg to +68deg
  const hasSignal = reading.frequency !== null && reading.frequency > 30;

  const handleToggleMic = async () => {
    if (!tunerRef.current) return;
    setMicError(null);
    if (micActive) {
      tunerRef.current.stopMic();
      setMicActive(false);
      setReading(EMPTY_READING);
      return;
    }

    try {
      await tunerRef.current.startMic(tuning, (nextReading) => {
        setReading(nextReading);
      });
      setMicActive(true);
    } catch (err) {
      setMicActive(false);
      const message =
        err instanceof Error
          ? err.message
          : 'Microphone access was denied or no audio input device was found.';
      setMicError(
        `${message} You can still use the 6 brass reference string tones below to tune by ear.`
      );
    }
  };

  const handlePlayReference = (stringNum: StringNumber) => {
    tunerRef.current?.playReferenceString(stringNum, tuning);
    setRingingString(stringNum);
    window.setTimeout(() => {
      setRingingString((curr) => (curr === stringNum ? null : curr));
    }, 1100);
  };

  const statusGuidance = !micActive
    ? 'Click a brass peg to hear a reference string, or enable Live Mic.'
    : !hasSignal
    ? 'Listening… Pluck one open string cleanly near your microphone.'
    : reading.isInTune
    ? 'Locked In — String is perfectly in tune!'
    : reading.cents < 0
    ? 'Slightly Flat — Tighten tuning peg ↑'
    : 'Slightly Sharp — Loosen tuning peg ↓';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl rounded-3xl border border-desert-bark bg-gradient-to-b from-[#1c130e] to-[#110b08] shadow-[0_30px_80px_rgba(0,0,0,0.8)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-desert-bark/80 bg-desert-espresso/90">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-desert-amber/15 border border-desert-amber/35 text-desert-gold">
              <Radio className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-desert-parchment leading-none">
                Electric Guitar Tuner
              </h2>
              <p className="text-[11px] text-desert-sand/75 mt-0.5">
                A4 = 440 Hz · Live Pitch Detection &amp; Reference String Tones
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-desert-sand hover:text-desert-parchment hover:bg-desert-mahogany transition-colors"
            aria-label="Close tuner"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Tuning Selector + Mic Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 rounded-xl bg-desert-obsidian border border-desert-bark">
              {(['standard', 'dropD'] as TuningId[]).map((id) => {
                const t = getTuningSpec(id);
                const active = tuning === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTuning(id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                      active
                        ? id === 'dropD'
                          ? 'bg-[#c85a2b] text-desert-parchment font-bold shadow'
                          : 'bg-desert-amber text-desert-obsidian font-bold shadow'
                        : 'text-desert-sand hover:text-desert-parchment'
                    }`}
                  >
                    {t.name} ({t.label.replace(/\s+/g, '')})
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleToggleMic}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                micActive
                  ? 'bg-[#3aa193]/20 border-[#3aa193] text-[#83e0d2] shadow-[0_0_20px_rgba(58,161,147,0.3)]'
                  : 'bg-desert-amber hover:bg-[#ef974f] border-desert-gold/40 text-desert-obsidian'
              }`}
            >
              {micActive ? <Mic className="w-4 h-4 animate-pulse" /> : <MicOff className="w-4 h-4" />}
              <span>{micActive ? 'Stop Live Mic' : 'Enable Live Mic'}</span>
            </button>
          </div>

          {micError && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#c85a2b]/15 border border-[#c85a2b]/45 text-xs text-[#f5b495]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{micError}</span>
            </div>
          )}

          {/* Semicircular Vintage Brass & Turquoise Cents Meter */}
          <div
            className={`relative rounded-2xl border p-5 transition-all ${
              hasSignal && reading.isInTune
                ? 'bg-[#0e1d1b] border-[#3aa193] shadow-[0_0_32px_rgba(58,161,147,0.28)]'
                : 'bg-desert-obsidian/90 border-desert-bark/85'
            }`}
          >
            <svg viewBox="0 0 320 155" className="w-full max-w-[340px] mx-auto block overflow-visible">
              {/* Outer arc background */}
              <path
                d="M 38 135 A 122 122 0 0 1 282 135"
                fill="none"
                stroke="#2b1e16"
                strokeWidth="12"
                strokeLinecap="round"
              />
              {/* Center In-Tune Green/Turquoise Sweet Spot Arc */}
              <path
                d="M 145 14 A 122 122 0 0 1 175 14"
                fill="none"
                stroke="#3aa193"
                strokeWidth="12"
                strokeLinecap="round"
                opacity={hasSignal && reading.isInTune ? 1 : 0.45}
              />

              {/* Degree Tick Marks (-50¢ to +50¢) */}
              {[-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50].map((c) => {
                const rad = (((c / 50) * 68 - 90) * Math.PI) / 180;
                const innerR = c % 20 === 0 || c === 0 ? 98 : 104;
                const outerR = 113;
                const x1 = 160 + Math.cos(rad) * innerR;
                const y1 = 135 + Math.sin(rad) * innerR;
                const x2 = 160 + Math.cos(rad) * outerR;
                const y2 = 135 + Math.sin(rad) * outerR;
                const labelR = 86;
                const lx = 160 + Math.cos(rad) * labelR;
                const ly = 135 + Math.sin(rad) * labelR;
                return (
                  <g key={c}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={c === 0 ? '#57d4c2' : '#7a5d48'}
                      strokeWidth={c === 0 ? '2.5' : '1.3'}
                    />
                    {(c === -50 || c === 0 || c === 50) && (
                      <text
                        x={lx}
                        y={ly + 3}
                        textAnchor="middle"
                        fill={c === 0 ? '#83e0d2' : '#9c836c'}
                        fontSize="9"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {c === 0 ? '0¢' : c > 0 ? `+${c}` : `${c}`}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Animated Needle */}
              <g
                style={{
                  transform: `rotate(${hasSignal ? needleAngle : 0}deg)`,
                  transformOrigin: '160px 135px',
                  transition: 'transform 110ms ease-out',
                }}
              >
                <line
                  x1="160"
                  y1="135"
                  x2="160"
                  y2="24"
                  stroke={
                    !hasSignal ? '#523b2c' : reading.isInTune ? '#57d4c2' : '#e3873f'
                  }
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle
                  cx="160"
                  cy="24"
                  r="4"
                  fill={!hasSignal ? '#523b2c' : reading.isInTune ? '#57d4c2' : '#f2be6b'}
                />
              </g>
              {/* Brass Pivot Cap */}
              <circle cx="160" cy="135" r="8" fill="#2a1d15" stroke="#f2be6b" strokeWidth="2" />
            </svg>

            {/* Center Digital Readout */}
            <div className="mt-1 flex flex-col items-center text-center">
              <div className="flex items-baseline gap-3">
                <span
                  className={`font-display text-5xl font-bold leading-none ${
                    hasSignal && reading.isInTune
                      ? 'text-[#7ce0d2]'
                      : hasSignal
                      ? 'text-desert-gold'
                      : 'text-desert-sand/40'
                  }`}
                >
                  {hasSignal ? reading.noteName : '—'}
                </span>
                {hasSignal && reading.isInTune && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#3aa193]/25 border border-[#3aa193] text-[#83e0d2] text-xs font-mono font-bold uppercase tracking-wider">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    In Tune
                  </span>
                )}
              </div>

              <div className="mt-2 flex items-center gap-4 text-xs font-mono text-desert-sand/85">
                <span>
                  {hasSignal && reading.frequency
                    ? `${reading.frequency.toFixed(1)} Hz`
                    : '0.0 Hz'}
                </span>
                <span className="text-desert-bark">•</span>
                <span>
                  {hasSignal
                    ? `${reading.cents > 0 ? '+' : ''}${Math.round(reading.cents)} cents`
                    : '±0 cents'}
                </span>
                {hasSignal && reading.targetString && (
                  <>
                    <span className="text-desert-bark">•</span>
                    <span className="text-desert-gold font-semibold">
                      String {reading.targetString}
                    </span>
                  </>
                )}
              </div>

              <p className="mt-2 text-xs text-desert-sand/75">{statusGuidance}</p>
            </div>
          </div>

          {/* 6 Clickable Brass Tuning-Peg Reference Buttons */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-desert-sand/75">
                Reference String Tones — {spec.name} ({spec.label})
              </span>
              <span className="text-[11px] text-desert-sand/60 inline-flex items-center gap-1">
                <Volume2 className="w-3.5 h-3.5 text-desert-amber" />
                Click any peg to audition
              </span>
            </div>

            <div className="grid grid-cols-6 gap-2">
              {spec.notes.map((noteName, idx) => {
                const stringNum = (6 - idx) as StringNumber;
                const freq = midiToFrequency(spec.midi[idx]);
                const isDetected = hasSignal && reading.targetString === stringNum;
                const isRinging = ringingString === stringNum;
                const isDropDString = tuning === 'dropD' && stringNum === 6;

                return (
                  <button
                    key={stringNum}
                    type="button"
                    onClick={() => handlePlayReference(stringNum)}
                    className={`group flex flex-col items-center py-3 px-1.5 rounded-2xl border transition-all ${
                      isDetected && reading.isInTune
                        ? 'bg-[#3aa193]/25 border-[#3aa193] shadow-[0_0_18px_rgba(58,161,147,0.35)]'
                        : isRinging || isDetected
                        ? 'bg-[#e3873f]/20 border-[#f2be6b] shadow-[0_0_16px_rgba(227,135,63,0.35)]'
                        : isDropDString
                        ? 'bg-[#2a1710] border-[#c85a2b]/60 hover:border-[#f2be6b]'
                        : 'bg-desert-espresso border-desert-bark hover:border-desert-amber/70 hover:bg-desert-mahogany'
                    }`}
                  >
                    <span className="text-[10px] font-mono text-desert-sand/65">
                      Str {stringNum}
                    </span>
                    <span
                      className={`mt-1 w-9 h-9 rounded-full flex items-center justify-center font-mono font-bold text-sm border transition-transform group-hover:scale-105 ${
                        isRinging
                          ? 'bg-desert-gold text-desert-obsidian border-desert-parchment'
                          : isDropDString
                          ? 'bg-[#c85a2b]/30 text-[#f2be6b] border-[#e3873f]/60'
                          : 'bg-gradient-to-b from-[#3d2b1e] to-[#21160f] text-desert-gold border-[#f2be6b]/35'
                      }`}
                    >
                      {noteName}
                    </span>
                    <span className="mt-1.5 text-[10px] font-mono text-desert-sand/70">
                      {freq.toFixed(1)}Hz
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
