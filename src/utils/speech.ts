import { useCallback, useEffect, useRef, useState } from 'react';

export interface SpeakOptions {
  id?: string;
  rate?: number;
  pitch?: number;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function getPreferredJapaneseVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const exactJaJP = voices.find(
    (v) => v.lang.toLowerCase() === 'ja-jp' || v.lang.toLowerCase() === 'ja_jp'
  );
  if (exactJaJP) return exactJaJP;

  const anyJa = voices.find((v) => v.lang.toLowerCase().startsWith('ja'));
  return anyJa ?? null;
}

export function useJapaneseSpeech() {
  const [supported, setSupported] = useState<boolean>(() => isSpeechSupported());
  const [hasJaVoice, setHasJaVoice] = useState<boolean>(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const sequenceCancelledRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isSpeechSupported()) {
      setSupported(false);
      return;
    }

    const checkVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        setHasJaVoice(Boolean(getPreferredJapaneseVoice()));
      }
    };

    checkVoices();
    window.speechSynthesis.addEventListener('voiceschanged', checkVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', checkVoices);
      sequenceCancelledRef.current = true;
      window.speechSynthesis.cancel();
    };
  }, []);

  const stop = useCallback(() => {
    sequenceCancelledRef.current = true;
    if (isSpeechSupported()) {
      window.speechSynthesis.cancel();
    }
    setActiveId(null);
  }, []);

  const speak = useCallback((text: string, options: SpeakOptions = {}) => {
    if (!isSpeechSupported()) {
      const msg = 'Browser ini belum mendukung fitur audio (Web Speech API).';
      setErrorMsg(msg);
      options.onError?.(msg);
      return;
    }

    sequenceCancelledRef.current = true;
    window.speechSynthesis.cancel();
    setErrorMsg(null);

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ja-JP';
    utterance.rate = options.rate ?? 0.95;
    utterance.pitch = options.pitch ?? 1.0;

    const jaVoice = getPreferredJapaneseVoice();
    if (jaVoice) {
      utterance.voice = jaVoice;
    }

    const targetId = options.id ?? text;
    setActiveId(targetId);

    utterance.onend = () => {
      setActiveId((prev) => (prev === targetId ? null : prev));
      options.onEnd?.();
    };

    utterance.onerror = (event) => {
      if (event.error === 'interrupted' || event.error === 'canceled') {
        return;
      }
      setActiveId(null);
      const msg = 'Gagal memutar audio Jepang. Pastikan perangkat mendukung suara ja-JP.';
      setErrorMsg(msg);
      options.onError?.(msg);
    };

    window.speechSynthesis.speak(utterance);
  }, []);

  const speakSequence = useCallback(
    (
      items: { text: string; id: string; pitch?: number; rate?: number }[],
      onComplete?: () => void
    ) => {
      if (!isSpeechSupported()) {
        setErrorMsg('Browser ini belum mendukung fitur audio (Web Speech API).');
        return;
      }

      sequenceCancelledRef.current = false;
      window.speechSynthesis.cancel();
      setErrorMsg(null);

      const playAt = (index: number) => {
        if (sequenceCancelledRef.current || index >= items.length) {
          setActiveId(null);
          if (!sequenceCancelledRef.current) {
            onComplete?.();
          }
          return;
        }

        const current = items[index];
        const utterance = new SpeechSynthesisUtterance(current.text);
        utterance.lang = 'ja-JP';
        utterance.rate = current.rate ?? 0.92;
        utterance.pitch = current.pitch ?? 1.0;

        const jaVoice = getPreferredJapaneseVoice();
        if (jaVoice) {
          utterance.voice = jaVoice;
        }

        setActiveId(current.id);

        utterance.onend = () => {
          if (!sequenceCancelledRef.current) {
            window.setTimeout(() => playAt(index + 1), 320);
          }
        };

        utterance.onerror = (event) => {
          if (event.error === 'interrupted' || event.error === 'canceled') {
            return;
          }
          setActiveId(null);
          setErrorMsg('Gagal memutar percakapan. Pastikan suara ja-JP tersedia di perangkat.');
        };

        window.speechSynthesis.speak(utterance);
      };

      playAt(0);
    },
    []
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
