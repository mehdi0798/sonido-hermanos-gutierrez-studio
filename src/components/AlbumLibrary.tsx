import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Disc3,
  Music2,
  Play,
  Radio,
  Search,
} from 'lucide-react';
import type { AlbumData, DifficultyLevel, SongData } from '../types/music';
import { getTuningSpec } from '../utils/musicTheory';
import { AlbumArtwork } from './AlbumArtwork';

interface AlbumLibraryProps {
  albums: AlbumData[];
  selectedAlbumId: AlbumData['id'] | null;
  onSelectAlbum: (albumId: AlbumData['id'] | null) => void;
  onSelectSong: (song: SongData) => void;
  onOpenTuner: () => void;
}

const DIFFICULTY_STYLES: Record<DifficultyLevel, string> = {
  Beginner: 'bg-[#3aa193]/15 text-[#7ad9ca] border-[#3aa193]/35',
  Intermediate: 'bg-[#e3873f]/15 text-[#f2be6b] border-[#e3873f]/35',
  Advanced: 'bg-[#c85a2b]/20 text-[#f29d76] border-[#c85a2b]/45',
};

export const AlbumLibrary: React.FC<AlbumLibraryProps> = ({
  albums,
  selectedAlbumId,
  onSelectAlbum,
  onSelectSong,
  onOpenTuner,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'All'>('All');

  const selectedAlbum = useMemo(
    () => albums.find((a) => a.id === selectedAlbumId) ?? null,
    [albums, selectedAlbumId]
  );

  // Locate featured quick-play signatures dynamically
  const featuredEsperanza = useMemo(() => {
    const eternamente = albums.find((a) => a.id === 'eternamente');
    return (
      eternamente?.songs.find((s) => s.title.toLowerCase().includes('esperanza')) ??
      eternamente?.songs[0] ??
      null
    );
  }, [albums]);

  const featuredElBueno = useMemo(() => {
    const elBueno = albums.find((a) => a.id === 'el-bueno-y-el-malo');
    return (
      elBueno?.songs.find((s) => s.title.toLowerCase().includes('el bueno')) ??
      elBueno?.songs[0] ??
      null
    );
  }, [albums]);

  const filteredSongs = useMemo(() => {
    if (!selectedAlbum) return [];
    const q = searchQuery.trim().toLowerCase();
    return selectedAlbum.songs.filter((song) => {
      if (difficultyFilter !== 'All' && song.difficulty !== difficultyFilter) return false;
      if (!q) return true;
      return (
        song.title.toLowerCase().includes(q) ||
        song.key.toLowerCase().includes(q) ||
        song.mood.toLowerCase().includes(q) ||
        (song.featuredArtist?.toLowerCase().includes(q) ?? false) ||
        String(song.trackNumber).includes(q)
      );
    });
  }, [selectedAlbum, searchQuery, difficultyFilter]);

  const handleOpenAlbum = (albumId: AlbumData['id'] | null) => {
    setSearchQuery('');
    setDifficultyFilter('All');
    onSelectAlbum(albumId);
  };

  return (
    <div className="min-h-screen w-full bg-desert-obsidian desert-grain text-desert-parchment flex flex-col">
      {/* Clean Minimal Brand Header */}
      <header className="sticky top-0 z-30 border-b border-desert-bark/70 bg-desert-obsidian/85 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => handleOpenAlbum(null)}
            className="flex items-center gap-3 text-left group focus:outline-none"
          >
            <div className="w-10 h-10 rounded-full overflow-hidden shadow-[0_0_20px_rgba(227,135,63,0.28)] ring-1 ring-[#f2be6b]/50 group-hover:scale-105 transition-transform bg-[#18120e] shrink-0">
              <img
                src="/covers/yt-avatar.jpg"
                alt="Hermanos Gutiérrez"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <span className="font-display text-2xl font-bold tracking-[0.14em] text-desert-parchment leading-none block">
                SONIDO
              </span>
              <span className="text-[11px] text-desert-sand/75 block mt-0.5">
                Hermanos Gutiérrez • 3D Electric Guitar Tabs
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenTuner}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-desert-mahogany/90 hover:bg-desert-bark border border-desert-gold/30 hover:border-desert-gold/60 text-xs sm:text-sm font-medium text-desert-parchment transition-all"
          >
            <Radio className="w-4 h-4 text-desert-gold" />
            <span>Tuner</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {selectedAlbum === null ? (
          /* ===================== CLEAN HOME / ALBUM SHELF VIEW ===================== */
          <div className="space-y-10">
            {/* Official Hermanos Gutiérrez Channel Hero + Quick-Play Featured Bar */}
            <section className="space-y-6">
              <div className="relative rounded-2xl overflow-hidden border border-desert-bark/80 bg-[#120d0a] shadow-2xl">
                <img
                  src="/covers/yt-banner.jpg"
                  alt="Hermanos Gutiérrez Official Band Banner"
                  className="w-full h-36 sm:h-48 object-cover object-center opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0d0907] via-[#0d0907]/45 to-transparent" />
                <div className="relative px-5 sm:px-7 pb-5 -mt-10 sm:-mt-14">
                  <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-desert-parchment leading-[1.06] drop-shadow">
                    Hermanos Gutiérrez{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#f2be6b] to-[#e3873f]">
                      Electric Guitar Studio
                    </span>
                  </h1>
                  <p className="mt-2 text-sm sm:text-base text-desert-sand/90 leading-relaxed max-w-2xl">
                    Clean Songsterr-style electric guitar tabs synchronized with a 3D vintage electric
                    guitar. Click either hand to zoom in and learn Lead or Rhythm at your own pace.
                  </p>
                </div>
              </div>

              {/* 2 One-Click Featured Songs */}
              {(featuredEsperanza || featuredElBueno) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {featuredEsperanza && (
                    <button
                      type="button"
                      onClick={() => onSelectSong(featuredEsperanza)}
                      className="group flex items-center justify-between gap-4 rounded-2xl p-4 bg-[#161a1b]/90 hover:bg-[#1c2324] border border-[#3aa193]/35 hover:border-[#3aa193]/75 transition-all text-left shadow-lg"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-16 h-16 shrink-0 rounded-lg overflow-hidden ring-1 ring-[#f2be6b]/30 shadow-lg bg-[#120d0a]">
                          <img
                            src="/covers/esperanza-single.jpg"
                            alt="Hermanos Gutiérrez — Esperanza Official Cover"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[11px] font-mono text-[#7ee3d4] block">
                            Track 1 · Eternamente
                          </span>
                          <h2 className="font-display text-2xl font-bold text-desert-parchment truncate mt-0.5">
                            {featuredEsperanza.title}
                          </h2>
                          <span className="text-xs text-desert-sand/75">
                            {featuredEsperanza.key} · {featuredEsperanza.bpm} BPM · Lead &amp; Rhythm
                          </span>
                        </div>
                      </div>

                      <span className="shrink-0 w-10 h-10 rounded-full bg-[#3aa193] group-hover:bg-[#49baaa] text-[#071513] flex items-center justify-center shadow-md transition-transform group-hover:scale-105">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </span>
                    </button>
                  )}

                  {featuredElBueno && (
                    <button
                      type="button"
                      onClick={() => onSelectSong(featuredElBueno)}
                      className="group flex items-center justify-between gap-4 rounded-2xl p-4 bg-[#1d140e]/90 hover:bg-[#261a12] border border-[#e3873f]/35 hover:border-[#e3873f]/75 transition-all text-left shadow-lg"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <AlbumArtwork variant="el-bueno" size="sm" />
                        <div className="min-w-0">
                          <span className="text-[11px] font-mono text-[#f2be6b] block">
                            Title Track · El Bueno Y El Malo
                          </span>
                          <h2 className="font-display text-2xl font-bold text-desert-parchment truncate mt-0.5">
                            {featuredElBueno.title}
                          </h2>
                          <span className="text-xs text-desert-sand/75">
                            {featuredElBueno.key} · {featuredElBueno.bpm} BPM · Lead &amp; Rhythm
                          </span>
                        </div>
                      </div>

                      <span className="shrink-0 w-10 h-10 rounded-full bg-[#e3873f] group-hover:bg-[#ef9750] text-[#140b06] flex items-center justify-center shadow-md transition-transform group-hover:scale-105">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </span>
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* Clean Visual Album Shelf */}
            <section className="space-y-4">
              <h2 className="font-display text-3xl font-bold text-desert-parchment">
                Albums
              </h2>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {albums.map((album) => (
                  <article
                    key={album.id}
                    onClick={() => handleOpenAlbum(album.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleOpenAlbum(album.id);
                      }
                    }}
                    className="group cursor-pointer rounded-3xl border border-desert-bark/85 hover:border-desert-amber/65 bg-gradient-to-b from-[#1a130e]/95 to-[#120d0a]/95 p-6 transition-all duration-300 shadow-[0_18px_46px_rgba(0,0,0,0.45)] flex flex-col sm:flex-row items-start sm:items-center gap-6"
                  >
                    <div className="shrink-0">
                      <AlbumArtwork variant={album.artworkVariant} size="lg" showVinyl />
                    </div>

                    <div className="flex-1 min-w-0 space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-mono text-desert-sand/80">
                        <span className="text-desert-gold font-semibold">{album.year}</span>
                        <span>•</span>
                        <span>{album.songs.length} Songs</span>
                        <span>•</span>
                        <span>{album.totalDuration}</span>
                      </div>

                      <h3 className="font-display text-3xl sm:text-4xl font-bold text-desert-parchment group-hover:text-desert-gold transition-colors leading-tight">
                        {album.title}
                      </h3>

                      <p className="text-xs sm:text-sm text-desert-sand/80 leading-relaxed line-clamp-3">
                        {album.description}
                      </p>

                      <div className="pt-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-desert-amber group-hover:text-desert-gold transition-colors">
                          <span>View Tracklist</span>
                          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>
        ) : (
          /* ===================== CLEAN SELECTED ALBUM TRACKLIST VIEW ===================== */
          <div className="space-y-6">
            {/* Top Navigation Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleOpenAlbum(null)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-desert-espresso hover:bg-desert-mahogany border border-desert-bark text-xs sm:text-sm font-medium text-desert-sand hover:text-desert-parchment transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>All Albums</span>
              </button>

              <div className="inline-flex items-center p-1 rounded-xl bg-desert-espresso border border-desert-bark/80">
                {albums.map((alb) => (
                  <button
                    key={alb.id}
                    type="button"
                    onClick={() => handleOpenAlbum(alb.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      alb.id === selectedAlbum.id
                        ? 'bg-desert-amber text-desert-obsidian font-bold'
                        : 'text-desert-sand hover:text-desert-parchment'
                    }`}
                  >
                    {alb.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Album Banner with Official Cover */}
            <section className="group rounded-3xl border border-desert-bark/80 bg-gradient-to-br from-[#1c130d]/95 to-[#130e0a]/95 p-6 sm:p-7 shadow-xl flex flex-col md:flex-row items-start md:items-center gap-6">
              <AlbumArtwork variant={selectedAlbum.artworkVariant} size="lg" showVinyl />

              <div className="flex-1 min-w-0">
                <div className="text-xs font-mono text-desert-gold">
                  {selectedAlbum.year} · {selectedAlbum.songs.length} Electric Guitar Tabs ·{' '}
                  {selectedAlbum.totalDuration}
                </div>
                <h1 className="font-display text-4xl sm:text-5xl font-bold text-desert-parchment mt-1 leading-none">
                  {selectedAlbum.title}
                </h1>
                <p className="text-sm text-desert-sand/85 leading-relaxed mt-3 max-w-2xl">
                  {selectedAlbum.description}
                </p>
                {selectedAlbum.songs[0] && (
                  <button
                    type="button"
                    onClick={() => onSelectSong(selectedAlbum.songs[0])}
                    className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-desert-amber hover:bg-[#ef9750] text-desert-obsidian font-bold text-sm shadow-md transition-all"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Play {selectedAlbum.songs[0].title}</span>
                  </button>
                )}
              </div>
            </section>

            {/* Simple Search & Difficulty Filter */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-desert-sand/55 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search songs..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-desert-espresso border border-desert-bark focus:border-desert-amber/70 focus:outline-none text-xs sm:text-sm text-desert-parchment placeholder:text-desert-sand/50"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setDifficultyFilter(level)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      difficultyFilter === level
                        ? 'bg-desert-amber/20 border-desert-amber text-desert-gold'
                        : 'bg-desert-espresso border-desert-bark text-desert-sand hover:text-desert-parchment'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            {/* Clean Readable Tracklist */}
            <div className="rounded-2xl border border-desert-bark/80 bg-desert-espresso/80 overflow-hidden shadow-xl">
              {filteredSongs.length === 0 ? (
                <div className="py-12 px-6 text-center">
                  <Music2 className="w-7 h-7 text-desert-sand/40 mx-auto mb-2" />
                  <p className="text-sm text-desert-sand">No tracks match your filter.</p>
                </div>
              ) : (
                <div className="divide-y divide-desert-bark/55">
                  {filteredSongs.map((song) => {
                    const tuningSpec = getTuningSpec(song.tuning);
                    const isDropD = song.tuning === 'dropD';
                    const isWaltz = song.timeSignature[0] === 3;

                    return (
                      <div
                        key={song.id}
                        onClick={() => onSelectSong(song)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectSong(song);
                          }
                        }}
                        className="group px-4 sm:px-5 py-3.5 hover:bg-desert-mahogany/75 transition-colors cursor-pointer flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          <div className="w-8 h-8 rounded-lg bg-desert-obsidian border border-desert-bark group-hover:border-desert-amber group-hover:bg-desert-amber flex items-center justify-center shrink-0 transition-all">
                            <span className="font-mono text-xs text-desert-sand group-hover:hidden">
                              {String(song.trackNumber).padStart(2, '0')}
                            </span>
                            <Play className="w-3.5 h-3.5 text-desert-obsidian fill-current hidden group-hover:block" />
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-display text-xl sm:text-2xl font-bold text-desert-parchment group-hover:text-desert-gold transition-colors leading-tight">
                                {song.title}
                              </h3>
                              {song.featuredArtist && (
                                <span className="text-xs text-desert-gold/90">
                                  feat. {song.featuredArtist}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-desert-sand/70 truncate mt-0.5">
                              {song.mood}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="hidden sm:inline-block px-2 py-0.5 rounded-md bg-desert-obsidian border border-desert-bark font-mono text-[11px] text-desert-parchment">
                            {song.key}
                          </span>
                          <span className="hidden md:inline-block px-2 py-0.5 rounded-md bg-desert-obsidian border border-desert-bark font-mono text-[11px] text-desert-sand">
                            {song.bpm} BPM
                          </span>
                          {isWaltz && (
                            <span className="px-2 py-0.5 rounded-md bg-[#3aa193]/20 border border-[#3aa193]/50 font-mono text-[11px] text-[#83e0d2]">
                              3/4
                            </span>
                          )}
                          {isDropD ? (
                            <span className="px-2 py-0.5 rounded-md bg-[#c85a2b]/25 border border-[#e3873f]/60 font-mono text-[11px] text-[#f2be6b]">
                              Drop D
                            </span>
                          ) : (
                            <span className="hidden lg:inline-block font-mono text-[11px] text-desert-sand/65">
                              {tuningSpec.name}
                            </span>
                          )}
                          <span
                            className={`hidden sm:inline-block px-2 py-0.5 rounded-md border text-[11px] font-medium ${DIFFICULTY_STYLES[song.difficulty]}`}
                          >
                            {song.difficulty}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-xs text-desert-sand/70 w-12 justify-end">
                            <Clock className="w-3 h-3" />
                            {song.durationLabel}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
