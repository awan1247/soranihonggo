import { useCallback, useEffect, useRef, useState } from 'react';

export interface SpeakOptions {
  id?: string;
  rate?: number;
  pitch?: number;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export interface SpeechSequenceItem {
  text: string;
  id: string;
  pitch?: number;
  rate?: number;
}

const GOOGLE_TTS_ENDPOINT =
  'https://translate.google.com/translate_tts?ie=UTF-8&tl=ja&client=tw-ob&q=';
const PROXY_TTS_ENDPOINT = '/api/tts?q=';
const MAX_TTS_CHUNK_LENGTH = 170;

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

function getPreferredJapaneseVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  try {
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;

    const exactJaJP = voices.find(
      (v) => v.lang.toLowerCase() === 'ja-jp' || v.lang.toLowerCase() === 'ja_jp'
    );
    if (exactJaJP) return exactJaJP;

    const anyJa = voices.find((v) => v.lang.toLowerCase().startsWith('ja'));
    return anyJa ?? null;
  } catch {
    return null;
  }
}

function canUseWebSpeechJapanese(): boolean {
  if (!isSpeechSupported()) return false;
  return Boolean(getPreferredJapaneseVoice());
}

function normalizeAudioPlaybackRate(rate?: number): number {
  if (typeof rate !== 'number' || Number.isNaN(rate)) return 1.0;
  // Use 0.75x when slow listening mode is requested (e.g. Choukai slow button)
  if (rate < 0.85) return 0.75;
  if (rate > 1.25) return Math.min(1.5, rate);
  return 1.0;
}

/**
 * Splits long Japanese passages on natural punctuation boundaries so
 * Google Translate TTS requests stay safely under its character limit.
 */
function splitJapaneseTextIntoChunks(
  rawText: string,
  maxLen = MAX_TTS_CHUNK_LENGTH
): string[] {
  const cleaned = rawText.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxLen) return [cleaned];

  const chunks: string[] = [];
  const sentenceParts = cleaned.match(/[^。！？；!?\n]+[。！？；!?\n]*/g) ?? [
    cleaned,
  ];

  let current = '';

  const pushOversized = (segment: string) => {
    const subParts = segment.match(/[^、，,]+[、，,]*/g) ?? [segment];
    let subCurrent = '';
    for (const part of subParts) {
      if ((subCurrent + part).length <= maxLen) {
        subCurrent += part;
      } else {
        if (subCurrent.trim()) chunks.push(subCurrent.trim());
        if (part.length <= maxLen) {
          subCurrent = part;
        } else {
          for (let i = 0; i < part.length; i += maxLen) {
            const slice = part.slice(i, i + maxLen).trim();
            if (slice) chunks.push(slice);
          }
          subCurrent = '';
        }
      }
    }
    if (subCurrent.trim()) chunks.push(subCurrent.trim());
  };

  for (const part of sentenceParts) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    if ((current + trimmed).length <= maxLen) {
      current += trimmed;
    } else {
      if (current.trim()) chunks.push(current.trim());
      if (trimmed.length <= maxLen) {
        current = trimmed;
      } else {
        pushOversized(trimmed);
        current = '';
      }
    }
  }

  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

function buildDirectTtsUrl(text: string): string {
  return `${GOOGLE_TTS_ENDPOINT}${encodeURIComponent(text)}`;
}

function buildProxyTtsUrl(text: string): string {
  return `${PROXY_TTS_ENDPOINT}${encodeURIComponent(text)}`;
}

function applyPlaybackRate(audio: HTMLAudioElement, rate: number) {
  try {
    audio.defaultPlaybackRate = rate;
    audio.playbackRate = rate;
    const extended = audio as HTMLAudioElement & {
      preservesPitch?: boolean;
      mozPreservesPitch?: boolean;
      webkitPreservesPitch?: boolean;
    };
    if ('preservesPitch' in extended) extended.preservesPitch = true;
    if ('mozPreservesPitch' in extended) extended.mozPreservesPitch = true;
    if ('webkitPreservesPitch' in extended) extended.webkitPreservesPitch = true;
  } catch {
    // Ignore if browser/WebView restricts playbackRate mutation before load
  }
}

export function useJapaneseSpeech() {
  const [supported] = useState<boolean>(true);
  const [hasJaVoice, setHasJaVoice] = useState<boolean>(() =>
    canUseWebSpeechJapanese()
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sequenceCancelledRef = useRef<boolean>(false);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const pendingTimerRef = useRef<number | null>(null);
  const webSpeechFailedRef = useRef<boolean>(false);

  const clearPendingTimer = useCallback(() => {
    if (pendingTimerRef.current !== null) {
      window.clearTimeout(pendingTimerRef.current);
      pendingTimerRef.current = null;
    }
  }, []);

  const stopAudioElement = useCallback(() => {
    const audio = currentAudioRef.current;
    if (!audio) return;
    currentAudioRef.current = null;
    try {
      audio.onended = null;
      audio.onerror = null;
      audio.onloadedmetadata = null;
      audio.onplay = null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    } catch {
      // Ignore cleanup errors on older WebViews
    }
  }, []);

  const stop = useCallback(() => {
    sequenceCancelledRef.current = true;
    clearPendingTimer();
    stopAudioElement();
    if (isSpeechSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    setActiveId(null);
  }, [clearPendingTimer, stopAudioElement]);

  useEffect(() => {
    if (!isSpeechSupported()) {
      setHasJaVoice(false);
      return () => {
        sequenceCancelledRef.current = true;
        clearPendingTimer();
        stopAudioElement();
      };
    }

    const checkVoices = () => {
      setHasJaVoice(Boolean(getPreferredJapaneseVoice()));
    };

    checkVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', checkVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', checkVoices);
      sequenceCancelledRef.current = true;
      clearPendingTimer();
      stopAudioElement();
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    };
  }, [clearPendingTimer, stopAudioElement]);

  /**
   * Plays a single TTS chunk via HTML5 Audio, trying the direct Google Translate
   * TTS endpoint first and falling back to /api/tts if blocked by referrer/network.
   */
  const playTtsChunk = useCallback(
    (
      chunkText: string,
      playbackRate: number,
      onDone: () => void,
      onFail: () => void,
      attempt: 'direct' | 'proxy' = 'direct'
    ) => {
      if (sequenceCancelledRef.current) return;

      stopAudioElement();
      const src =
        attempt === 'direct'
          ? buildDirectTtsUrl(chunkText)
          : buildProxyTtsUrl(chunkText);

      const audio = new Audio();
      const withPolicy = audio as HTMLAudioElement & { referrerPolicy?: string };
      try {
        withPolicy.referrerPolicy = 'no-referrer';
      } catch {
        // Ignore unsupported property on older WebViews
      }
      audio.preload = 'auto';
      audio.src = src;
      applyPlaybackRate(audio, playbackRate);
      currentAudioRef.current = audio;

      let settled = false;
      const failOnce = () => {
        if (settled || sequenceCancelledRef.current) return;
        settled = true;
        if (currentAudioRef.current === audio) {
          currentAudioRef.current = null;
        }
        if (attempt === 'direct') {
          playTtsChunk(chunkText, playbackRate, onDone, onFail, 'proxy');
        } else {
          onFail();
        }
      };

      audio.onloadedmetadata = () => {
        if (!sequenceCancelledRef.current && currentAudioRef.current === audio) {
          applyPlaybackRate(audio, playbackRate);
        }
      };

      audio.onplay = () => {
        if (!sequenceCancelledRef.current && currentAudioRef.current === audio) {
          applyPlaybackRate(audio, playbackRate);
        }
      };

      audio.onended = () => {
        if (settled || sequenceCancelledRef.current) return;
        settled = true;
        if (currentAudioRef.current === audio) {
          currentAudioRef.current = null;
        }
        onDone();
      };

      audio.onerror = () => {
        failOnce();
      };

      try {
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            failOnce();
          });
        }
      } catch {
        failOnce();
      }
    },
    [stopAudioElement]
  );

  /**
   * Plays an arbitrary Japanese text string (short or multi-sentence) sequentially
   * using HTML5 Audio fallback.
   */
  const playWithHtml5Audio = useCallback(
    (
      text: string,
      rate: number | undefined,
      onDone: () => void,
      onFail: () => void
    ) => {
      const chunks = splitJapaneseTextIntoChunks(text);
      if (chunks.length === 0) {
        onDone();
        return;
      }

      const playbackRate = normalizeAudioPlaybackRate(rate);

      const playChunkAt = (idx: number) => {
        if (sequenceCancelledRef.current) return;
        if (idx >= chunks.length) {
          onDone();
          return;
        }

        playTtsChunk(
          chunks[idx],
          playbackRate,
          () => {
            if (sequenceCancelledRef.current) return;
            if (idx + 1 < chunks.length) {
              pendingTimerRef.current = window.setTimeout(
                () => playChunkAt(idx + 1),
                120
              );
            } else {
              onDone();
            }
          },
          onFail,
          'direct'
        );
      };

      playChunkAt(0);
    },
    [playTtsChunk]
  );

  const speak = useCallback(
    (text: string, options: SpeakOptions = {}) => {
      const cleanedText = text.trim();
      if (!cleanedText) return;

      clearPendingTimer();
      stopAudioElement();
      sequenceCancelledRef.current = false;
      setErrorMsg(null);

      if (isSpeechSupported()) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }

      const targetId = options.id ?? cleanedText;
      setActiveId(targetId);

      const finish = () => {
        setActiveId((prev) => (prev === targetId ? null : prev));
        options.onEnd?.();
      };

      const failAll = () => {
        setActiveId((prev) => (prev === targetId ? null : prev));
        const msg =
          'Gagal memutar audio Jepang. Periksa koneksi internet Anda lalu coba lagi.';
        setErrorMsg(msg);
        options.onError?.(msg);
      };

      const runHtml5Fallback = () => {
        playWithHtml5Audio(cleanedText, options.rate, finish, failAll);
      };

      const jaVoice = getPreferredJapaneseVoice();
      if (!isSpeechSupported() || !jaVoice || webSpeechFailedRef.current) {
        runHtml5Fallback();
        return;
      }

      try {
        const utterance = new SpeechSynthesisUtterance(cleanedText);
        utterance.lang = 'ja-JP';
        utterance.voice = jaVoice;
        utterance.rate = options.rate ?? 0.95;
        utterance.pitch = options.pitch ?? 1.0;

        let handled = false;

        utterance.onend = () => {
          if (handled || sequenceCancelledRef.current) return;
          handled = true;
          finish();
        };

        utterance.onerror = (event) => {
          if (event.error === 'interrupted' || event.error === 'canceled') {
            return;
          }
          if (handled || sequenceCancelledRef.current) return;
          handled = true;
          webSpeechFailedRef.current = true;
          runHtml5Fallback();
        };

        window.speechSynthesis.speak(utterance);
      } catch {
        webSpeechFailedRef.current = true;
        runHtml5Fallback();
      }
    },
    [clearPendingTimer, playWithHtml5Audio, stopAudioElement]
  );

  const speakSequence = useCallback(
    (items: SpeechSequenceItem[], onComplete?: () => void) => {
      if (!items.length) {
        onComplete?.();
        return;
      }

      clearPendingTimer();
      stopAudioElement();
      sequenceCancelledRef.current = false;
      setErrorMsg(null);

      if (isSpeechSupported()) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }

      const playAt = (index: number) => {
        if (sequenceCancelledRef.current || index >= items.length) {
          setActiveId(null);
          if (!sequenceCancelledRef.current) {
            onComplete?.();
          }
          return;
        }

        const current = items[index];
        setActiveId(current.id);

        const advance = () => {
          if (sequenceCancelledRef.current) return;
          pendingTimerRef.current = window.setTimeout(
            () => playAt(index + 1),
            320
          );
        };

        const failAll = () => {
          setActiveId(null);
          setErrorMsg(
            'Gagal memutar percakapan. Periksa koneksi internet Anda lalu coba lagi.'
          );
        };

        const runHtml5Fallback = () => {
          playWithHtml5Audio(current.text, current.rate ?? 0.92, advance, failAll);
        };

        const jaVoice = getPreferredJapaneseVoice();
        if (!isSpeechSupported() || !jaVoice || webSpeechFailedRef.current) {
          runHtml5Fallback();
          return;
        }

        try {
          const utterance = new SpeechSynthesisUtterance(current.text);
          utterance.lang = 'ja-JP';
          utterance.voice = jaVoice;
          utterance.rate = current.rate ?? 0.92;
          utterance.pitch = current.pitch ?? 1.0;

          let handled = false;

          utterance.onend = () => {
            if (handled || sequenceCancelledRef.current) return;
            handled = true;
            advance();
          };

          utterance.onerror = (event) => {
            if (event.error === 'interrupted' || event.error === 'canceled') {
              return;
            }
            if (handled || sequenceCancelledRef.current) return;
            handled = true;
            webSpeechFailedRef.current = true;
            runHtml5Fallback();
          };

          window.speechSynthesis.speak(utterance);
        } catch {
          webSpeechFailedRef.current = true;
          runHtml5Fallback();
        }
      };

      playAt(0);
    },
    [clearPendingTimer, playWithHtml5Audio, stopAudioElement]
  );

  return {
    supported,
    hasJaVoice,
    activeId,
    errorMsg,
    speak,
    speakSequence,
    stop,
    clearError: () => setErrorMsg(null),
  };
}
