import type { KanjiChapter, KanjiVolume } from '../../types';
import { kanjiVol1Bab01 } from './vol1Bab01';
import { kanjiVol1Bab02 } from './vol1Bab02';
import { kanjiVol1Bab03 } from './vol1Bab03';
import { kanjiVol1Bab04 } from './vol1Bab04';
import { kanjiVol1Bab05 } from './vol1Bab05';
import { kanjiVol1Bab06 } from './vol1Bab06';
import { kanjiVol1Bab07 } from './vol1Bab07';
import { kanjiVol1Bab08 } from './vol1Bab08';
import { kanjiVol1Bab09 } from './vol1Bab09';
import { kanjiVol1Bab10 } from './vol1Bab10';
import { kanjiVol1Bab11 } from './vol1Bab11';
import { kanjiVol1Bab12 } from './vol1Bab12';
import { kanjiVol1Bab13 } from './vol1Bab13';
import { kanjiVol1Bab14 } from './vol1Bab14';
import { kanjiVol1Bab15 } from './vol1Bab15';
import { kanjiVol1Bab16 } from './vol1Bab16';
import { kanjiVol1Bab17 } from './vol1Bab17';
import { kanjiVol1Bab18 } from './vol1Bab18';
import { kanjiVol1Bab19 } from './vol1Bab19';
import { kanjiVol1Bab20 } from './vol1Bab20';
import { kanjiVol1Bab21 } from './vol1Bab21';
import { kanjiVol1Bab22 } from './vol1Bab22';
import { kanjiVol2Bab22 } from './vol2Bab22';
import { kanjiVol2Bab23 } from './vol2Bab23';
import { kanjiVol2Bab24 } from './vol2Bab24';
import { kanjiVol2Bab25 } from './vol2Bab25';
import { kanjiVol2Bab26 } from './vol2Bab26';
import { kanjiVol2Bab27 } from './vol2Bab27';
import { kanjiVol2Bab28 } from './vol2Bab28';
import { kanjiVol2Bab29 } from './vol2Bab29';
import { kanjiVol2Bab30 } from './vol2Bab30';
import { kanjiVol2Bab31 } from './vol2Bab31';
import { kanjiVol2Bab32 } from './vol2Bab32';
import { kanjiVol2Bab33 } from './vol2Bab33';
import { kanjiVol2Bab34 } from './vol2Bab34';
import { kanjiVol2Bab35 } from './vol2Bab35';
import { kanjiVol2Bab36 } from './vol2Bab36';
import { kanjiVol2Bab37 } from './vol2Bab37';
import { kanjiVol2Bab38 } from './vol2Bab38';
import { kanjiVol2Bab39 } from './vol2Bab39';
import { kanjiVol2Bab40 } from './vol2Bab40';
import { kanjiVol2Bab41 } from './vol2Bab41';
import { kanjiVol2Bab42 } from './vol2Bab42';
import { kanjiVol2Bab43 } from './vol2Bab43';
import { kanjiVol2Bab44 } from './vol2Bab44';
import { kanjiVol2Bab45 } from './vol2Bab45';

export const KANJI_VOLUME_META: Record<
  KanjiVolume,
  {
    label: string;
    shortLabel: string;
    subtitle: string;
    startChapter: number;
    endChapter: number;
  }
> = {
  merah: {
    label: 'Buku Merah (Vol. 1)',
    shortLabel: 'Buku Merah · Vol. 1',
    subtitle: 'Bab 1–22 · Basic Kanji Book Vol. 1',
    startChapter: 1,
    endChapter: 22,
  },
  hijau: {
    label: 'Buku Hijau (Vol. 2)',
    shortLabel: 'Buku Hijau · Vol. 2',
    subtitle: 'Bab 22–45 · Basic Kanji Book Vol. 2',
    startChapter: 22,
    endChapter: 45,
  },
};

/**
 * Registri bab Basic Kanji Book.
 * Untuk menambah bab baru (mis. Bab 3 Merah atau Bab 23 Hijau),
 * buat file baru di folder ini lalu daftarkan di objek di bawah ini.
 */
export const KANJI_CHAPTERS: Record<number, KanjiChapter> = {
  1: kanjiVol1Bab01,
  2: kanjiVol1Bab02,
  3: kanjiVol1Bab03,
  4: kanjiVol1Bab04,
  5: kanjiVol1Bab05,
  6: kanjiVol1Bab06,
  7: kanjiVol1Bab07,
  8: kanjiVol1Bab08,
  9: kanjiVol1Bab09,
  10: kanjiVol1Bab10,
  11: kanjiVol1Bab11,
  12: kanjiVol1Bab12,
  13: kanjiVol1Bab13,
  14: kanjiVol1Bab14,
  15: kanjiVol1Bab15,
  16: kanjiVol1Bab16,
  17: kanjiVol1Bab17,
  18: kanjiVol1Bab18,
  19: kanjiVol1Bab19,
  20: kanjiVol1Bab20,
  21: kanjiVol1Bab21,
  22: kanjiVol1Bab22,
};

export const KANJI_CHAPTERS_BY_VOLUME: Record<
  KanjiVolume,
  Record<number, KanjiChapter>
> = {
  merah: KANJI_CHAPTERS,
  hijau: {
    22: kanjiVol2Bab22,
    23: kanjiVol2Bab23,
    24: kanjiVol2Bab24,
    25: kanjiVol2Bab25,
    26: kanjiVol2Bab26,
    27: kanjiVol2Bab27,
    28: kanjiVol2Bab28,
    29: kanjiVol2Bab29,
    30: kanjiVol2Bab30,
    31: kanjiVol2Bab31,
    32: kanjiVol2Bab32,
    33: kanjiVol2Bab33,
    34: kanjiVol2Bab34,
    35: kanjiVol2Bab35,
    36: kanjiVol2Bab36,
    37: kanjiVol2Bab37,
    38: kanjiVol2Bab38,
    39: kanjiVol2Bab39,
    40: kanjiVol2Bab40,
    41: kanjiVol2Bab41,
    42: kanjiVol2Bab42,
    43: kanjiVol2Bab43,
    44: kanjiVol2Bab44,
    45: kanjiVol2Bab45,
  },
};

export const ALL_KANJI_CHAPTERS: KanjiChapter[] = [
  ...Object.values(KANJI_CHAPTERS_BY_VOLUME.merah),
  ...Object.values(KANJI_CHAPTERS_BY_VOLUME.hijau),
];

export interface KanjiChapterMeta {
  volume: KanjiVolume;
  chapter: number;
  title: string;
  available: boolean;
}

export function getKanjiChapterList(volume: KanjiVolume): KanjiChapterMeta[] {
  const { startChapter, endChapter } = KANJI_VOLUME_META[volume];
  const volumeMap = KANJI_CHAPTERS_BY_VOLUME[volume];
  const list: KanjiChapterMeta[] = [];
  for (let ch = startChapter; ch <= endChapter; ch++) {
    const loaded = volumeMap[ch];
    list.push({
      volume,
      chapter: ch,
      title: loaded ? loaded.title : `Bab ${ch} (Segera ditambahkan)`,
      available: Boolean(loaded),
    });
  }
  return list;
}
