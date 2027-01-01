import type { MinnaChapter } from '../../types';
import { minnaBab01 } from './bab01';
import { minnaBab02 } from './bab02';
import { minnaBab03 } from './bab03';
import { minnaBab04 } from './bab04';
import { minnaBab05 } from './bab05';
import { minnaBab06 } from './bab06';
import { minnaBab07 } from './bab07';
import { minnaBab08 } from './bab08';
import { minnaBab09 } from './bab09';
import { minnaBab10 } from './bab10';
import { minnaBab11 } from './bab11';
import { minnaBab12 } from './bab12';
import { minnaBab13 } from './bab13';
import { minnaBab14 } from './bab14';
import { minnaBab15 } from './bab15';
import { minnaBab16 } from './bab16';
import { minnaBab17 } from './bab17';
import { minnaBab18 } from './bab18';
import { minnaBab19 } from './bab19';
import { minnaBab20 } from './bab20';
import { minnaBab21 } from './bab21';
import { minnaBab22 } from './bab22';
import { minnaBab23 } from './bab23';
import { minnaBab24 } from './bab24';
import { minnaBab25 } from './bab25';
import { minnaBab26 } from './bab26';
import { minnaBab27 } from './bab27';
import { minnaBab28 } from './bab28';
import { minnaBab29 } from './bab29';
import { minnaBab30 } from './bab30';
import { minnaBab31 } from './bab31';
import { minnaBab32 } from './bab32';
import { minnaBab33 } from './bab33';
import { minnaBab34 } from './bab34';
import { minnaBab35 } from './bab35';
import { minnaBab36 } from './bab36';
import { minnaBab37 } from './bab37';
import { minnaBab38 } from './bab38';
import { minnaBab39 } from './bab39';
import { minnaBab40 } from './bab40';
import { minnaBab41 } from './bab41';
import { minnaBab42 } from './bab42';
import { minnaBab43 } from './bab43';
import { minnaBab44 } from './bab44';
import { minnaBab45 } from './bab45';
import { minnaBab46 } from './bab46';
import { minnaBab47 } from './bab47';
import { minnaBab48 } from './bab48';
import { minnaBab49 } from './bab49';
import { minnaBab50 } from './bab50';

export const MINNA_TOTAL_CHAPTERS = 50;

/**
 * Registri lengkap seluruh 50 bab Minna no Nihongo (Bab 1–50).
 */
export const MINNA_CHAPTERS: Record<number, MinnaChapter> = {
  1: minnaBab01,
  2: minnaBab02,
  3: minnaBab03,
  4: minnaBab04,
  5: minnaBab05,
  6: minnaBab06,
  7: minnaBab07,
  8: minnaBab08,
  9: minnaBab09,
  10: minnaBab10,
  11: minnaBab11,
  12: minnaBab12,
  13: minnaBab13,
  14: minnaBab14,
  15: minnaBab15,
  16: minnaBab16,
  17: minnaBab17,
  18: minnaBab18,
  19: minnaBab19,
  20: minnaBab20,
  21: minnaBab21,
  22: minnaBab22,
  23: minnaBab23,
  24: minnaBab24,
  25: minnaBab25,
  26: minnaBab26,
  27: minnaBab27,
  28: minnaBab28,
  29: minnaBab29,
  30: minnaBab30,
  31: minnaBab31,
  32: minnaBab32,
  33: minnaBab33,
  34: minnaBab34,
  35: minnaBab35,
  36: minnaBab36,
  37: minnaBab37,
  38: minnaBab38,
  39: minnaBab39,
  40: minnaBab40,
  41: minnaBab41,
  42: minnaBab42,
  43: minnaBab43,
  44: minnaBab44,
  45: minnaBab45,
  46: minnaBab46,
  47: minnaBab47,
  48: minnaBab48,
  49: minnaBab49,
  50: minnaBab50,
};

export interface ChapterMeta {
  chapter: number;
  title: string;
  available: boolean;
}

export const MINNA_CHAPTER_LIST: ChapterMeta[] = Array.from(
  { length: MINNA_TOTAL_CHAPTERS },
  (_, i) => {
    const num = i + 1;
    const loaded = MINNA_CHAPTERS[num];
    return {
      chapter: num,
      title: loaded ? loaded.title : `Bab ${num} (Segera ditambahkan)`,
      available: Boolean(loaded),
    };
  }
);
