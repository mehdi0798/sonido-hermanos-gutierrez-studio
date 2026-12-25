import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Copy,
  Download,
  FileText,
  Layers,
  Pause,
  Play,
  Radio,
  Repeat,
  RotateCcw,
  SlidersHorizontal,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  ActiveHandState,
  AlbumData,
  CameraPresetId,
  ChordDiagram as ChordDiagramData,
  FxSettings,
  LoopRange,
  SongData,
  StringNumber,
} from '../types/music';
import { audioEngine, DEFAULT_FX_SETTINGS } from '../engine/audioEngine';
import { PlaybackController } from '../engine/playbackController';
import {
  exportSongToAsciiTab,
  getSongTotalMeasures,
  getTuningSpec,
} from '../utils/musicTheory';
import { AlbumArtwork } from './AlbumArtwork';
import { ChordDiagram } from './ChordDiagram';
import { GuitarStage3D } from './GuitarStage3D';
import { TabViewer } from './TabViewer';

interface StudioWorkspaceProps {
  song: SongData;
  albums: AlbumData[];
  onBackToAlbum: () => void;
  onSelectSong: (song: SongData) => void;
  onOpenTuner: () => void;
}

function createInitialHandState(song: SongData): ActiveHandState {
  return {
    currentBeat: 0,
    currentMeasure: 1,
    currentSection: song.tracks.lead.measures[0]?.section ?? 'Intro',
    currentChord:
      song.tracks.rhythm.measures[0]?.chord ??
      song.tracks.lead.measures[0]?.chord ??
      song.chords[0]?.name ??
      song.key,
    isPlaying: false,
    handFocus: 'lead',
    pickingStyle: song.tracks.lead.pickingStyle,
    activeNotes: [],
    upcomingNotes: [],
    recentPlucks: [],
    previewChord: null,
  };
}

export const StudioWorkspace: React.FC<StudioWorkspaceProps> = ({
  song,
  albums,
  onBackToAlbum,
  onSelectSong,
  onOpenTuner,
}) => {
  const controllerRef = useRef<PlaybackController | null>(null);
  const songDropdownRef = useRef<HTMLDivElement | null>(null);
  const soundPopoverRef = useRef<HTMLDivElement | null>(null);

  const totalMeasures = useMemo(() => getSongTotalMeasures(song), [song]);
  const tuningSpec = useMemo(() => getTuningSpec(song.tuning), [song.tuning]);

  const [handState, setHandState] = useState<ActiveHandState>(() =>
    createInitialHandState(song)
  );
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('full');
  const [activeTrack, setActiveTrack] = useState<'lead' | 'rhythm'>('lead');
  const [speed, setSpeed] = useState(1.0);
  const [loop, setLoop] = useState<LoopRange>(() => ({
    enabled: false,
    startMeasure: 1,
    endMeasure: Math.min(4, totalMeasures),
  }));
  const [fx, setFx] = useState<FxSettings>(() => ({ ...DEFAULT_FX_SETTINGS }));

  // Minimal UI panels (collapsed by default for maximum 3D + Tab space)
  const [songMenuOpen, setSongMenuOpen] = useState(false);
  const [showChordStrip, setShowChordStrip] = useState(false);
  const [soundOpen, setSoundOpen] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportTrack, setExportTrack] = useState<'lead' | 'rhythm'>('lead');
  const [copiedAscii, setCopiedAscii] = useState(false);

  // Initialize PlaybackController once
  useEffect(() => {
    const controller = new PlaybackController((nextState) => {
      setHandState(nextState);
    });
    controllerRef.current = controller;
    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  // Load song whenever active song changes
  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return;

    controller.loadSong(song);
    const defaultLoop: LoopRange = {
      enabled: false,
      startMeasure: 1,
      endMeasure: Math.min(4, getSongTotalMeasures(song)),
    };
    setLoop(defaultLoop);
    controller.setLoop(defaultLoop);
    controller.setHandFocus(activeTrack);
    controller.setSpeed(speed);
    controller.setFx(fx);
    setHandState(controller.getState());
    setExportTrack(activeTrack);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song.id]);

  // Close popovers on outside click
  useEffect(() => {
    if (!songMenuOpen && !soundOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (songMenuOpen && songDropdownRef.current && !songDropdownRef.current.contains(target)) {
        setSongMenuOpen(false);
      }
      if (soundOpen && soundPopoverRef.current && !soundPopoverRef.current.contains(target)) {
        setSoundOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [songMenuOpen, soundOpen]);

  // Unified Lead / Rhythm switcher: drives BOTH Songsterr tab & 3D animated hands
  const handleTrackChange = useCallback((nextTrack: 'lead' | 'rhythm') => {
    setActiveTrack(nextTrack);
    setExportTrack(nextTrack);
    controllerRef.current?.setHandFocus(nextTrack);
  }, []);

  const handleSpeedChange = useCallback((nextSpeed: number) => {
    const clamped = Math.max(0.25, Math.min(1.25, nextSpeed));
    setSpeed(clamped);
    controllerRef.current?.setSpeed(clamped);
  }, []);

  const updateLoop = useCallback(
    (updater: (prev: LoopRange) => LoopRange) => {
      setLoop((prev) => {
        const next = updater(prev);
        const startMeasure = Math.max(1, Math.min(totalMeasures, next.startMeasure));
        const endMeasure = Math.max(startMeasure, Math.min(totalMeasures, next.endMeasure));
        const normalized: LoopRange = {
          enabled: next.enabled,
          startMeasure,
          endMeasure,
        };
        controllerRef.current?.setLoop(normalized);
        return normalized;
      });
    },
    [totalMeasures]
  );

  const updateFx = useCallback((patch: Partial<FxSettings>) => {
    setFx((prev) => {
      const next = { ...prev, ...patch };
      controllerRef.current?.setFx(next);
      return next;
    });
  }, []);

  const handleTogglePlay = useCallback(() => {
    void audioEngine.unlock();
    if (handState.previewChord) {
      controllerRef.current?.previewChord(null);
    }
    void controllerRef.current?.togglePlay();
  }, [handState.previewChord]);

  const handleRestart = useCallback(() => {
    controllerRef.current?.stop();
  }, []);

  const handleStepBeat = useCallback((delta: number) => {
    void audioEngine.unlock();
    controllerRef.current?.stepBeat(delta);
  }, []);

  // Seek directly to clicked beat on Songsterr tab (PlaybackController softly auditions when paused)
  const handleSeekBeat = useCallback((beat: number) => {
    void audioEngine.unlock();
    controllerRef.current?.seekToBeat(beat, true);
  }, []);

  const handleSeekMeasure = useCallback((measureIndex: number) => {
    controllerRef.current?.seekToMeasure(measureIndex);
  }, []);

  const handleLoopSection = useCallback(
    (startMeasure: number, endMeasure: number) => {
      const next: LoopRange = { enabled: true, startMeasure, endMeasure };
      setLoop(next);
      controllerRef.current?.setLoop(next);
      controllerRef.current?.seekToMeasure(startMeasure);
    },
    []
  );

  const handleClearLoop = useCallback(() => {
    updateLoop((prev) => ({ ...prev, enabled: false }));
  }, [updateLoop]);

  const handleChordClick = useCallback(
    (chord: ChordDiagramData) => {
      void audioEngine.unlock();
      if (handState.previewChord?.name === chord.name) {
        controllerRef.current?.previewChord(null);
      } else {
        controllerRef.current?.previewChord(chord);
      }
    },
    [handState.previewChord]
  );

  const handleFretClick = useCallback(
    (stringNum: StringNumber, fret: number) => {
      void audioEngine.unlock();
      audioEngine.playSingleFret(stringNum, fret, song.tuning);
    },
    [song.tuning]
  );

  // Clean Keyboard Shortcuts
  // Space: Play/Pause | Left/Right: Step beats | R: Restart | L: Loop | 1: Left Hand | 2: Full | 3: Right Hand
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        if (showExportModal) {
          setShowExportModal(false);
          return;
        }
        if (soundOpen) {
          setSoundOpen(false);
          return;
        }
        if (songMenuOpen) {
          setSongMenuOpen(false);
          return;
        }
        if (handState.previewChord) {
          controllerRef.current?.previewChord(null);
        }
        return;
      }

      if (showExportModal) return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStepBeat(e.shiftKey ? -1 : -0.5);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStepBeat(e.shiftKey ? 1 : 0.5);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleRestart();
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        updateLoop((prev) => ({ ...prev, enabled: !prev.enabled }));
      } else if (e.key === '1') {
        e.preventDefault();
        setCameraPreset('leftHand');
      } else if (e.key === '2') {
        e.preventDefault();
        setCameraPreset('full');
      } else if (e.key === '3') {
        e.preventDefault();
        setCameraPreset('rightHand');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showExportModal,
    soundOpen,
    songMenuOpen,
    handState.previewChord,
    handleTogglePlay,
    handleStepBeat,
    handleRestart,
    updateLoop,
  ]);

  const effectiveBpm = Math.round(song.bpm * speed);
  const asciiTabContent = useMemo(
    () => (showExportModal ? exportSongToAsciiTab(song, exportTrack) : ''),
    [showExportModal, song, exportTrack]
  );

  const handleCopyAscii = async () => {
    try {
      await navigator.clipboard.writeText(asciiTabContent);
      setCopiedAscii(true);
      window.setTimeout(() => setCopiedAscii(false), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = asciiTabContent;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedAscii(true);
      window.setTimeout(() => setCopiedAscii(false), 2000);
    }
  };

  const handleDownloadAscii = () => {
    const blob = new Blob([asciiTabContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hermanos-gutierrez-${song.id}-${exportTrack}-tab.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const anyTrackMuted = fx.leadMuted || fx.rhythmMuted;

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#121214] text-[#f4f4f5]">
      {/* ======================== CLEAN SINGLE-ROW TOP BAR ======================== */}
      <header className="shrink-0 h-14 px-3 sm:px-5 border-b border-[#27272a] bg-[#161618] flex items-center justify-between gap-3 z-30">
        {/* Left: Back to Albums + Compact Song Switcher */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              controllerRef.current?.pause();
              onBackToAlbum();
            }}
            className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1f1f23] hover:bg-[#2a2a30] border border-[#303036] text-xs font-medium text-[#d4d4d8] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Albums</span>
          </button>

          {/* Song Switcher Dropdown */}
          <div className="relative" ref={songDropdownRef}>
            <button
              type="button"
              onClick={() => setSongMenuOpen((o) => !o)}
              className="flex items-center gap-2.5 px-2 py-1 rounded-xl hover:bg-[#222226] border border-transparent hover:border-[#323238] transition-all max-w-[230px] sm:max-w-[320px]"
            >
              <AlbumArtwork
                variant={song.albumId === 'el-bueno-y-el-malo' ? 'el-bueno' : 'eternamente'}
                size="xs"
                className="scale-[0.82] -mx-1 -my-1 shrink-0"
              />
              <div className="min-w-0 text-left">
                <div className="font-display text-lg font-bold text-[#f4f4f5] truncate leading-tight">
                  {song.title}
                </div>
                <div className="text-[11px] text-[#a1a1aa] truncate leading-none mt-0.5">
                  {song.key} · {song.bpm} BPM
                  {song.tuning === 'dropD' ? ' · Drop D' : ''}
                  {song.timeSignature[0] === 3 ? ' · 3/4' : ''}
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-[#a1a1aa] shrink-0 transition-transform ${
                  songMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {songMenuOpen && (
              <div className="absolute left-0 mt-2 w-80 sm:w-96 max-h-[72vh] overflow-y-auto rounded-2xl border border-[#323238] bg-[#1a1a1e] shadow-[0_24px_64px_rgba(0,0,0,0.8)] z-50 p-2">
                {albums.map((album) => (
                  <div key={album.id} className="mb-2 last:mb-0">
                    <div className="px-2.5 py-1.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.16em] text-[#f2be6b] border-b border-[#2b2b31]">
                      <span>{album.title}</span>
                      <span className="text-[#71717a]">{album.year}</span>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      {album.songs.map((s) => {
                        const active = s.id === song.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              setSongMenuOpen(false);
                              if (!active) onSelectSong(s);
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left transition-colors ${
                              active
                                ? 'bg-[#e3873f]/15 text-[#f2be6b]'
                                : 'hover:bg-[#26262c] text-[#e4e4e7]'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono text-[10px] text-[#71717a] w-4">
                                {String(s.trackNumber).padStart(2, '0')}
                              </span>
                              <span className="text-xs font-medium truncate">{s.title}</span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10px] text-[#a1a1aa]">
                              <span>{s.key}</span>
                              {s.tuning === 'dropD' && (
                                <span className="px-1 rounded bg-[#e3873f]/20 text-[#f2be6b]">
                                  Drop D
                                </span>
                              )}
                              {active && <Check className="w-3.5 h-3.5 text-[#f2be6b]" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Center: Clean 2-Pill Track Switcher (Drives BOTH Tab & 3D Hands) */}
        <div className="inline-flex items-center p-1 rounded-xl bg-[#111113] border border-[#2c2c32] shrink-0">
          <button
            type="button"
            onClick={() => handleTrackChange('lead')}
            className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTrack === 'lead'
                ? 'bg-[#e3873f] text-[#140b06] shadow'
                : 'text-[#a1a1aa] hover:text-white'
            }`}
          >
            Lead Guitar
          </button>
          <button
            type="button"
            onClick={() => handleTrackChange('rhythm')}
            className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTrack === 'rhythm'
                ? 'bg-[#e3873f] text-[#140b06] shadow'
                : 'text-[#a1a1aa] hover:text-white'
            }`}
          >
            Rhythm Guitar
          </button>
        </div>

        {/* Right: Just 2 Clean Utility Pills (Chords + Sound & Tuner) */}
        <div className="flex items-center gap-2 shrink-0 relative" ref={soundPopoverRef}>
          <button
            type="button"
            onClick={() => setShowChordStrip((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              showChordStrip
                ? 'bg-[#e3873f]/15 border-[#e3873f]/60 text-[#f2be6b]'
                : 'bg-[#1f1f23] hover:bg-[#2a2a30] border-[#303036] text-[#d4d4d8]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Chords</span>
          </button>

          <button
            type="button"
            onClick={() => setSoundOpen((v) => !v)}
            className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              soundOpen
                ? 'bg-[#e3873f] border-[#f2be6b] text-[#140b06] font-semibold'
                : 'bg-[#1f1f23] hover:bg-[#2a2a30] border-[#303036] text-[#d4d4d8]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sound &amp; Tuner</span>
            {anyTrackMuted && !soundOpen && (
              <span className="w-2 h-2 rounded-full bg-[#e3873f]" />
            )}
          </button>

          {/* Sleek Floating Sound & Tuner Popover */}
          {soundOpen && (
            <div className="absolute right-0 top-12 w-80 rounded-2xl border border-[#323238] bg-[#1a1a1e] shadow-[0_24px_64px_rgba(0,0,0,0.85)] z-50 p-4 space-y-4">
              <div className="flex items-center justify-between border-b border-[#2a2a30] pb-2.5">
                <span className="text-xs font-semibold text-[#f4f4f5]">
                  Electric Guitar Tone &amp; Mix
                </span>
                <button
                  type="button"
                  onClick={() => updateFx({ ...DEFAULT_FX_SETTINGS })}
                  className="text-[11px] text-[#a1a1aa] hover:text-[#f2be6b] transition-colors"
                >
                  Reset
                </button>
              </div>

              {/* Vintage Desert Electric FX */}
              <div className="space-y-3">
                <SimpleSlider
                  label="Spring Reverb"
                  value={fx.reverbMix}
                  min={0}
                  max={1}
                  step={0.02}
                  display={`${Math.round(fx.reverbMix * 100)}%`}
                  onChange={(v) => updateFx({ reverbMix: v })}
                />
                <SimpleSlider
                  label="Tremolo"
                  value={fx.tremoloDepth}
                  min={0}
                  max={1}
                  step={0.02}
                  display={`${Math.round(fx.tremoloDepth * 100)}%`}
                  onChange={(v) => updateFx({ tremoloDepth: v })}
                />
                <SimpleSlider
                  label="Delay"
                  value={fx.delayMix}
                  min={0}
                  max={0.7}
                  step={0.02}
                  display={`${Math.round((fx.delayMix / 0.7) * 100)}%`}
                  onChange={(v) => updateFx({ delayMix: v })}
                />
                <SimpleSlider
                  label="Amp Tone"
                  value={fx.piezoBlend}
                  min={0}
                  max={1}
                  step={0.02}
                  display={
                    fx.piezoBlend < 0.35
                      ? 'Warm'
                      : fx.piezoBlend > 0.65
                      ? 'Bright'
                      : 'Balanced'
                  }
                  onChange={(v) => updateFx({ piezoBlend: v })}
                />
              </div>

              {/* Lead / Rhythm Mix */}
              <div className="pt-3 border-t border-[#2a2a30] space-y-2.5">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#d4d4d8]">Lead Guitar Volume</span>
                    <button
                      type="button"
                      onClick={() => updateFx({ leadMuted: !fx.leadMuted })}
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] ${
                        fx.leadMuted
                          ? 'bg-[#e06d53]/20 text-[#f59c87]'
                          : 'text-[#a1a1aa] hover:text-white'
                      }`}
                    >
                      {fx.leadMuted ? (
                        <VolumeX className="w-3.5 h-3.5" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      <span>{fx.leadMuted ? 'Muted' : `${Math.round(fx.leadVolume * 100)}%`}</span>
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1.2}
                    step={0.02}
                    value={fx.leadVolume}
                    onChange={(e) => updateFx({ leadVolume: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#d4d4d8]">Rhythm Guitar Volume</span>
                    <button
                      type="button"
                      onClick={() => updateFx({ rhythmMuted: !fx.rhythmMuted })}
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] ${
                        fx.rhythmMuted
                          ? 'bg-[#e06d53]/20 text-[#f59c87]'
                          : 'text-[#a1a1aa] hover:text-white'
                      }`}
                    >
                      {fx.rhythmMuted ? (
                        <VolumeX className="w-3.5 h-3.5" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {fx.rhythmMuted ? 'Muted' : `${Math.round(fx.rhythmVolume * 100)}%`}
                      </span>
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1.2}
                    step={0.02}
                    value={fx.rhythmVolume}
                    onChange={(e) => updateFx({ rhythmVolume: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>
              </div>

              {/* Tuner & Export Actions */}
              <div className="pt-3 border-t border-[#2a2a30] grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSoundOpen(false);
                    onOpenTuner();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#25252b] hover:bg-[#2f2f37] border border-[#3a3a42] text-xs font-medium text-[#f4f4f5] transition-colors"
                >
                  <Radio className="w-3.5 h-3.5 text-[#f2be6b]" />
                  <span>Open Tuner</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSoundOpen(false);
                    setShowExportModal(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#25252b] hover:bg-[#2f2f37] border border-[#3a3a42] text-xs font-medium text-[#f4f4f5] transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 text-[#3aa193]" />
                  <span>ASCII Tab</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* ======================== MAIN SPLIT WORKSPACE ======================== */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* UPPER STAGE (~46%): Clean 3D Vintage Electric Guitar & Interactive Hands */}
        <section className="relative flex-[46] min-h-[210px] bg-[#0e0c0a] border-b border-[#27272a] overflow-hidden">
          <GuitarStage3D
            song={song}
            handState={handState}
            cameraPreset={cameraPreset}
            onCameraPresetChange={setCameraPreset}
            showLeftHand={true}
            showRightHand={true}
            showFretboardGuides={true}
            onFretClick={handleFretClick}
          />

          {/* Only shown when user explicitly clicks a chord diagram to inspect its 3D hand shape */}
          {handState.previewChord && (
            <div className="pointer-events-auto absolute top-3 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#18181b]/92 backdrop-blur-md border border-[#e3873f]/70 shadow-lg text-xs">
              <span className="text-[#d4d4d8]">
                Chord Pose: <strong className="text-[#f2be6b]">{handState.previewChord.name}</strong>
              </span>
              <button
                type="button"
                onClick={() => controllerRef.current?.previewChord(null)}
                className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#2a2a30] hover:bg-[#3a3a42] text-[11px] text-white transition-colors"
              >
                <X className="w-3 h-3" />
                <span>Clear</span>
              </button>
            </div>
          )}
        </section>

        {/* OPTIONAL COLLAPSIBLE CHORD STRIP (Hidden by default for maximum space) */}
        {showChordStrip && song.chords.length > 0 && (
          <section className="shrink-0 border-b border-[#27272a] bg-[#141416] px-4 py-2">
            <div className="flex items-center gap-2.5 overflow-x-auto">
              <span className="text-[11px] text-[#a1a1aa] shrink-0 mr-1 hidden sm:inline">
                Click a chord to hear &amp; pose:
              </span>
              {song.chords.map((chord) => {
                const isActiveChord =
                  !handState.previewChord &&
                  handState.currentChord.toLowerCase() === chord.name.toLowerCase();
                const isPreviewing = handState.previewChord?.name === chord.name;
                return (
                  <ChordDiagram
                    key={chord.name}
                    chord={chord}
                    compact
                    isActive={isActiveChord}
                    isPreviewing={isPreviewing}
                    onClick={handleChordClick}
                  />
                );
              })}
            </div>
          </section>
        )}

        {/* LOWER STAGE (~54%): Generous Songsterr-Style Multi-Row Tab Sheet */}
        <section className="flex-[54] min-h-[220px] flex flex-col overflow-hidden">
          <TabViewer
            song={song}
            handState={handState}
            activeTrack={activeTrack}
            loop={loop}
            onSeekBeat={handleSeekBeat}
            onSeekMeasure={handleSeekMeasure}
            onLoopSection={handleLoopSection}
            onClearLoop={handleClearLoop}
          />
        </section>
      </div>

      {/* ======================== SIMPLE SONGSTERR-STYLE BOTTOM PLAYER ======================== */}
      <footer className="shrink-0 h-16 px-4 sm:px-6 border-t border-[#27272a] bg-[#161618] flex items-center justify-between gap-4 z-30">
        {/* Left: Big Play / Pause + Restart + Bar Counter */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleTogglePlay}
            title={handState.isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            className={`w-11 h-11 rounded-full flex items-center justify-center transition-all shadow-lg ${
              handState.isPlaying
                ? 'bg-[#f2be6b] text-[#140b06]'
                : 'bg-[#e3873f] hover:bg-[#ef9750] text-[#140b06]'
            }`}
          >
            {handState.isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleRestart}
            title="Restart (R)"
            className="p-2 rounded-xl bg-[#1f1f23] hover:bg-[#2a2a30] border border-[#303036] text-[#d4d4d8] hover:text-white transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <div className="font-mono text-xs text-[#d4d4d8] pl-1 whitespace-nowrap">
            <span className="text-[#f2be6b] font-bold">Bar {handState.currentMeasure}</span>
            <span className="text-[#71717a]"> / {totalMeasures}</span>
          </div>
        </div>

        {/* Center: Clean Speed Control */}
        <div className="flex items-center gap-2.5">
          <div className="hidden sm:flex items-center gap-1">
            {[0.5, 0.75, 1.0].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleSpeedChange(preset)}
                className={`px-2 py-1 rounded-md text-xs font-mono transition-colors ${
                  Math.abs(speed - preset) < 0.02
                    ? 'bg-[#e3873f] text-[#140b06] font-bold'
                    : 'text-[#a1a1aa] hover:text-white hover:bg-[#242429]'
                }`}
              >
                {Math.round(preset * 100)}%
              </button>
            ))}
          </div>

          <input
            type="range"
            min={0.25}
            max={1.25}
            step={0.05}
            value={speed}
            onChange={(e) => handleSpeedChange(Number(e.target.value))}
            className="w-24 sm:w-32 studio-slider"
            aria-label="Playback speed"
          />

          <span className="font-mono text-xs text-[#d4d4d8] w-[82px] text-right whitespace-nowrap">
            {Math.round(speed * 100)}% · {effectiveBpm}
          </span>
        </div>

        {/* Right: Clean Loop Toggle (+ Bars Only When Active) + Metronome */}
        <div className="flex items-center gap-2">
          <div
            className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-colors ${
              loop.enabled
                ? 'bg-[#122624] border-[#3aa193] text-[#83e0d2]'
                : 'bg-[#1f1f23] border-[#303036] text-[#d4d4d8] hover:bg-[#2a2a30]'
            }`}
          >
            <button
              type="button"
              onClick={() => updateLoop((prev) => ({ ...prev, enabled: !prev.enabled }))}
              title="Toggle Loop (L)"
              className="inline-flex items-center gap-1.5 text-xs font-medium"
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>Loop</span>
            </button>

            {loop.enabled && (
              <div className="flex items-center gap-1 pl-1 border-l border-[#3aa193]/40 font-mono text-xs">
                <input
                  type="number"
                  min={1}
                  max={totalMeasures}
                  value={loop.startMeasure}
                  onChange={(e) =>
                    updateLoop((prev) => ({
                      ...prev,
                      startMeasure: Number(e.target.value) || 1,
                    }))
                  }
                  className="w-11 px-1 py-0.5 rounded bg-[#0f1716] border border-[#3aa193]/50 text-center text-white focus:outline-none"
                  aria-label="Loop start bar"
                />
                <span className="text-[#71717a]">–</span>
                <input
                  type="number"
                  min={loop.startMeasure}
                  max={totalMeasures}
                  value={loop.endMeasure}
                  onChange={(e) =>
                    updateLoop((prev) => ({
                      ...prev,
                      endMeasure: Number(e.target.value) || prev.startMeasure,
                    }))
                  }
                  className="w-11 px-1 py-0.5 rounded bg-[#0f1716] border border-[#3aa193]/50 text-center text-white focus:outline-none"
                  aria-label="Loop end bar"
                />
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => updateFx({ metronomeEnabled: !fx.metronomeEnabled })}
            title="Toggle Metronome Click"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
              fx.metronomeEnabled
                ? 'bg-[#e3873f]/20 border-[#e3873f] text-[#f2be6b]'
                : 'bg-[#1f1f23] hover:bg-[#2a2a30] border-[#303036] text-[#d4d4d8]'
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Metronome</span>
          </button>
        </div>
      </footer>

      {/* ======================== ASCII TAB EXPORT MODAL ======================== */}
      {showExportModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
          onClick={() => setShowExportModal(false)}
        >
          <div
            className="w-full max-w-4xl max-h-[84vh] rounded-2xl border border-[#323238] bg-[#18181b] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[#2a2a30] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#f4f4f5] leading-none">
                  Export ASCII Tablature
                </h2>
                <p className="text-xs text-[#a1a1aa] mt-1">
                  {song.title} · {tuningSpec.name} ({tuningSpec.label})
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex p-0.5 rounded-lg bg-[#111113] border border-[#2c2c32]">
                  {(['lead', 'rhythm'] as const).map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setExportTrack(role)}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                        exportTrack === role
                          ? 'bg-[#e3873f] text-[#140b06]'
                          : 'text-[#a1a1aa] hover:text-white'
                      }`}
                    >
                      {role === 'lead' ? 'Lead Guitar' : 'Rhythm Guitar'}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowExportModal(false)}
                  className="p-1.5 rounded-lg text-[#a1a1aa] hover:text-white hover:bg-[#27272a]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-auto p-5 bg-[#111113]">
              <pre className="font-mono text-xs leading-relaxed text-[#e4e4e7] whitespace-pre">
                {asciiTabContent}
              </pre>
            </div>

            <div className="px-5 py-3 border-t border-[#2a2a30] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleCopyAscii}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#25252b] hover:bg-[#303038] text-xs font-semibold text-white transition-colors"
              >
                {copiedAscii ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#7ee3d4]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#f2be6b]" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadAscii}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#e3873f] hover:bg-[#ef9750] text-[#140b06] text-xs font-bold transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .txt</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface SimpleSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (value: number) => void;
}

const SimpleSlider: React.FC<SimpleSliderProps> = ({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-xs">
      <span className="text-[#d4d4d8]">{label}</span>
      <span className="font-mono text-[11px] text-[#f2be6b]">{display}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full studio-slider"
    />
  </div>
);
