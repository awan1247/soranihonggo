import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Cloud,
  Loader2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AssistantMessage, AssistantPersona } from '../types';

interface AssistantViewProps {
  persona: AssistantPersona;
  onSelectPersona: (persona: AssistantPersona) => void;
  activeAudioId: string | null;
  onSpeakFallback: (text: string, id: string, rate?: number) => void;
  onStopFallbackAudio: () => void;
}

interface SpeechRecognitionResultEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionResultEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const STORAGE_KEYS: Record<AssistantPersona, string> = {
  sora: 'soranihongo_assistant_sora_v1',
  kumo: 'soranihongo_assistant_kumo_v1',
};
const STORAGE_AUTOSPEAK_KEY = 'soranihongo_assistant_autospeak_v1';

const PERSONA_META: Record<
  AssistantPersona,
  {
    name: string;
    jpName: string;
    kanji: string;
    role: string;
    voiceLabel: string;
    description: string;
    greeting: AssistantMessage;
  }
> = {
  sora: {
    name: 'Sora',
    jpName: '空',
    kanji: '空',
    role: 'Sahabat Belajar Kaiwa',
    voiceLabel: 'Aoede',
    description:
      'Ramah, ceria, santai, dan suportif untuk menemani obrolan sehari-hari & latihan bicara bahasa Jepang natural.',
    greeting: {
      id: 'greet-sora',
      role: 'assistant',
      persona: 'sora',
      text: 'やあ！今日も一緒に日本語を話そうね！',
      japanese: 'やあ！今日も一緒に日本語を話そうね！何でも気軽に話しかけてね。',
      romaji: 'Yaa! Kyou mo issho ni nihongo o hanasou ne! Nandemo kigaru ni hanashikakete ne.',
      indonesian:
        'Hai! Yuk hari ini ngobrol bahasa Jepang bareng lagi! Cerita apa saja dengan santai ya — hobi, makanan favorit, atau aktivitas hari ini!',
      createdAt: new Date().toISOString(),
    },
  },
  kumo: {
    name: 'Kumo-sensei',
    jpName: '雲先生',
    kanji: '雲',
    role: 'Guru Bunpou & Sakubun',
    voiceLabel: 'Charon',
    description:
      'Tenang, sabar, sopan, dan teliti membedah tata bahasa, partikel, mengoreksi Sakubun, serta membimbing tugas langkah demi langkah.',
    greeting: {
      id: 'greet-kumo',
      role: 'assistant',
      persona: 'kumo',
      text: 'こんにちは。雲です。今日もゆっくり一緒に勉強しましょう。',
      japanese: 'こんにちは。雲です。今日はどの文法や作文を一緒に確認しましょうか。',
      romaji: 'Konnichiwa. Kumo desu. Kyou wa dono bunpou ya sakubun o issho ni kakunin shimashou ka.',
      indonesian:
        'Halo. Saya Kumo-sensei. Hari ini pola tata bahasa, partikel, atau karangan Sakubun mana yang ingin kita bahas bersama secara perlahan?',
      createdAt: new Date().toISOString(),
    },
  },
};

const QUICK_PRESETS: {
  id: string;
  label: string;
  promptByPersona: Record<AssistantPersona, string>;
}[] = [
  {
    id: 'chat',
    label: 'Ajak Ngobrol Santai',
    promptByPersona: {
      sora: 'Hai Sora! Ayo ngobrol santai dalam bahasa Jepang tentang aktivitas hari ini.',
      kumo: 'Permisi Kumo-sensei, mari berlatih percakapan sopan singkat untuk sehari-hari.',
    },
  },
  {
    id: 'homework',
    label: 'Koreksi Tugasku',
    promptByPersona: {
      sora: 'Sora, tolong bantu cek kalimat bahasa Jepangku ini ya: わたしは まいにち にほんご の べんきょうを します。',
      kumo: 'Kumo-sensei, mohon koreksi kalimat ini langkah demi langkah: わたしは きのう えきで ともだちを あいました。',
    },
  },
  {
    id: 'grammar',
    label: 'Bedah Pola Kalimat',
    promptByPersona: {
      sora: 'Sora, bagaimana cara pakai pola 〜たいです supaya terdengar natural saat ngobrol?',
      kumo: 'Kumo-sensei, mohon bedah perbedaan penggunaan partikel は dan が beserta contoh kalimat sederhananya.',
    },
  },
];

function loadPersonaHistory(persona: AssistantPersona): AssistantMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS[persona]);
    if (!raw) return [PERSONA_META[persona].greeting];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [PERSONA_META[persona].greeting];
    }
    return parsed as AssistantMessage[];
  } catch {
    return [PERSONA_META[persona].greeting];
  }
}

function savePersonaHistory(
  persona: AssistantPersona,
  messages: AssistantMessage[]
): void {
  try {
    const persistable = messages.filter((m) => !m.isError).slice(-60);
    localStorage.setItem(STORAGE_KEYS[persona], JSON.stringify(persistable));
  } catch {
    // Ignore storage quota errors
  }
}

function writeAscii(view: DataView, offset: number, value: string): void {
  for (let i = 0; i < value.length; i += 1) {
    view.setUint8(offset + i, value.charCodeAt(i));
  }
}

function base64ToWavBlobUrl(audioBase64: string, mimeType?: string): string {
  const binary = atob(audioBase64);
  const rawBytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    rawBytes[i] = binary.charCodeAt(i);
  }

  // Gemini 3.8 unary TTS already includes a 44-byte RIFF WAV header.
  // Only prepend a 44-byte PCM->WAV header if the payload is headerless raw PCM.
  const hasRiffHeader =
    rawBytes.length >= 4 &&
    rawBytes[0] === 0x52 && // R
    rawBytes[1] === 0x49 && // I
    rawBytes[2] === 0x46 && // F
    rawBytes[3] === 0x46;   // F

  let wavBlob: Blob;
  if (hasRiffHeader) {
    wavBlob = new Blob([rawBytes], { type: 'audio/wav' });
  } else {
    const normalizedMime = (mimeType || '').toLowerCase();
    const rateMatch = normalizedMime.match(/rate=(\d+)/);
    const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
    const channels = 1;
    const bitsPerSample = 16;
    const byteRate = (sampleRate * channels * bitsPerSample) / 8;
    const blockAlign = (channels * bitsPerSample) / 8;

    const header = new ArrayBuffer(44);
    const view = new DataView(header);
    writeAscii(view, 0, 'RIFF');
    view.setUint32(4, 36 + rawBytes.byteLength, true);
    writeAscii(view, 8, 'WAVE');
    writeAscii(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, channels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);
    writeAscii(view, 36, 'data');
    view.setUint32(40, rawBytes.byteLength, true);

    wavBlob = new Blob([header, rawBytes], { type: 'audio/wav' });
  }

  return URL.createObjectURL(wavBlob);
}

function extractApiErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback;
  const obj = payload as {
    rawError?: unknown;
    error?: unknown;
    message?: unknown;
  };
  if (typeof obj.error === 'string' && obj.error.trim()) return obj.error.trim();
  if (obj.error && typeof obj.error === 'object') {
    const nestedMsg = (obj.error as { message?: unknown }).message;
    if (typeof nestedMsg === 'string' && nestedMsg.trim()) return nestedMsg.trim();
  }
  if (typeof obj.rawError === 'string' && obj.rawError.trim()) return obj.rawError.trim();
  if (typeof obj.message === 'string' && obj.message.trim()) return obj.message.trim();
  return fallback;
}

export function AssistantView({
  persona,
  onSelectPersona,
  activeAudioId,
  onSpeakFallback,
  onStopFallbackAudio,
}: AssistantViewProps) {
  const [histories, setHistories] = useState<
    Record<AssistantPersona, AssistantMessage[]>
  >(() => ({
    sora: loadPersonaHistory('sora'),
    kumo: loadPersonaHistory('kumo'),
  }));
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_AUTOSPEAK_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  // Audio playback state for Gemini native WAV audio
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [playingGeminiId, setPlayingGeminiId] = useState<string | null>(null);
  const [fallbackNoteId, setFallbackNoteId] = useState<string | null>(null);
  const [ttsErrors, setTtsErrors] = useState<Record<string, string>>({});

  // Microphone recognition state
  const [micLang, setMicLang] = useState<'ja-JP' | 'id-ID'>('ja-JP');
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const geminiAudioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);

  const meta = PERSONA_META[persona];
  const messages = histories[persona];
  const isSora = persona === 'sora';

  useEffect(() => {
    savePersonaHistory('sora', histories.sora);
  }, [histories.sora]);

  useEffect(() => {
    savePersonaHistory('kumo', histories.kumo);
  }, [histories.kumo]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_AUTOSPEAK_KEY, String(autoSpeak));
    } catch {
      // Ignore storage quota errors
    }
  }, [autoSpeak]);

  useEffect(() => {
    bottomAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, sending, persona]);

  const stopAllAudio = useCallback(() => {
    if (geminiAudioRef.current) {
      geminiAudioRef.current.pause();
      geminiAudioRef.current.currentTime = 0;
      geminiAudioRef.current = null;
    }
    setPlayingGeminiId(null);
    onStopFallbackAudio();
  }, [onStopFallbackAudio]);

  // Clean up audio, object URLs & mic on unmount
  useEffect(() => {
    const cache = audioCacheRef.current;
    return () => {
      if (geminiAudioRef.current) {
        geminiAudioRef.current.pause();
        geminiAudioRef.current = null;
      }
      cache.forEach((url) => {
        if (url.startsWith('blob:')) {
          URL.revokeObjectURL(url);
        }
      });
      cache.clear();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore stop errors
        }
      }
    };
  }, []);

  const playGeminiAudioDataUrl = useCallback(
    (msgId: string, dataUrl: string): Promise<boolean> => {
      return new Promise((resolve) => {
        stopAllAudio();
        const audio = new Audio(dataUrl);
        geminiAudioRef.current = audio;
        setPlayingGeminiId(msgId);

        audio.onended = () => {
          if (geminiAudioRef.current === audio) {
            geminiAudioRef.current = null;
            setPlayingGeminiId(null);
          }
          resolve(true);
        };
        audio.onerror = () => {
          if (geminiAudioRef.current === audio) {
            geminiAudioRef.current = null;
            setPlayingGeminiId(null);
          }
          resolve(false);
        };

        audio.play().catch(() => {
          if (geminiAudioRef.current === audio) {
            geminiAudioRef.current = null;
            setPlayingGeminiId(null);
          }
          resolve(false);
        });
      });
    },
    [stopAllAudio]
  );

  const speakAssistantMessage = useCallback(
    async (msg: AssistantMessage) => {
      const targetText = (msg.japanese || msg.text).trim();
      if (!targetText) return;

      const fallbackId = `assistant-fb-${msg.id}`;
      if (playingGeminiId === msg.id || activeAudioId === fallbackId) {
        stopAllAudio();
        return;
      }

      // Serve cached WAV immediately when replaying
      const cached = audioCacheRef.current.get(msg.id);
      if (cached) {
        setFallbackNoteId(null);
        const ok = await playGeminiAudioDataUrl(msg.id, cached);
        if (ok) return;
      }

      // If offline, immediately fall back to existing Web Speech / HTML5 audio player
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setFallbackNoteId(msg.id);
        onSpeakFallback(targetText, fallbackId, 0.92);
        return;
      }

      setLoadingAudioId(msg.id);
      setFallbackNoteId(null);
      setTtsErrors((prev) => {
        if (!(msg.id in prev)) return prev;
        const next = { ...prev };
        delete next[msg.id];
        return next;
      });
      try {
        const res = await fetch('/api/assistant/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            persona: msg.persona,
            text: targetText,
          }),
        });

        let payload: unknown = null;
        try {
          payload = await res.json();
        } catch {
          payload = null;
        }

        if (!res.ok) {
          throw new Error(
            extractApiErrorMessage(payload, `HTTP ${res.status}: TTS tidak tersedia.`)
          );
        }

        const data = (payload || {}) as {
          audioBase64?: string;
          mimeType?: string;
        };
        if (!data.audioBase64) {
          throw new Error('Server mengembalikan data audio kosong.');
        }

        const wavObjectUrl = base64ToWavBlobUrl(data.audioBase64, data.mimeType);
        const prevUrl = audioCacheRef.current.get(msg.id);
        if (prevUrl && prevUrl.startsWith('blob:')) {
          URL.revokeObjectURL(prevUrl);
        }
        audioCacheRef.current.set(msg.id, wavObjectUrl);
        setLoadingAudioId(null);

        const played = await playGeminiAudioDataUrl(msg.id, wavObjectUrl);
        if (!played) {
          setFallbackNoteId(msg.id);
          setTtsErrors((prev) => ({
            ...prev,
            [msg.id]: 'Browser memblokir atau gagal memutar WAV Gemini.',
          }));
          onSpeakFallback(targetText, fallbackId, 0.92);
        }
      } catch (err: unknown) {
        const errMsg =
          err instanceof Error && err.message
            ? err.message
            : 'Gagal memuat suara natural Gemini.';
        setLoadingAudioId(null);
        setFallbackNoteId(msg.id);
        setTtsErrors((prev) => ({ ...prev, [msg.id]: errMsg }));
        onSpeakFallback(targetText, fallbackId, 0.92);
      }
    },
    [
      activeAudioId,
      onSpeakFallback,
      playGeminiAudioDataUrl,
      playingGeminiId,
      stopAllAudio,
    ]
  );

  const handleSendMessage = async (overrideText?: string) => {
    const content = (overrideText ?? input).trim();
    if (!content || sending) return;

    setChatError(null);
    setMicError(null);
    if (!overrideText) setInput('');

    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      persona,
      text: content,
      createdAt: new Date().toISOString(),
    };

    const nextHistory = [...histories[persona], userMsg];
    setHistories((prev) => ({
      ...prev,
      [persona]: nextHistory,
    }));
    setSending(true);

    try {
      const apiHistory = nextHistory
        .filter((m) => !m.isError)
        .slice(-10)
        .map((m) => ({
          role: m.role,
          text: m.role === 'assistant' ? `${m.japanese ?? ''} — ${m.indonesian ?? m.text}` : m.text,
        }));

      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          persona,
          message: content,
          history: apiHistory,
        }),
      });

      let data: unknown = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok) {
        const realError = extractApiErrorMessage(
          data,
          `HTTP ${res.status}: Gagal menghubungi Asisten AI.`
        );
        setChatError(realError);
        const errorBubble: AssistantMessage = {
          id: `err-${Date.now()}`,
          role: 'assistant',
          persona,
          text: realError,
          indonesian: realError,
          isError: true,
          createdAt: new Date().toISOString(),
        };
        setHistories((prev) => ({
          ...prev,
          [persona]: [...prev[persona], errorBubble],
        }));
        return;
      }

      const parsed = (data || {}) as {
        japanese?: string;
        romaji?: string;
        indonesian?: string;
        tip?: string;
      };

      const assistantMsg: AssistantMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        persona,
        text: parsed.japanese || parsed.indonesian || '',
        japanese: parsed.japanese || '',
        romaji: parsed.romaji || '',
        indonesian: parsed.indonesian || '',
        tip: parsed.tip || undefined,
        createdAt: new Date().toISOString(),
      };

      setHistories((prev) => ({
        ...prev,
        [persona]: [...prev[persona], assistantMsg],
      }));

      if (autoSpeak && assistantMsg.japanese) {
        void speakAssistantMessage(assistantMsg);
      }
    } catch (err: unknown) {
      const networkError =
        err instanceof Error && err.message
          ? `Gagal terhubung ke server: ${err.message}`
          : 'Tidak dapat terhubung ke server. Periksa koneksi internetmu lalu coba lagi.';
      setChatError(networkError);
      const errorBubble: AssistantMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        persona,
        text: networkError,
        indonesian: networkError,
        isError: true,
        createdAt: new Date().toISOString(),
      };
      setHistories((prev) => ({
        ...prev,
        [persona]: [...prev[persona], errorBubble],
      }));
    } finally {
      setSending(false);
    }
  };

  const handleToggleMic = () => {
    setMicError(null);
    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      setListening(false);
      return;
    }

    const win = window as Window & {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!RecognitionCtor) {
      setMicError(
        'Fitur mikrofon belum didukung di browser atau WebView ini. Kamu tetap bisa mengetik pesan langsung.'
      );
      return;
    }

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = micLang;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      recognition.onerror = () => {
        setMicError(
          'Tidak bisa merekam suara saat ini. Pastikan izin mikrofon diaktifkan.'
        );
        setListening(false);
      };
      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      setMicError('Gagal menyalakan mikrofon.');
    }
  };

  const handleClearCurrentChat = () => {
    stopAllAudio();
    setChatError(null);
    setTtsErrors({});
    audioCacheRef.current.forEach((url) => {
      if (url.startsWith('blob:')) {
        URL.revokeObjectURL(url);
      }
    });
    audioCacheRef.current.clear();
    setHistories((prev) => ({
      ...prev,
      [persona]: [PERSONA_META[persona].greeting],
    }));
  };

  return (
    <div className="space-y-5">
      {/* Page Title */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#0284C7] dark:text-sky-300">
            Asisten AI · Suara Natural Gemini
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-sky-950 sm:text-3xl dark:text-white">
            Sora &amp; Kumo-sensei
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoSpeak((prev) => !prev)}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
              autoSpeak
                ? 'border-white/80 bg-[#0284C7] text-white shadow-sm dark:border-sky-500/40 dark:bg-sky-500 dark:text-slate-950'
                : 'border-white/80 bg-white/65 text-slate-700 backdrop-blur-xl hover:bg-white/85 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300'
            }`}
          >
            {autoSpeak ? (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Auto-Speak: {autoSpeak ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={handleClearCurrentChat}
            aria-label={`Hapus riwayat chat ${meta.name}`}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/80 bg-white/65 px-3 text-xs font-semibold text-slate-700 backdrop-blur-xl transition-colors hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Hapus Chat</span>
          </button>
        </div>
      </div>

      {/* Dual Character Switcher */}
      <div
        role="tablist"
        aria-label="Pilih karakter asisten AI"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        {(['sora', 'kumo'] as AssistantPersona[]).map((id) => {
          const item = PERSONA_META[id];
          const active = persona === id;
          const isSky = id === 'sora';
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                stopAllAudio();
                setChatError(null);
                onSelectPersona(id);
              }}
              className={`group flex items-start gap-3.5 overflow-hidden rounded-3xl border p-4 text-left transition-all ${
                active
                  ? isSky
                    ? 'border-sky-300 bg-gradient-to-br from-sky-500/90 to-blue-600/85 text-white shadow-lg shadow-sky-900/15 backdrop-blur-xl dark:border-sky-400/70'
                    : 'border-white bg-white/90 text-sky-950 shadow-lg shadow-sky-900/10 backdrop-blur-xl dark:border-slate-500 dark:bg-slate-800/95 dark:text-white'
                  : 'border-white/80 bg-white/60 text-sky-950 backdrop-blur-xl hover:bg-white/80 dark:border-slate-700/80 dark:bg-slate-900/65 dark:text-slate-200 dark:hover:bg-slate-800/80'
              }`}
            >
              <span
                className={`font-jp flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl font-bold shadow-sm ${
                  active
                    ? isSky
                      ? 'bg-white/25 text-white'
                      : 'bg-slate-100 text-sky-950 dark:bg-slate-700 dark:text-white'
                    : isSky
                    ? 'bg-sky-100 text-[#0284C7] dark:bg-sky-500/20 dark:text-sky-300'
                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {item.kanji}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-bold leading-tight">
                    {item.name}
                  </span>
                  <span
                    className={`font-jp text-xs font-medium ${
                      active && isSky
                        ? 'text-sky-100'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    ({item.jpName})
                  </span>
                  <span
                    className={`ml-auto text-[11px] font-semibold ${
                      active && isSky
                        ? 'text-sky-100'
                        : 'text-[#0284C7] dark:text-sky-300'
                    }`}
                  >
                    Suara: {item.voiceLabel}
                  </span>
                </div>
                <p
                  className={`mt-1 text-xs leading-relaxed ${
                    active && isSky
                      ? 'text-sky-50'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {item.role}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Liquid Glass Chat Surface */}
      <section
        className={`flex flex-col overflow-hidden rounded-3xl border backdrop-blur-xl shadow-lg shadow-sky-900/5 ${
          isSora
            ? 'border-sky-200/80 bg-gradient-to-b from-sky-50/75 via-white/65 to-white/75 dark:border-sky-500/30 dark:from-[#0F1E3A]/85 dark:to-[#0F172A]/90'
            : 'border-white/90 bg-gradient-to-b from-white/80 via-white/70 to-slate-50/75 dark:border-slate-700 dark:from-[#162033]/90 dark:to-[#0F172A]/90'
        }`}
      >
        {/* Active Character Sub-header */}
        <div className="flex items-center justify-between gap-3 border-b border-sky-900/10 px-4 py-3 sm:px-5 dark:border-slate-700/70">
          <div className="flex min-w-0 items-center gap-2.5">
            {isSora ? (
              <Sparkles
                className="h-4 w-4 shrink-0 text-[#0284C7] dark:text-sky-300"
                aria-hidden="true"
              />
            ) : (
              <Cloud
                className="h-4 w-4 shrink-0 text-slate-600 dark:text-slate-300"
                aria-hidden="true"
              />
            )}
            <p className="truncate text-xs font-medium text-slate-700 dark:text-slate-300">
              {meta.description}
            </p>
          </div>
        </div>

        {/* Message List */}
        <div className="max-h-[54vh] min-h-[300px] space-y-4 overflow-y-auto px-4 py-5 sm:px-5">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const fallbackId = `assistant-fb-${msg.id}`;
            const isLoadingAudio = loadingAudioId === msg.id;
            const isPlaying =
              playingGeminiId === msg.id || activeAudioId === fallbackId;
            const showFallbackNote = fallbackNoteId === msg.id;

            if (isUser) {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div
                    className={`max-w-[85%] overflow-hidden break-words rounded-2xl rounded-br-md px-4 py-3 text-sm leading-relaxed shadow-sm sm:max-w-[75%] ${
                      isSora
                        ? 'bg-[#0284C7] text-white dark:bg-sky-500 dark:text-slate-950'
                        : 'bg-sky-900 text-white dark:bg-slate-200 dark:text-slate-950'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            }

            if (msg.isError) {
              return (
                <div key={msg.id} className="flex items-start gap-2.5 sm:gap-3">
                  <span
                    aria-hidden="true"
                    className="font-jp mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-sm font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                  >
                    !
                  </span>
                  <div
                    role="alert"
                    className="min-w-0 max-w-[88%] flex-1 overflow-hidden break-words rounded-2xl rounded-tl-md border border-rose-200 bg-rose-50/95 p-3.5 text-xs leading-relaxed text-rose-900 shadow-sm sm:max-w-[80%] dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200"
                  >
                    <p className="font-bold">Gagal terhubung ke server Gemini:</p>
                    <p className="mt-1 font-mono text-[11px] break-words [overflow-wrap:anywhere]">
                      {msg.text}
                    </p>
                  </div>
                </div>
              );
            }

            return (
              <div key={msg.id} className="flex items-start gap-2.5 sm:gap-3">
                <span
                  aria-hidden="true"
                  className={`font-jp mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold shadow-sm ${
                    msg.persona === 'sora'
                      ? 'bg-sky-100 text-[#0284C7] dark:bg-sky-500/25 dark:text-sky-300'
                      : 'border border-slate-200 bg-white text-sky-950 dark:border-slate-600 dark:bg-slate-800 dark:text-white'
                  }`}
                >
                  {PERSONA_META[msg.persona].kanji}
                </span>

                <div className="min-w-0 max-w-[88%] flex-1 space-y-2 overflow-hidden rounded-2xl rounded-tl-md border border-white/85 bg-white/85 p-3.5 shadow-sm shadow-sky-900/5 sm:max-w-[80%] sm:p-4 dark:border-slate-700/80 dark:bg-slate-900/80 dark:shadow-none">
                  {/* Japanese Reply */}
                  {msg.japanese && (
                    <p className="font-jp break-words text-base font-semibold leading-relaxed text-sky-950 [overflow-wrap:anywhere] sm:text-lg dark:text-white">
                      {msg.japanese}
                    </p>
                  )}

                  {/* Romaji */}
                  {msg.romaji && (
                    <p className="break-words text-xs italic text-slate-600 dark:text-slate-400">
                      {msg.romaji}
                    </p>
                  )}

                  {/* Indonesian Translation & Guidance */}
                  {(msg.indonesian || !msg.japanese) && (
                    <p className="break-words border-t border-sky-900/10 pt-2 text-sm leading-relaxed text-slate-800 dark:border-slate-700/70 dark:text-slate-200">
                      {msg.indonesian || msg.text}
                    </p>
                  )}

                  {/* Optional Tip / Correction */}
                  {msg.tip && (
                    <div className="overflow-hidden rounded-xl border border-sky-200/70 bg-sky-50/80 px-3 py-2 text-xs leading-relaxed text-sky-950 dark:border-sky-500/30 dark:bg-sky-950/40 dark:text-sky-100">
                      <span className="font-bold text-[#0369A1] dark:text-sky-300">
                        Catatan:{' '}
                      </span>
                      <span className="break-words">{msg.tip}</span>
                    </div>
                  )}

                  {/* Audio Replay Bar */}
                  {msg.japanese && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isLoadingAudio}
                          onClick={() => void speakAssistantMessage(msg)}
                          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors disabled:opacity-75 ${
                            isPlaying
                              ? 'bg-[#0284C7] text-white'
                              : 'bg-sky-100/90 text-sky-900 hover:bg-sky-200/80 dark:bg-sky-500/20 dark:text-sky-300 dark:hover:bg-sky-500/30'
                          }`}
                        >
                          {isLoadingAudio ? (
                            <>
                              <Loader2
                                className="h-3.5 w-3.5 animate-spin"
                                aria-hidden="true"
                              />
                              <span>Menyiapkan suara...</span>
                            </>
                          ) : isPlaying ? (
                            <>
                              <Square
                                className="h-3 w-3 fill-current"
                                aria-hidden="true"
                              />
                              <span>Hentikan</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Putar Ulang ({PERSONA_META[msg.persona].voiceLabel})</span>
                            </>
                          )}
                        </button>

                        {showFallbackNote && (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            Suara cadangan aktif
                          </span>
                        )}
                      </div>
                      {ttsErrors[msg.id] && (
                        <p className="break-words rounded-lg bg-amber-50/90 px-2.5 py-1.5 font-mono text-[10px] leading-snug text-amber-900 [overflow-wrap:anywhere] dark:bg-amber-950/40 dark:text-amber-200">
                          TTS: {ttsErrors[msg.id]}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-[#0284C7]" aria-hidden="true" />
              <span>{meta.name} sedang mengetik balasan...</span>
            </div>
          )}

          {chatError && !messages.some((m) => m.isError && m.text === chatError) && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-xs leading-relaxed text-rose-900 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {chatError}
            </div>
          )}

          <div ref={bottomAnchorRef} />
        </div>

        {/* Presets + Input Composer */}
        <div className="space-y-3 border-t border-sky-900/10 bg-white/55 p-3.5 sm:p-4 dark:border-slate-700/70 dark:bg-slate-900/55">
          {/* Quick Presets */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={sending}
                onClick={() => void handleSendMessage(preset.promptByPersona[persona])}
                className="shrink-0 whitespace-nowrap rounded-xl border border-white/85 bg-white/80 px-3 py-1.5 text-xs font-semibold text-sky-900 shadow-sm shadow-sky-900/5 transition-colors hover:bg-sky-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-200 dark:hover:bg-slate-700"
              >
                {preset.label}
              </button>
            ))}
          </div>

          {micError && (
            <p className="text-xs text-amber-800 dark:text-amber-300">{micError}</p>
          )}

          <div className="flex items-end gap-2">
            {/* Mic Language Switch + Mic Button */}
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setMicLang((prev) => (prev === 'ja-JP' ? 'id-ID' : 'ja-JP'))}
                title={`Bahasa mikrofon: ${micLang === 'ja-JP' ? 'Jepang (ja-JP)' : 'Indonesia (id-ID)'}`}
                className="inline-flex h-11 min-w-[38px] items-center justify-center rounded-xl border border-white/85 bg-white/80 px-2 text-[11px] font-bold text-sky-900 transition-colors hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300"
              >
                {micLang === 'ja-JP' ? 'JA' : 'ID'}
              </button>
              <button
                type="button"
                onClick={handleToggleMic}
                aria-label={
                  listening
                    ? 'Hentikan rekam suara'
                    : `Bicara dalam bahasa ${micLang === 'ja-JP' ? 'Jepang' : 'Indonesia'}`
                }
                className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-colors ${
                  listening
                    ? 'animate-pulse border-rose-400 bg-rose-500 text-white'
                    : 'border-white/85 bg-white/80 text-[#0284C7] hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300'
                }`}
              >
                {listening ? (
                  <MicOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Mic className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSendMessage();
                }
              }}
              placeholder={
                isSora
                  ? 'Ajak Sora ngobrol dalam bahasa Jepang atau Indonesia...'
                  : 'Tanyakan pola Bunpou, partikel, atau kirim tugas ke Kumo-sensei...'
              }
              className="min-h-[44px] max-h-32 flex-1 resize-none rounded-xl border border-white/85 bg-white/85 px-3.5 py-2.5 text-sm text-sky-950 placeholder:text-slate-500 focus:border-[#0284C7] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400"
            />

            <button
              type="button"
              disabled={sending || !input.trim()}
              onClick={() => void handleSendMessage()}
              aria-label="Kirim pesan"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0284C7] text-white shadow-sm transition-colors hover:bg-[#0369A1] disabled:opacity-45 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
