import React, { useMemo, useState } from 'react';
import { ALBUMS, ALL_SONGS, getSongById } from './data/albums';
import type { AlbumData, SongData, TuningId } from './types/music';
import { AlbumLibrary } from './components/AlbumLibrary';
import { StudioWorkspace } from './components/StudioWorkspace';
import { TunerModal } from './components/TunerModal';

export function App() {
  const [view, setView] = useState<'library' | 'studio'>('library');
  const [selectedAlbumId, setSelectedAlbumId] = useState<AlbumData['id'] | null>(null);
  const [selectedSongId, setSelectedSongId] = useState<string | null>(null);
  const [tunerOpen, setTunerOpen] = useState(false);

  const activeSong: SongData | null = useMemo(() => {
    if (selectedSongId) {
      return getSongById(selectedSongId) ?? ALL_SONGS[0] ?? null;
    }
    return ALL_SONGS[0] ?? null;
  }, [selectedSongId]);

  const handleSelectSong = (song: SongData) => {
    setSelectedAlbumId(song.albumId);
    setSelectedSongId(song.id);
    setView('studio');
  };

  const handleBackToAlbum = () => {
    if (activeSong) {
      setSelectedAlbumId(activeSong.albumId);
    }
    setView('library');
  };

  const tunerInitialTuning: TuningId =
    view === 'studio' && activeSong ? activeSong.tuning : 'standard';

  return (
    <div className="min-h-screen bg-desert-obsidian text-desert-parchment">
      {view === 'studio' && activeSong ? (
        <StudioWorkspace
          song={activeSong}
          albums={ALBUMS}
          onBackToAlbum={handleBackToAlbum}
          onSelectSong={handleSelectSong}
          onOpenTuner={() => setTunerOpen(true)}
        />
      ) : (
        <AlbumLibrary
          albums={ALBUMS}
          selectedAlbumId={selectedAlbumId}
          onSelectAlbum={setSelectedAlbumId}
          onSelectSong={handleSelectSong}
          onOpenTuner={() => setTunerOpen(true)}
        />
      )}

      <TunerModal
        isOpen={tunerOpen}
        initialTuning={tunerInitialTuning}
        onClose={() => setTunerOpen(false)}
      />
    </div>
  );
}

export default App;
