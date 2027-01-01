export type KanaScript = 'hiragana' | 'katakana';
export type KanaGroup = 'seion' | 'dakuon' | 'handakuon' | 'yoon';

export interface KanaChar {
  char: string;
  romaji: string;
}

export interface KanaRow {
  rowLabel: string;
  chars: (KanaChar | null)[];
}

export const HIRAGANA_DATA: Record<KanaGroup, KanaRow[]> = {
  seion: [
    {
      rowLabel: 'Vokal',
      chars: [
        { char: 'あ', romaji: 'a' },
        { char: 'い', romaji: 'i' },
        { char: 'う', romaji: 'u' },
        { char: 'え', romaji: 'e' },
        { char: 'お', romaji: 'o' },
      ],
    },
    {
      rowLabel: 'K',
      chars: [
        { char: 'か', romaji: 'ka' },
        { char: 'き', romaji: 'ki' },
        { char: 'く', romaji: 'ku' },
        { char: 'け', romaji: 'ke' },
        { char: 'こ', romaji: 'ko' },
      ],
    },
    {
      rowLabel: 'S',
      chars: [
        { char: 'さ', romaji: 'sa' },
        { char: 'し', romaji: 'shi' },
        { char: 'す', romaji: 'su' },
        { char: 'せ', romaji: 'se' },
        { char: 'そ', romaji: 'so' },
      ],
    },
    {
      rowLabel: 'T',
      chars: [
        { char: 'た', romaji: 'ta' },
        { char: 'ち', romaji: 'chi' },
        { char: 'つ', romaji: 'tsu' },
        { char: 'て', romaji: 'te' },
        { char: 'と', romaji: 'to' },
      ],
    },
    {
      rowLabel: 'N',
      chars: [
        { char: 'な', romaji: 'na' },
        { char: 'に', romaji: 'ni' },
        { char: 'ぬ', romaji: 'nu' },
        { char: 'ね', romaji: 'ne' },
        { char: 'の', romaji: 'no' },
      ],
    },
    {
      rowLabel: 'H',
      chars: [
        { char: 'は', romaji: 'ha' },
        { char: 'ひ', romaji: 'hi' },
        { char: 'ふ', romaji: 'fu' },
        { char: 'へ', romaji: 'he' },
        { char: 'ほ', romaji: 'ho' },
      ],
    },
    {
      rowLabel: 'M',
      chars: [
        { char: 'ま', romaji: 'ma' },
        { char: 'み', romaji: 'mi' },
        { char: 'む', romaji: 'mu' },
        { char: 'め', romaji: 'me' },
        { char: 'も', romaji: 'mo' },
      ],
    },
    {
      rowLabel: 'Y',
      chars: [
        { char: 'や', romaji: 'ya' },
        null,
        { char: 'ゆ', romaji: 'yu' },
        null,
        { char: 'よ', romaji: 'yo' },
      ],
    },
    {
      rowLabel: 'R',
      chars: [
        { char: 'ら', romaji: 'ra' },
        { char: 'り', romaji: 'ri' },
        { char: 'る', romaji: 'ru' },
        { char: 'れ', romaji: 're' },
        { char: 'ろ', romaji: 'ro' },
      ],
    },
    {
      rowLabel: 'W / N',
      chars: [
        { char: 'わ', romaji: 'wa' },
        null,
        null,
        null,
        { char: 'を', romaji: 'wo' },
      ],
    },
    {
      rowLabel: 'Konsonan',
      chars: [{ char: 'ん', romaji: 'n' }, null, null, null, null],
    },
  ],
  dakuon: [
    {
      rowLabel: 'G',
      chars: [
        { char: 'が', romaji: 'ga' },
        { char: 'ぎ', romaji: 'gi' },
        { char: 'ぐ', romaji: 'gu' },
        { char: 'げ', romaji: 'ge' },
        { char: 'ご', romaji: 'go' },
      ],
    },
    {
      rowLabel: 'Z',
      chars: [
        { char: 'ざ', romaji: 'za' },
        { char: 'じ', romaji: 'ji' },
        { char: 'ず', romaji: 'zu' },
        { char: 'ぜ', romaji: 'ze' },
        { char: 'ぞ', romaji: 'zo' },
      ],
    },
    {
      rowLabel: 'D',
      chars: [
        { char: 'だ', romaji: 'da' },
        { char: 'ぢ', romaji: 'ji' },
        { char: 'づ', romaji: 'zu' },
        { char: 'で', romaji: 'de' },
        { char: 'ど', romaji: 'do' },
      ],
    },
    {
      rowLabel: 'B',
      chars: [
        { char: 'ば', romaji: 'ba' },
        { char: 'び', romaji: 'bi' },
        { char: 'ぶ', romaji: 'bu' },
        { char: 'べ', romaji: 'be' },
        { char: 'ぼ', romaji: 'bo' },
      ],
    },
  ],
  handakuon: [
    {
      rowLabel: 'P',
      chars: [
        { char: 'ぱ', romaji: 'pa' },
        { char: 'ぴ', romaji: 'pi' },
        { char: 'ぷ', romaji: 'pu' },
        { char: 'ぺ', romaji: 'pe' },
        { char: 'ぽ', romaji: 'po' },
      ],
    },
  ],
  yoon: [
    {
      rowLabel: 'KY',
      chars: [
        { char: 'きゃ', romaji: 'kya' },
        { char: 'きゅ', romaji: 'kyu' },
        { char: 'きょ', romaji: 'kyo' },
      ],
    },
    {
      rowLabel: 'SH',
      chars: [
        { char: 'しゃ', romaji: 'sha' },
        { char: 'しゅ', romaji: 'shu' },
        { char: 'しょ', romaji: 'sho' },
      ],
    },
    {
      rowLabel: 'CH',
      chars: [
        { char: 'ちゃ', romaji: 'cha' },
        { char: 'ちゅ', romaji: 'chu' },
        { char: 'ちょ', romaji: 'cho' },
      ],
    },
    {
      rowLabel: 'NY',
      chars: [
        { char: 'にゃ', romaji: 'nya' },
        { char: 'にゅ', romaji: 'nyu' },
        { char: 'にょ', romaji: 'nyo' },
      ],
    },
    {
      rowLabel: 'HY',
      chars: [
        { char: 'ひゃ', romaji: 'hya' },
        { char: 'ひゅ', romaji: 'hyu' },
        { char: 'ひょ', romaji: 'hyo' },
      ],
    },
    {
      rowLabel: 'MY',
      chars: [
        { char: 'みゃ', romaji: 'mya' },
        { char: 'みゅ', romaji: 'myu' },
        { char: 'みょ', romaji: 'myo' },
      ],
    },
    {
      rowLabel: 'RY',
      chars: [
        { char: 'りゃ', romaji: 'rya' },
        { char: 'りゅ', romaji: 'ryu' },
        { char: 'りょ', romaji: 'ryo' },
      ],
    },
    {
      rowLabel: 'GY',
      chars: [
        { char: 'ぎゃ', romaji: 'gya' },
        { char: 'ぎゅ', romaji: 'gyu' },
        { char: 'ぎょ', romaji: 'gyo' },
      ],
    },
    {
      rowLabel: 'J',
      chars: [
        { char: 'じゃ', romaji: 'ja' },
        { char: 'じゅ', romaji: 'ju' },
        { char: 'じょ', romaji: 'jo' },
      ],
    },
    {
      rowLabel: 'BY',
      chars: [
        { char: 'びゃ', romaji: 'bya' },
        { char: 'びゅ', romaji: 'byu' },
        { char: 'びょ', romaji: 'byo' },
      ],
    },
    {
      rowLabel: 'PY',
      chars: [
        { char: 'ぴゃ', romaji: 'pya' },
        { char: 'ぴゅ', romaji: 'pyu' },
        { char: 'ぴょ', romaji: 'pyo' },
      ],
    },
  ],
};

export const KATAKANA_DATA: Record<KanaGroup, KanaRow[]> = {
  seion: [
    {
      rowLabel: 'Vokal',
      chars: [
        { char: 'ア', romaji: 'a' },
        { char: 'イ', romaji: 'i' },
        { char: 'ウ', romaji: 'u' },
        { char: 'エ', romaji: 'e' },
        { char: 'オ', romaji: 'o' },
      ],
    },
    {
      rowLabel: 'K',
      chars: [
        { char: 'カ', romaji: 'ka' },
        { char: 'キ', romaji: 'ki' },
        { char: 'ク', romaji: 'ku' },
        { char: 'ケ', romaji: 'ke' },
        { char: 'コ', romaji: 'ko' },
      ],
    },
    {
      rowLabel: 'S',
      chars: [
        { char: 'サ', romaji: 'sa' },
        { char: 'シ', romaji: 'shi' },
        { char: 'ス', romaji: 'su' },
        { char: 'セ', romaji: 'se' },
        { char: 'ソ', romaji: 'so' },
      ],
    },
    {
      rowLabel: 'T',
      chars: [
        { char: 'タ', romaji: 'ta' },
        { char: 'チ', romaji: 'chi' },
        { char: 'ツ', romaji: 'tsu' },
        { char: 'テ', romaji: 'te' },
        { char: 'ト', romaji: 'to' },
      ],
    },
    {
      rowLabel: 'N',
      chars: [
        { char: 'ナ', romaji: 'na' },
        { char: 'ニ', romaji: 'ni' },
        { char: 'ヌ', romaji: 'nu' },
        { char: 'ネ', romaji: 'ne' },
        { char: 'ノ', romaji: 'no' },
      ],
    },
    {
      rowLabel: 'H',
      chars: [
        { char: 'ハ', romaji: 'ha' },
        { char: 'ヒ', romaji: 'hi' },
        { char: 'フ', romaji: 'fu' },
        { char: 'ヘ', romaji: 'he' },
        { char: 'ホ', romaji: 'ho' },
      ],
    },
    {
      rowLabel: 'M',
      chars: [
        { char: 'マ', romaji: 'ma' },
        { char: 'ミ', romaji: 'mi' },
        { char: 'ム', romaji: 'mu' },
        { char: 'メ', romaji: 'me' },
        { char: 'モ', romaji: 'mo' },
      ],
    },
    {
      rowLabel: 'Y',
      chars: [
        { char: 'ヤ', romaji: 'ya' },
        null,
        { char: 'ユ', romaji: 'yu' },
        null,
        { char: 'ヨ', romaji: 'yo' },
      ],
    },
    {
      rowLabel: 'R',
      chars: [
        { char: 'ラ', romaji: 'ra' },
        { char: 'リ', romaji: 'ri' },
        { char: 'ル', romaji: 'ru' },
        { char: 'レ', romaji: 're' },
        { char: 'ロ', romaji: 'ro' },
      ],
    },
    {
      rowLabel: 'W / N',
      chars: [
        { char: 'ワ', romaji: 'wa' },
        null,
        null,
        null,
        { char: 'ヲ', romaji: 'wo' },
      ],
    },
    {
      rowLabel: 'Konsonan',
      chars: [{ char: 'ン', romaji: 'n' }, null, null, null, null],
    },
  ],
  dakuon: [
    {
      rowLabel: 'G',
      chars: [
        { char: 'ガ', romaji: 'ga' },
        { char: 'ギ', romaji: 'gi' },
        { char: 'グ', romaji: 'gu' },
        { char: 'ゲ', romaji: 'ge' },
        { char: 'ゴ', romaji: 'go' },
      ],
    },
    {
      rowLabel: 'Z',
      chars: [
        { char: 'ザ', romaji: 'za' },
        { char: 'ジ', romaji: 'ji' },
        { char: 'ズ', romaji: 'zu' },
        { char: 'ゼ', romaji: 'ze' },
        { char: 'ゾ', romaji: 'zo' },
      ],
    },
    {
      rowLabel: 'D',
      chars: [
        { char: 'ダ', romaji: 'da' },
        { char: 'ヂ', romaji: 'ji' },
        { char: 'ヅ', romaji: 'zu' },
        { char: 'デ', romaji: 'de' },
        { char: 'ド', romaji: 'do' },
      ],
    },
    {
      rowLabel: 'B',
      chars: [
        { char: 'バ', romaji: 'ba' },
        { char: 'ビ', romaji: 'bi' },
        { char: 'ブ', romaji: 'bu' },
        { char: 'ベ', romaji: 'be' },
        { char: 'ボ', romaji: 'bo' },
      ],
    },
  ],
  handakuon: [
    {
      rowLabel: 'P',
      chars: [
        { char: 'パ', romaji: 'pa' },
        { char: 'ピ', romaji: 'pi' },
        { char: 'プ', romaji: 'pu' },
        { char: 'ペ', romaji: 'pe' },
        { char: 'ポ', romaji: 'po' },
      ],
    },
  ],
  yoon: [
    {
      rowLabel: 'KY',
      chars: [
        { char: 'キャ', romaji: 'kya' },
        { char: 'キュ', romaji: 'kyu' },
        { char: 'キョ', romaji: 'kyo' },
      ],
    },
    {
      rowLabel: 'SH',
      chars: [
        { char: 'シャ', romaji: 'sha' },
        { char: 'シュ', romaji: 'shu' },
        { char: 'ショ', romaji: 'sho' },
      ],
    },
    {
      rowLabel: 'CH',
      chars: [
        { char: 'チャ', romaji: 'cha' },
        { char: 'チュ', romaji: 'chu' },
        { char: 'チョ', romaji: 'cho' },
      ],
    },
    {
      rowLabel: 'NY',
      chars: [
        { char: 'ニャ', romaji: 'nya' },
        { char: 'ニュ', romaji: 'nyu' },
        { char: 'ニョ', romaji: 'nyo' },
      ],
    },
    {
      rowLabel: 'HY',
      chars: [
        { char: 'ヒャ', romaji: 'hya' },
        { char: 'ヒュ', romaji: 'hyu' },
        { char: 'ヒョ', romaji: 'hyo' },
      ],
    },
    {
      rowLabel: 'MY',
      chars: [
        { char: 'ミャ', romaji: 'mya' },
        { char: 'ミュ', romaji: 'myu' },
        { char: 'ミョ', romaji: 'myo' },
      ],
    },
    {
      rowLabel: 'RY',
      chars: [
        { char: 'リャ', romaji: 'rya' },
        { char: 'リュ', romaji: 'ryu' },
        { char: 'リョ', romaji: 'ryo' },
      ],
    },
    {
      rowLabel: 'GY',
      chars: [
        { char: 'ギャ', romaji: 'gya' },
        { char: 'ギュ', romaji: 'gyu' },
        { char: 'ギョ', romaji: 'gyo' },
      ],
    },
    {
      rowLabel: 'J',
      chars: [
        { char: 'ジャ', romaji: 'ja' },
        { char: 'ジュ', romaji: 'ju' },
        { char: 'ジョ', romaji: 'jo' },
      ],
    },
    {
      rowLabel: 'BY',
      chars: [
        { char: 'ビャ', romaji: 'bya' },
        { char: 'ビュ', romaji: 'byu' },
        { char: 'ビョ', romaji: 'byo' },
      ],
    },
    {
      rowLabel: 'PY',
      chars: [
        { char: 'ピャ', romaji: 'pya' },
        { char: 'ピュ', romaji: 'pyu' },
        { char: 'ピョ', romaji: 'pyo' },
      ],
    },
  ],
};

export function flattenKanaGroup(script: KanaScript, group: KanaGroup): KanaChar[] {
  const source = script === 'hiragana' ? HIRAGANA_DATA : KATAKANA_DATA;
  return source[group].flatMap((row) =>
    row.chars.filter((item): item is KanaChar => item !== null)
  );
}
