import { ALL_KANJI_CHAPTERS, KANJI_VOLUME_META } from './basicKanji';
import { MINNA_CHAPTERS } from './minna';

export type DictionarySourceType = 'minna' | 'kanji' | 'umum';

export interface DictionaryEntry {
  id: string;
  word: string;
  reading: string;
  romaji: string;
  meaning: string;
  sourceType: DictionarySourceType;
  sourceLabel: string;
  extraNote?: string;
}

/** 50 kosakata umum sehari-hari untuk memperkaya Kamus offline */
const COMMON_VOCAB: Omit<DictionaryEntry, 'id' | 'sourceType' | 'sourceLabel'>[] = [
  { word: 'おはよう', reading: 'おはよう', romaji: 'ohayou', meaning: 'Selamat pagi (akrab)' },
  { word: 'こんにちは', reading: 'こんにちは', romaji: 'konnichiwa', meaning: 'Selamat siang / Halo' },
  { word: 'こんばんは', reading: 'こんばんは', romaji: 'konbanwa', meaning: 'Selamat malam' },
  { word: 'ありがとう', reading: 'ありがとう', romaji: 'arigatou', meaning: 'Terima kasih' },
  { word: 'すみません', reading: 'すみません', romaji: 'sumimasen', meaning: 'Permisi / Maaf' },
  { word: 'ごめんなさい', reading: 'ごめんなさい', romaji: 'gomennasai', meaning: 'Maaf (lebih akrab)' },
  { word: 'おやすみなさい', reading: 'おやすみなさい', romaji: 'oyasuminasai', meaning: 'Selamat tidur / istirahat' },
  { word: '水', reading: 'みず', romaji: 'mizu', meaning: 'Air putih' },
  { word: 'お茶', reading: 'おちゃ', romaji: 'ocha', meaning: 'Teh' },
  { word: 'ご飯', reading: 'ごはん', romaji: 'gohan', meaning: 'Nasi / Makanan' },
  { word: 'パン', reading: 'ぱん', romaji: 'pan', meaning: 'Roti' },
  { word: '卵', reading: 'たまご', romaji: 'tamago', meaning: 'Telur' },
  { word: '魚', reading: 'さかな', romaji: 'sakana', meaning: 'Ikan' },
  { word: '肉', reading: 'にく', romaji: 'niku', meaning: 'Daging' },
  { word: '野菜', reading: 'やさい', romaji: 'yasai', meaning: 'Sayuran' },
  { word: '果物', reading: 'くだもの', romaji: 'kudamono', meaning: 'Buah-buahan' },
  { word: '食べる', reading: 'たべる', romaji: 'taberu', meaning: 'Makan' },
  { word: '飲む', reading: 'のむ', romaji: 'nomu', meaning: 'Minum' },
  { word: '行く', reading: 'いく', romaji: 'iku', meaning: 'Pergi' },
  { word: '来る', reading: 'くる', romaji: 'kuru', meaning: 'Datang' },
  { word: '帰る', reading: 'かえる', romaji: 'kaeru', meaning: 'Pulang' },
  { word: '見る', reading: 'みる', romaji: 'miru', meaning: 'Melihat / Menonton' },
  { word: '聞く', reading: 'きく', romaji: 'kiku', meaning: 'Mendengar / Bertanya' },
  { word: '読む', reading: 'よむ', romaji: 'yomu', meaning: 'Membaca' },
  { word: '書く', reading: 'かく', romaji: 'kaku', meaning: 'Menulis' },
  { word: '話す', reading: 'はなす', romaji: 'hanasu', meaning: 'Berbicara' },
  { word: '買う', reading: 'かう', romaji: 'kau', meaning: 'Membeli' },
  { word: '寝る', reading: 'ねる', romaji: 'neru', meaning: 'Tidur' },
  { word: '起きる', reading: 'おきる', romaji: 'okiru', meaning: 'Bangun tidur' },
  { word: '今日', reading: 'きょう', romaji: 'kyou', meaning: 'Hari ini' },
  { word: '明日', reading: 'あした', romaji: 'ashita', meaning: 'Besok' },
  { word: '昨日', reading: 'きのう', romaji: 'kinou', meaning: 'Kemarin' },
  { word: '今', reading: 'いま', romaji: 'ima', meaning: 'Sekarang' },
  { word: '朝', reading: 'あさ', romaji: 'asa', meaning: 'Pagi' },
  { word: '夜', reading: 'よる', romaji: 'yoru', meaning: 'Malam' },
  { word: '駅', reading: 'えき', romaji: 'eki', meaning: 'Stasiun kereta' },
  { word: '学校', reading: 'がっこう', romaji: 'gakkou', meaning: 'Sekolah' },
  { word: '家', reading: 'いえ', romaji: 'ie', meaning: 'Rumah' },
  { word: '部屋', reading: 'へや', romaji: 'heya', meaning: 'Kamar / Ruangan' },
  { word: '図書館', reading: 'としょかん', romaji: 'toshokan', meaning: 'Perpustakaan' },
  { word: '公園', reading: 'こうえん', romaji: 'kouen', meaning: 'Taman' },
  { word: '友達', reading: 'ともだち', romaji: 'tomodachi', meaning: 'Teman' },
  { word: '家族', reading: 'かぞく', romaji: 'kazoku', meaning: 'Keluarga' },
  { word: '天気', reading: 'てんき', romaji: 'tenki', meaning: 'Cuaca' },
  { word: '雨', reading: 'あめ', romaji: 'ame', meaning: 'Hujan' },
  { word: '大きい', reading: 'おおきい', romaji: 'ookii', meaning: 'Besar' },
  { word: '小さい', reading: 'ちいさい', romaji: 'chiisai', meaning: 'Kecil' },
  { word: '新しい', reading: 'あたらしい', romaji: 'atarashii', meaning: 'Baru' },
  { word: '美味しい', reading: 'おいしい', romaji: 'oishii', meaning: 'Enak / Lezat' },
  { word: '静か', reading: 'しずか', romaji: 'shizuka', meaning: 'Tenang / Sepi' },
];

export function buildOfflineDictionary(): DictionaryEntry[] {
  const entries: DictionaryEntry[] = [];

  // 1. Otomatis ambil seluruh kosakata dari Minna no Nihongo yang sudah terisi
  Object.values(MINNA_CHAPTERS).forEach((ch) => {
    ch.kotoba.forEach((item) => {
      entries.push({
        id: `dict-${item.id}`,
        word: item.kanji ?? item.kana,
        reading: item.kana,
        romaji: item.romaji,
        meaning: item.meaning,
        sourceType: 'minna',
        sourceLabel: `Minna no Nihongo · Bab ${ch.chapter}`,
        extraNote: item.wordType,
      });
    });
  });

  // 2. Otomatis ambil seluruh karakter dari Basic Kanji Book yang sudah terisi
  ALL_KANJI_CHAPTERS.forEach((ch) => {
    const volLabel = KANJI_VOLUME_META[ch.volume].shortLabel;
    ch.entries.forEach((k) => {
      entries.push({
        id: `dict-${k.id}`,
        word: k.character,
        reading: [...k.kunyomi, ...k.onyomi].join('・'),
        romaji: '',
        meaning: k.meaning,
        sourceType: 'kanji',
        sourceLabel: `${volLabel} · Bab ${ch.chapter}`,
        extraNote: `Onyomi: ${k.onyomi.join('・')} | Kunyomi: ${k.kunyomi.join('・')}`,
      });
    });
  });

  // 3. Tambahkan 50 kosakata umum sehari-hari
  COMMON_VOCAB.forEach((item, idx) => {
    entries.push({
      id: `dict-umum-${idx + 1}`,
      word: item.word,
      reading: item.reading,
      romaji: item.romaji,
      meaning: item.meaning,
      sourceType: 'umum',
      sourceLabel: 'Kosakata Umum',
    });
  });

  return entries;
}
