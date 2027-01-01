import type { ModuleQuizQuestion, RubySegment } from '../types';

export interface ParticleExample {
  ja: string;
  segments: RubySegment[];
  romaji: string;
  meaning: string;
}

export interface ParticleEntry {
  id: string;
  particle: string;
  romaji: string;
  shortRole: string;
  functionDetail: string;
  formula: string;
  comparison?: {
    title: string;
    note: string;
  };
  examples: ParticleExample[];
}

export const PARTIKEL_DATA: ParticleEntry[] = [
  {
    id: 'p-wa',
    particle: 'は',
    romaji: 'wa (ditulis ha)',
    shortRole: 'Penanda topik kalimat',
    functionDetail:
      'Menunjukkan topik utama yang sedang dibicarakan dalam kalimat. Walaupun ditulis dengan huruf Hiragana "は" (ha), saat berfungsi sebagai partikel wajib dibaca "wa". Juga dipakai untuk membandingkan atau mengontraskan dua hal.',
    formula: 'Topik (Kata Benda) + は + Predikat / Keterangan',
    comparison: {
      title: 'Perbedaan は (wa) vs が (ga)',
      note: 'は menekankan informasi SETELAH partikel (topik sudah diketahui bersama, misalnya: "わたしは学生です" = fokus pada "学生"). Sedangkan が menekankan subjek SEBELUM partikel (informasi baru atau menegaskan siapa/apa yang melakukan, misalnya: "だれが先生ですか" → "田中さんが先生です").',
    },
    examples: [
      {
        ja: 'わたしはインドネシア人です。',
        segments: [
          { text: '私', reading: 'わたし' },
          { text: 'はインドネシア' },
          { text: '人', reading: 'じん' },
          { text: 'です。' },
        ],
        romaji: 'Watashi wa Indoneshia-jin desu.',
        meaning: 'Saya adalah orang Indonesia.',
      },
      {
        ja: '今日は暑いですが、昨日は涼しかったです。',
        segments: [
          { text: '今日', reading: 'きょう' },
          { text: 'は' },
          { text: '暑', reading: 'あつ' },
          { text: 'いですが、' },
          { text: '昨日', reading: 'きのう' },
          { text: 'は' },
          { text: '涼', reading: 'すず' },
          { text: 'しかったです。' },
        ],
        romaji: 'Kyou wa atsui desu ga, kinou wa suzushikatta desu.',
        meaning: 'Hari ini panas, tetapi kemarin sejuk (fungsi kontras).',
      },
    ],
  },
  {
    id: 'p-ga',
    particle: 'が',
    romaji: 'ga',
    shortRole: 'Penanda subjek / fokus baru',
    functionDetail:
      'Menandai subjek gramatikal, informasi baru, keberadaan (〜があります/います), kesukaan/kemampuan (好き・上手・わかります), serta menegaskan jawaban dari kata tanya seperti だれ (siapa) atau なに (apa).',
    formula: 'Subjek + が + Kata Kerja / Kata Sifat / あります・います',
    comparison: {
      title: 'Perbedaan が (ga) vs は (wa)',
      note: 'Gunakan が bersama kata tanya sebagai subjek ("何がすきですか"), objek dari 好き/嫌い/上手/わかる, dan keberadaan benda ("部屋に猫がいます").',
    },
    examples: [
      {
        ja: '部屋の中に猫がいます。',
        segments: [
          { text: '部屋', reading: 'へや' },
          { text: 'の' },
          { text: '中', reading: 'なか' },
          { text: 'に' },
          { text: '猫', reading: 'ねこ' },
          { text: 'がいます。' },
        ],
        romaji: 'Heya no naka ni neko ga imasu.',
        meaning: 'Di dalam kamar ada kucing.',
      },
      {
        ja: 'わたしは日本の料理が好きです。',
        segments: [
          { text: '私', reading: 'わたし' },
          { text: 'は' },
          { text: '日本', reading: 'にほん' },
          { text: 'の' },
          { text: '料理', reading: 'りょうり' },
          { text: 'が' },
          { text: '好', reading: 'す' },
          { text: 'きです。' },
        ],
        romaji: 'Watashi wa Nihon no ryouri ga suki desu.',
        meaning: 'Saya suka masakan Jepang.',
      },
    ],
  },
  {
    id: 'p-wo',
    particle: 'を',
    romaji: 'o (ditulis wo)',
    shortRole: 'Penanda objek langsung',
    functionDetail:
      'Diletakkan tepat setelah kata benda yang dikenai tindakan langsung oleh kata kerja transitif (makan, minum, membaca, membeli, dll). Saat menjadi partikel, huruf を dibaca "o".',
    formula: 'Objek (Kata Benda) + を + Kata Kerja Transitif',
    examples: [
      {
        ja: '毎朝パンを食べます。',
        segments: [
          { text: '毎朝', reading: 'まいあさ' },
          { text: 'パンを' },
          { text: '食', reading: 'た' },
          { text: 'べます。' },
        ],
        romaji: 'Maiasa pan o tabemasu.',
        meaning: 'Setiap pagi saya makan roti.',
      },
      {
        ja: '図書館で本を読みます。',
        segments: [
          { text: '図書館', reading: 'としょかん' },
          { text: 'で' },
          { text: '本', reading: 'ほん' },
          { text: 'を' },
          { text: '読', reading: 'よ' },
          { text: 'みます。' },
        ],
        romaji: 'Toshokan de hon o yomimasu.',
        meaning: 'Saya membaca buku di perpustakaan.',
      },
    ],
  },
  {
    id: 'p-ni',
    particle: 'に',
    romaji: 'ni',
    shortRole: 'Waktu spesifik, lokasi ada, tujuan',
    functionDetail:
      'Memiliki beberapa fungsi inti: menandai waktu spesifik (jam, tanggal, hari), lokasi keberadaan benda/orang (〜に あります/います), tujuan titik akhir kedatangan, serta penerima suatu tindakan.',
    formula: 'Waktu Spesifik / Tempat Keberadaan / Penerima + に',
    comparison: {
      title: 'Perbedaan に (ni) vs で (de)',
      note: 'Gunakan に untuk lokasi DIAM / KEBERADAAN (tinggal, ada, duduk: "学校にいます"). Gunakan で untuk lokasi tempat suatu AKTIVITAS berlangsung ("学校で勉強します").',
    },
    examples: [
      {
        ja: '毎朝六時に起きます。',
        segments: [
          { text: '毎朝六時', reading: 'まいあさろくじ' },
          { text: 'に' },
          { text: '起', reading: 'お' },
          { text: 'きます。' },
        ],
        romaji: 'Maiasa roku-ji ni okimasu.',
        meaning: 'Setiap pagi saya bangun jam 6.',
      },
      {
        ja: '友達にプレゼントをあげます。',
        segments: [
          { text: '友達', reading: 'ともだち' },
          { text: 'にプレゼントをあげます。' },
        ],
        romaji: 'Tomodachi ni purezento o agemasu.',
        meaning: 'Saya memberi hadiah kepada teman.',
      },
    ],
  },
  {
    id: 'p-de',
    particle: 'で',
    romaji: 'de',
    shortRole: 'Lokasi aktivitas & alat/transportasi',
    functionDetail:
      'Menunjukkan tempat di mana suatu kegiatan terjadi (di), alat atau bahasa yang digunakan (dengan), maupun sarana transportasi untuk berpindah (naik).',
    formula: 'Tempat Aktivitas / Alat / Kendaraan + で + Kata Kerja',
    comparison: {
      title: 'Perbedaan で (de) vs に (ni)',
      note: 'Ingat rumusnya: "カフェでコーヒーを飲みます" (beraktivitas minum di kafe → で), sedangkan "カフェに友達がいます" (keberadaan teman di kafe → に).',
    },
    examples: [
      {
        ja: '電車で会社へ行きます。',
        segments: [
          { text: '電車', reading: 'でんしゃ' },
          { text: 'で' },
          { text: '会社', reading: 'かいしゃ' },
          { text: 'へ' },
          { text: '行', reading: 'い' },
          { text: 'きます。' },
        ],
        romaji: 'Densha de kaisha e ikimasu.',
        meaning: 'Saya pergi ke kantor naik kereta.',
      },
      {
        ja: 'はしでラーメンを食べます。',
        segments: [
          { text: 'はしでラーメンを' },
          { text: '食', reading: 'た' },
          { text: 'べます。' },
        ],
        romaji: 'Hashi de raamen o tabemasu.',
        meaning: 'Saya makan ramen dengan sumpit.',
      },
    ],
  },
  {
    id: 'p-he',
    particle: 'へ',
    romaji: 'e (ditulis he)',
    shortRole: 'Penanda arah tujuan',
    functionDetail:
      'Menunjukkan arah yang dituju bersama kata kerja perpindahan seperti 行きます (pergi), 来ます (datang), dan 帰ります (pulang). Saat menjadi partikel, huruf へ dibaca "e".',
    formula: 'Tempat Tujuan + へ + 行きます / 来ます / 帰ります',
    comparison: {
      title: 'Perbedaan へ (e) vs に (ni)',
      note: 'Untuk pergi/datang/pulang, keduanya sering bisa dipakai bergantian. へ menekankan ARAH pergerakan ("menuju ke"), sedangkan に menekankan TITIK TUJUAN akhir ("sampai di / ke").',
    },
    examples: [
      {
        ja: '来月日本へ行きます。',
        segments: [
          { text: '来月日本', reading: 'らいげつにほん' },
          { text: 'へ' },
          { text: '行', reading: 'い' },
          { text: 'きます。' },
        ],
        romaji: 'Raigetsu Nihon e ikimasu.',
        meaning: 'Bulan depan saya pergi ke Jepang.',
      },
      {
        ja: '五時にうちへ帰ります。',
        segments: [
          { text: '五時', reading: 'ごじ' },
          { text: 'にうちへ' },
          { text: '帰', reading: 'かえ' },
          { text: 'ります。' },
        ],
        romaji: 'Go-ji ni uchi e kaerimasu.',
        meaning: 'Jam 5 saya pulang ke rumah.',
      },
    ],
  },
  {
    id: 'p-to',
    particle: 'と',
    romaji: 'to',
    shortRole: 'Dan (daftar lengkap) / bersama',
    functionDetail:
      'Menghubungkan dua kata benda secara lengkap (semua disebutkan: "dan"), atau menandai orang/hewan yang diajak melakukan kegiatan bersama ("bersama").',
    formula: 'N1 + と + N2 / Orang + と + Kata Kerja',
    examples: [
      {
        ja: 'パンと卵を食べます。',
        segments: [
          { text: 'パンと' },
          { text: '卵', reading: 'たまご' },
          { text: 'を' },
          { text: '食', reading: 'た' },
          { text: 'べます。' },
        ],
        romaji: 'Pan to tamago o tabemasu.',
        meaning: 'Saya makan roti dan telur.',
      },
      {
        ja: '日曜日、友達と映画を見ます。',
        segments: [
          { text: '日曜日', reading: 'にちようび' },
          { text: '、' },
          { text: '友達', reading: 'ともだち' },
          { text: 'と' },
          { text: '映画', reading: 'えいが' },
          { text: 'を' },
          { text: '見', reading: 'み' },
          { text: 'ます。' },
        ],
        romaji: 'Nichiyoubi, tomodachi to eiga o mimasu.',
        meaning: 'Hari Minggu saya menonton film bersama teman.',
      },
    ],
  },
  {
    id: 'p-mo',
    particle: 'も',
    romaji: 'mo',
    shortRole: 'Menyatakan "juga"',
    functionDetail:
      'Menggantikan partikel は, が, atau を ketika informasi/keadaannya sama dengan pernyataan sebelumnya. Pada kalimat negatif, も bersama kata tanya berarti "tidak satu pun / sama sekali tidak".',
    formula: 'Kata Benda + も + Keterangan / Predikat',
    examples: [
      {
        ja: 'わたしは学生です。ブディさんも学生です。',
        segments: [
          { text: '私', reading: 'わたし' },
          { text: 'は' },
          { text: '学生', reading: 'がくせい' },
          { text: 'です。ブディさんも' },
          { text: '学生', reading: 'がくせい' },
          { text: 'です。' },
        ],
        romaji: 'Watashi wa gakusei desu. Budi-san mo gakusei desu.',
        meaning: 'Saya mahasiswa. Budi juga mahasiswa.',
      },
      {
        ja: 'コーヒーも紅茶も好きです。',
        segments: [
          { text: 'コーヒーも' },
          { text: '紅茶', reading: 'こうちゃ' },
          { text: 'も' },
          { text: '好', reading: 'す' },
          { text: 'きです。' },
        ],
        romaji: 'Koohii mo koucha mo suki desu.',
        meaning: 'Saya suka kopi maupun teh hitam.',
      },
    ],
  },
  {
    id: 'p-kara',
    particle: 'から',
    romaji: 'kara',
    shortRole: 'Dari (waktu/tempat) / karena',
    functionDetail:
      'Menandai titik awal waktu, tempat asal (dari), atau alasan jika diletakkan setelah kalimat (karena). Sering dipasangkan dengan まで.',
    formula: 'Titik Awal + から ／ Kalimat Alasan + から',
    comparison: {
      title: 'Perbedaan から (kara) vs まで (made)',
      note: 'から = titik mulai ("dari / sejak"), sedangkan まで = titik akhir ("sampai / hingga"). Keduanya sangat sering dipakai berpasangan: "九時から五時まで".',
    },
    examples: [
      {
        ja: 'インドネシアから来ました。',
        segments: [
          { text: 'インドネシアから' },
          { text: '来', reading: 'き' },
          { text: 'ました。' },
        ],
        romaji: 'Indoneshia kara kimashita.',
        meaning: 'Saya datang dari Indonesia.',
      },
      {
        ja: '雨ですから、タクシーで帰ります。',
        segments: [
          { text: '雨', reading: 'あめ' },
          { text: 'ですから、タクシーで' },
          { text: '帰', reading: 'かえ' },
          { text: 'ります。' },
        ],
        romaji: 'Ame desu kara, takushii de kaerimasu.',
        meaning: 'Karena hujan, saya pulang naik taksi.',
      },
    ],
  },
  {
    id: 'p-made',
    particle: 'まで',
    romaji: 'made',
    shortRole: 'Sampai / hingga (batas akhir)',
    functionDetail:
      'Menunjukkan batas akhir waktu, tempat, atau jarak suatu kegiatan berlangsung ("sampai / hingga").',
    formula: 'Batas Akhir (Waktu / Tempat) + まで',
    examples: [
      {
        ja: '銀行は九時から三時までです。',
        segments: [
          { text: '銀行', reading: 'ぎんこう' },
          { text: 'は' },
          { text: '九時', reading: 'くじ' },
          { text: 'から' },
          { text: '三時', reading: 'さんじ' },
          { text: 'までです。' },
        ],
        romaji: 'Ginkou wa ku-ji kara san-ji made desu.',
        meaning: 'Bank buka dari jam 9 sampai jam 3.',
      },
      {
        ja: 'うちから駅まで歩いて十分です。',
        segments: [
          { text: 'うちから' },
          { text: '駅', reading: 'えき' },
          { text: 'まで' },
          { text: '歩', reading: 'ある' },
          { text: 'いて' },
          { text: '十分', reading: 'じゅっぷん' },
          { text: 'です。' },
        ],
        romaji: 'Uchi kara eki made aruite juppun desu.',
        meaning: 'Dari rumah sampai stasiun 10 menit jalan kaki.',
      },
    ],
  },
  {
    id: 'p-no',
    particle: 'の',
    romaji: 'no',
    shortRole: 'Kepemilikan, afiliasi, isi',
    functionDetail:
      'Menghubungkan dua kata benda untuk menyatakan kepemilikan (buku saya), afiliasi (mahasiswa Universitas Sakura), isi/topik (majalah mobil), atau keterangan letak (atas meja).',
    formula: 'Kata Benda 1 + の + Kata Benda 2',
    examples: [
      {
        ja: 'これはわたしの辞書です。',
        segments: [
          { text: 'これは' },
          { text: '私', reading: 'わたし' },
          { text: 'の' },
          { text: '辞書', reading: 'じしょ' },
          { text: 'です。' },
        ],
        romaji: 'Kore wa watashi no jisho desu.',
        meaning: 'Ini adalah kamus saya.',
      },
      {
        ja: 'ミラーさんはIMCの社員です。',
        segments: [
          { text: 'ミラーさんはIMCの' },
          { text: '社員', reading: 'しゃいん' },
          { text: 'です。' },
        ],
        romaji: 'Miraa-san wa IMC no shain desu.',
        meaning: 'Bapak Miller adalah karyawan IMC.',
      },
    ],
  },
  {
    id: 'p-yo',
    particle: 'よ',
    romaji: 'yo',
    shortRole: 'Penegasan / memberi info baru',
    functionDetail:
      'Partikel akhir kalimat untuk menekankan suatu informasi baru yang kemungkinan belum diketahui lawan bicara (mirip kata "lho" atau "kok" yang ramah).',
    formula: 'Kalimat + よ',
    comparison: {
      title: 'Perbedaan よ (yo) vs ね (ne)',
      note: 'よ dipakai saat memberi tahu hal baru/memastikan kepada lawan bicara. ね dipakai saat meminta persetujuan atau berbagi perasaan yang sama ("ya kan?").',
    },
    examples: [
      {
        ja: 'このラーメンは美味しいですよ。',
        segments: [
          { text: 'このラーメンは' },
          { text: '美味', reading: 'おい' },
          { text: 'しいですよ。' },
        ],
        romaji: 'Kono raamen wa oishii desu yo.',
        meaning: 'Ramen ini enak lho.',
      },
      {
        ja: '明日は休みですよ。',
        segments: [
          { text: '明日', reading: 'あした' },
          { text: 'は' },
          { text: '休', reading: 'やす' },
          { text: 'みですよ。' },
        ],
        romaji: 'Ashita wa yasumi desu yo.',
        meaning: 'Besok libur lho.',
      },
    ],
  },
  {
    id: 'p-ne',
    particle: 'ね',
    romaji: 'ne',
    shortRole: 'Persetujuan / empati ("ya kan?")',
    functionDetail:
      'Partikel akhir kalimat yang dipakai untuk meminta konfirmasi, mencari persetujuan, atau mengungkapkan perasaan hangat agar percakapan akrab (seperti "ya" atau "bukan?" dalam bahasa Indonesia).',
    formula: 'Kalimat + ね',
    examples: [
      {
        ja: '今日はいい天気ですね。',
        segments: [
          { text: '今日', reading: 'きょう' },
          { text: 'はいい' },
          { text: '天気', reading: 'てんき' },
          { text: 'ですね。' },
        ],
        romaji: 'Kyou wa ii tenki desu ne.',
        meaning: 'Hari ini cuacanya bagus ya.',
      },
      {
        ja: 'ブディさんですね。',
        segments: [{ text: 'ブディさんですね。' }],
        romaji: 'Budi-san desu ne.',
        meaning: 'Anda Saudara Budi, ya kan?',
      },
    ],
  },
];

export const PARTIKEL_QUIZ: ModuleQuizQuestion[] = [
  {
    id: 'pq-1',
    prompt: 'Pilih partikel yang tepat untuk lokasi berlangsungnya aktivitas:',
    japaneseText: '図書館（　）日本語を勉強します。',
    japaneseSegments: [
      { text: '図書館', reading: 'としょかん' },
      { text: '（　）' },
      { text: '日本語', reading: 'にほんご' },
      { text: 'を' },
      { text: '勉強', reading: 'べんきょう' },
      { text: 'します。' },
    ],
    audioText: 'としょかんでにほんごをべんきょうします。',
    options: ['に', 'で', 'へ', 'と'],
    correctIndex: 1,
    explanation:
      'Gunakan で karena perpustakaan adalah lokasi berlangsungnya aktivitas belajar (勉強します).',
  },
  {
    id: 'pq-2',
    prompt: 'Pilih partikel untuk menyatakan keberadaan makhluk hidup:',
    japaneseText: '部屋の中に 猫（　）います。',
    japaneseSegments: [
      { text: '部屋', reading: 'へや' },
      { text: 'の' },
      { text: '中', reading: 'なか' },
      { text: 'に' },
      { text: '猫', reading: 'ねこ' },
      { text: '（　）います。' },
    ],
    audioText: 'へやのなかにねこがいます。',
    options: ['を', 'が', 'で', 'から'],
    correctIndex: 1,
    explanation:
      'Subjek pada kalimat keberadaan (あります / います) ditandai dengan partikel が.',
  },
  {
    id: 'pq-3',
    prompt: 'Pilih partikel yang tepat untuk menandai objek langsung:',
    japaneseText: '毎朝 コーヒー（　）飲みます。',
    japaneseSegments: [
      { text: '毎朝', reading: 'まいあさ' },
      { text: 'コーヒー（　）' },
      { text: '飲', reading: 'の' },
      { text: 'みます。' },
    ],
    audioText: 'まいあさコーヒーをのみます。',
    options: ['は', 'に', 'を', 'も'],
    correctIndex: 2,
    explanation:
      'Partikel を (dibaca "o") menandai objek langsung dari kata kerja 飲みます (minum).',
  },
  {
    id: 'pq-4',
    prompt: 'Pilih partikel yang tepat untuk waktu spesifik:',
    japaneseText: 'わたしは 六時（　）起きます。',
    japaneseSegments: [
      { text: '私', reading: 'わたし' },
      { text: 'は' },
      { text: '六時', reading: 'ろくじ' },
      { text: '（　）' },
      { text: '起', reading: 'お' },
      { text: 'きます。' },
    ],
    audioText: 'わたしはろくじにおきます。',
    options: ['で', 'に', 'を', 'まで'],
    correctIndex: 1,
    explanation:
      'Waktu spesifik seperti jam (六時) menggunakan partikel に.',
  },
  {
    id: 'pq-5',
    prompt: 'Pilih partikel pasangan batas akhir waktu:',
    japaneseText: '仕事は 九時から 五時（　）です。',
    japaneseSegments: [
      { text: '仕事', reading: 'しごと' },
      { text: 'は' },
      { text: '九時', reading: 'くじ' },
      { text: 'から' },
      { text: '五時', reading: 'ごじ' },
      { text: '（　）です。' },
    ],
    audioText: 'しごとはくじからごじまでです。',
    options: ['へ', 'まで', 'と', 'の'],
    correctIndex: 1,
    explanation:
      'Pasangan dari から (dari) untuk menunjukkan batas akhir adalah まで (sampai).',
  },
  {
    id: 'pq-6',
    prompt: 'Pilih partikel akhir kalimat untuk memberi tahu informasi baru ("lho"):',
    japaneseText: 'このパンは 美味しいです（　）。',
    japaneseSegments: [
      { text: 'このパンは' },
      { text: '美味', reading: 'おい' },
      { text: 'しいです（　）。' },
    ],
    audioText: 'このパンはおいしいですよ。',
    options: ['か', 'の', 'よ', 'を'],
    correctIndex: 2,
    explanation:
      'Partikel よ dipakai di akhir kalimat untuk menyampaikan informasi baru atau penegasan.',
  },
  {
    id: 'pq-7',
    prompt: 'Pilih partikel yang tepat untuk mengajak teman bersama-sama:',
    japaneseText: '日曜日、友達（　）公園へ行きます。',
    japaneseSegments: [
      { text: '日曜日', reading: 'にちようび' },
      { text: '、' },
      { text: '友達', reading: 'ともだち' },
      { text: '（　）' },
      { text: '公園', reading: 'こうえん' },
      { text: 'へ' },
      { text: '行', reading: 'い' },
      { text: 'きます。' },
    ],
    audioText: 'にちようび、ともだちとこうえんへいきます。',
    options: ['と', 'に', 'を', 'ね'],
    correctIndex: 0,
    explanation:
      'Partikel と berarti "bersama" ketika diletakkan setelah orang yang diajak melakukan kegiatan.',
  },
];
