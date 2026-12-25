import type { AlbumData, SongData } from '../types/music';
import { EL_BUENO_PART_1 } from './songs/elBuenoPart1';
import { EL_BUENO_PART_2 } from './songs/elBuenoPart2';
import { ETERNAMENTE_PART_1 } from './songs/eternamentePart1';
import { ETERNAMENTE_PART_2 } from './songs/eternamentePart2';

export const ALBUMS: AlbumData[] = [
  {
    id: 'el-bueno-y-el-malo',
    title: 'El Bueno Y El Malo',
    subtitle: '2022 Studio Album • 10 Official Tracks',
    year: 2022,
    label: 'Easy Eye Sound',
    producer: 'Dan Auerbach',
    totalDuration: '33:21',
    description:
      'Recorded in Nashville with Dan Auerbach, El Bueno Y El Malo channels sun-bleached spaghetti Western horizons, brooding Ennio Morricone tension, and tender Latin bolero twin-guitar interplay.',
    accentColor: '#e3873f',
    secondaryColor: '#c85a2b',
    artworkVariant: 'el-bueno',
    songs: [...EL_BUENO_PART_1, ...EL_BUENO_PART_2],
  },
  {
    id: 'eternamente',
    title: 'Eternamente',
    subtitle: '2021 Anthology Album • 12 Tracks (feat. Esperanza)',
    year: 2021,
    label: 'Hermanos Gutiérrez / Easy Eye Sound',
    producer: 'Estevan & Alejandro Gutiérrez',
    totalDuration: '45:00',
    description:
      'Opening with the beloved signature track "Esperanza", Eternamente gathers twelve intimate desert ballads and Latin-western meditations showcasing Estevan’s hypnotic electric rhythm and Alejandro’s reverb-kissed lead lines.',
    accentColor: '#3aa193',
    secondaryColor: '#f2be6b',
    artworkVariant: 'eternamente',
    songs: [...ETERNAMENTE_PART_1, ...ETERNAMENTE_PART_2],
  },
];

export const ALL_SONGS: SongData[] = ALBUMS.flatMap((a) => a.songs);

export function getAlbumById(albumId: string): AlbumData | undefined {
  return ALBUMS.find((a) => a.id === albumId);
}

export function getSongById(songId: string): SongData | undefined {
  return ALL_SONGS.find((s) => s.id === songId);
}
