export type TabId =
  | 'home'
  | 'minna'
  | 'kana'
  | 'kotoba'
  | 'bunpou'
  | 'kanji'
  | 'partikel'
  | 'kaiwa'
  | 'choukai'
  | 'dokkai'
  | 'sakubun'
  | 'kamus'
  | 'assistant';

export type AssistantPersona = 'sora' | 'kumo';

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  persona: AssistantPersona;
  text: string;
  japanese?: string;
  romaji?: string;
  indonesian?: string;
  tip?: string;
  isError?: boolean;
  createdAt: string;
}

export interface RubySegment {
  text: string;
  reading?: string;
}

export interface KotobaItem {
  id: string;
  kana: string;
  kanji?: string;
  romaji: string;
  meaning: string;
  wordType: string;
  exampleJa: string;
  exampleSegments: RubySegment[];
  exampleId: string;
}

export interface BunpouExample {
  ja: string;
  segments: RubySegment[];
  romaji: string;
  meaning: string;
}

export interface BunpouItem {
  id: string;
  pattern: string;
  title: string;
  formula: string;
  explanation: string;
  examples: BunpouExample[];
}

export interface KaiwaLine {
  id: string;
  speaker: 'A' | 'B' | 'C';
  speakerName: string;
  ja: string;
  segments: RubySegment[];
  romaji: string;
  meaning: string;
  pitch?: number;
}

export interface KaiwaData {
  title: string;
  context: string;
  lines: KaiwaLine[];
}

export interface ComprehensionQuestion {
  id: string;
  question: string;
  questionSegments?: RubySegment[];
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ChoukaiMondai {
  id: string;
  title: string;
  context: string;
  scriptJa: string;
  scriptSegments: RubySegment[];
  romaji: string;
  translationId: string;
  question: ComprehensionQuestion;
}

export interface DokkaiVocab {
  word: string;
  reading: string;
  meaning: string;
}

export interface DokkaiData {
  title: string;
  titleJa: string;
  levelNote: string;
  paragraphs: {
    ja: string;
    segments: RubySegment[];
  }[];
  fullAudioText: string;
  vocabulary: DokkaiVocab[];
  questions: ComprehensionQuestion[];
}

export interface ModuleQuizQuestion {
  id: string;
  prompt: string;
  japaneseText?: string;
  japaneseSegments?: RubySegment[];
  audioText?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  chapterLabel?: string;
  displayLarge?: boolean;
  furiganaHint?: string;
  hideAudioBeforeReveal?: boolean;
}

export interface SakubunPrompt {
  theme: string;
  instruction: string;
  tips: string[];
  sampleWithMistakes: string;
  sampleCorrect: string;
}

export interface SakubunCheckSegment {
  text: string;
  isError: boolean;
  suggestion?: string;
}

export interface SakubunCheckError {
  category: string;
  original: string;
  correction: string;
  explanationId: string;
}

export interface SakubunCheckResult {
  hasErrors: boolean;
  score: number;
  summaryId: string;
  correctedText: string;
  translationId: string;
  segments: SakubunCheckSegment[];
  errors: SakubunCheckError[];
}

export interface MinnaChapter {
  chapter: number;
  title: string;
  themeJa: string;
  kotoba: KotobaItem[];
  bunpou: BunpouItem[];
  bunpouQuiz: ModuleQuizQuestion[];
  kaiwa: KaiwaData;
  choukai: ChoukaiMondai[];
  dokkai: DokkaiData;
  sakubun: SakubunPrompt;
}

export type KanjiVolume = 'merah' | 'hijau';

export interface KanjiCompound {
  word: string;
  segments: RubySegment[];
  reading: string;
  meaning: string;
}

export interface KanjiEntry {
  id: string;
  character: string;
  meaning: string;
  onyomi: string[];
  kunyomi: string[];
  strokeCount: number;
  compounds: KanjiCompound[];
}

export interface KanjiChapter {
  volume: KanjiVolume;
  chapter: number;
  title: string;
  entries: KanjiEntry[];
}
