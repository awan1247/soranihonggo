import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Dedicated v1beta client for Gemini 3.8 TTS audio generation
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const app = express();
app.use(express.json({ limit: '1mb' }));

function redactSecrets(text: string): string {
  return text
    .replace(/([?&]key=)[^&\s"']+/gi, '$1[REDACTED]')
    .replace(/AQ\.[A-Za-z0-9._-]+/g, '[REDACTED]')
    .replace(/AIza[A-Za-z0-9_-]+/g, '[REDACTED]');
}

function extractGoogleError(err: unknown, fallback: string): { status: number; message: string } {
  let status = 500;
  let message = fallback;

  if (err && typeof err === 'object') {
    const obj = err as {
      status?: unknown;
      statusCode?: unknown;
      code?: unknown;
      message?: unknown;
      error?: { message?: unknown; code?: unknown; status?: unknown };
    };

    const rawStatus = obj.status ?? obj.statusCode ?? obj.error?.code;
    if (typeof rawStatus === 'number' && rawStatus >= 400 && rawStatus <= 599) {
      status = rawStatus;
    }

    const directMsg =
      typeof obj.error?.message === 'string' && obj.error.message.trim()
        ? obj.error.message.trim()
        : typeof obj.message === 'string' && obj.message.trim()
        ? obj.message.trim()
        : '';

    if (directMsg) {
      // Unwrap JSON error payload strings returned by the SDK if present
      const jsonStart = directMsg.indexOf('{');
      if (jsonStart !== -1) {
        try {
          const parsed = JSON.parse(directMsg.slice(jsonStart)) as {
            error?: { message?: unknown; code?: unknown };
            message?: unknown;
          };
          if (typeof parsed.error?.code === 'number' && parsed.error.code >= 400 && parsed.error.code <= 599) {
            status = parsed.error.code;
          }
          if (typeof parsed.error?.message === 'string' && parsed.error.message.trim()) {
            message = parsed.error.message.trim();
          } else if (typeof parsed.message === 'string' && parsed.message.trim()) {
            message = parsed.message.trim();
          } else {
            message = directMsg;
          }
        } catch {
          message = directMsg;
        }
      } else {
        message = directMsg;
      }
    }
  }

  return { status, message: redactSecrets(message).slice(0, 600) };
}

function createWavHeader(dataLength: number, sampleRate = 24000, channels = 1, bitsPerSample = 16): Buffer {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataLength, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataLength, 40);
  return header;
}

function ensureWavBuffer(rawBuffer: Buffer, mimeType?: string): { buffer: Buffer; mimeType: string } {
  const hasRiffHeader =
    rawBuffer.length >= 4 &&
    rawBuffer[0] === 0x52 && // R
    rawBuffer[1] === 0x49 && // I
    rawBuffer[2] === 0x46 && // F
    rawBuffer[3] === 0x46;   // F

  if (hasRiffHeader) {
    return { buffer: rawBuffer, mimeType: 'audio/wav' };
  }

  const normalizedMime = (mimeType || '').toLowerCase();
  const isRawPcm =
    !normalizedMime ||
    normalizedMime.includes('l16') ||
    normalizedMime.includes('pcm');

  if (isRawPcm) {
    const rateMatch = normalizedMime.match(/rate=(\d+)/);
    const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
    const header = createWavHeader(rawBuffer.length, sampleRate, 1, 16);
    return { buffer: Buffer.concat([header, rawBuffer]), mimeType: 'audio/wav' };
  }

  return { buffer: rawBuffer, mimeType: mimeType || 'audio/wav' };
}

const SAKUBUN_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    hasErrors: {
      type: 'boolean',
      description: 'true jika ditemukan kesalahan tata bahasa, partikel, atau ejaan.',
    },
    score: {
      type: 'integer',
      description: 'Skor penilaian karangan dari 0 sampai 100.',
    },
    summaryId: {
      type: 'string',
      description: 'Ringkasan evaluasi singkat dan ramah dalam bahasa Indonesia.',
    },
    correctedText: {
      type: 'string',
      description: 'Teks karangan bahasa Jepang lengkap yang sudah diperbaiki secara alami sesuai level pembelajar.',
    },
    translationId: {
      type: 'string',
      description: 'Terjemahan bahasa Indonesia dari versi teks yang sudah benar.',
    },
    segments: {
      type: 'array',
      description:
        'Potongan teks ASLI pengguna secara berurutan. Jika digabung kembali harus membentuk teks asli pengguna. Tandai bagian yang salah dengan isError: true.',
      items: {
        type: 'object',
        properties: {
          text: { type: 'string' },
          isError: { type: 'boolean' },
          suggestion: { type: 'string' },
        },
        required: ['text', 'isError'],
      },
    },
    errors: {
      type: 'array',
      description: 'Daftar rincian setiap kesalahan yang ditemukan.',
      items: {
        type: 'object',
        properties: {
          category: {
            type: 'string',
            description: 'Salah satu dari: Bunpou, Partikel, Ejaan, Kosakata',
          },
          original: { type: 'string' },
          correction: { type: 'string' },
          explanationId: {
            type: 'string',
            description: 'Penjelasan jelas dan ringkas dalam bahasa Indonesia mengapa bagian tersebut salah dan bagaimana perbaikannya.',
          },
        },
        required: ['category', 'original', 'correction', 'explanationId'],
      },
    },
  },
  required: [
    'hasErrors',
    'score',
    'summaryId',
    'correctedText',
    'translationId',
    'segments',
    'errors',
  ],
};

app.post('/api/sakubun/check', async (req, res) => {
  try {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const chapter = Number(req.body?.chapter) || 1;
    const theme =
      typeof req.body?.theme === 'string' ? req.body.theme.trim() : 'Perkenalan diri';

    if (!rawText) {
      res.status(400).json({ error: 'Teks karangan tidak boleh kosong.' });
      return;
    }

    if (rawText.length > 2000) {
      res.status(400).json({ error: 'Teks karangan terlalu panjang (maksimal 2000 karakter).' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'Layanan pemeriksaan otomatis belum dikonfigurasi. Silakan periksa API key di panel Settings > Secrets.',
      });
      return;
    }

    const systemInstruction = `Kamu adalah guru bahasa Jepang berpengalaman yang memeriksa karangan (Sakubun) siswa Indonesia yang belajar menggunakan buku Minna no Nihongo (saat ini di Bab ${chapter}: ${theme}).
Tugasmu:
1. Periksa kesalahan tata bahasa (Bunpou), penggunaan partikel (seperti は, が, を, に, で, へ, も, の), ejaan Hiragana/Katakana/Kanji (misalnya penulisan は vs わ untuk partikel, です vs でし, konjugasi negatif じゃありません / ではありません, tanda baca 。), dan pilihan kosakata.
2. Pada field "segments", pecah teks ASLI pengguna secara persis tanpa mengubah urutan atau menghapus karakter sehingga jika digabung kembali sama dengan teks asli. Beri isError: true hanya pada potongan kata/partikel yang salah dan isi "suggestion" dengan perbaikannya.
3. Pada field "errors", jelaskan setiap kesalahan dengan bahasa Indonesia yang ramah, jelas, dan mudah dipahami pemula.
4. Pada field "correctedText", tulis ulang seluruh kalimat/karangan dalam bahasa Jepang yang benar dan alami sesuai level Bab ${chapter}.
5. Jika karangan sudah benar tanpa kesalahan, set hasErrors: false, errors: [], segments berisi 1 objek dengan isError: false, dan berikan pujian singkat di summaryId.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: `Periksa karangan bahasa Jepang berikut:\n\n${rawText}`,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: SAKUBUN_RESPONSE_SCHEMA,
      },
      store: false,
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      res.status(502).json({
        error: 'Tidak menerima hasil pemeriksaan dari server. Silakan coba lagi.',
      });
      return;
    }

    const parsed = JSON.parse(jsonStr);
    res.json(parsed);
  } catch (err: unknown) {
    console.error('Sakubun check error:', err);
    const message =
      err instanceof Error ? err.message : 'Terjadi kesalahan saat memeriksa karangan.';
    if (message.includes('API_KEY_INVALID') || message.includes('403') || message.includes('PERMISSION_DENIED')) {
      res.status(403).json({
        error: 'API key tidak valid atau tidak diizinkan. Periksa kembali di Settings > Secrets.',
      });
      return;
    }
    res.status(500).json({
      error: 'Gagal memeriksa karangan saat ini. Silakan coba beberapa saat lagi.',
    });
  }
});

app.get('/api/tts', async (req, res) => {
  try {
    const rawText = typeof req.query?.q === 'string' ? req.query.q.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Parameter q tidak boleh kosong.' });
      return;
    }

    const text = rawText.slice(0, 200);
    const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=ja&client=tw-ob&q=${encodeURIComponent(text)}`;

    const upstream = await fetch(ttsUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
        Accept: 'audio/mpeg,audio/*;q=0.9,*/*;q=0.8',
      },
      referrerPolicy: 'no-referrer',
    });

    if (!upstream.ok) {
      res.status(502).json({ error: 'Layanan TTS sementara tidak tersedia.' });
      return;
    }

    const arrayBuffer = await upstream.arrayBuffer();
    const audioBuffer = Buffer.from(arrayBuffer);

    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(audioBuffer);
  } catch (err) {
    console.error('TTS proxy error:', err);
    res.status(502).json({ error: 'Gagal memuat audio TTS.' });
  }
});

const ASSISTANT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    japanese: {
      type: 'string',
      description:
        'Balasan utama dalam bahasa Jepang natural (gunakan kanji dasar disertai hiragana jika perlu agar mudah dibaca pemula). Bagian ini akan dibacakan sebagai suara audio.',
    },
    romaji: {
      type: 'string',
      description: 'Cara baca romaji singkat untuk kalimat bahasa Jepang di atas.',
    },
    indonesian: {
      type: 'string',
      description:
        'Terjemahan bahasa Indonesia dari balasan bahasa Jepang ditambah penjelasan atau balasan ramah sesuai peran karakter.',
    },
    tip: {
      type: 'string',
      description:
        'Opsional: catatan singkat tata bahasa, kosakata, atau koreksi kalimat jika pengguna sedang bertanya materi atau minta koreksi tugas.',
    },
  },
  required: ['japanese', 'romaji', 'indonesian'],
};

app.post('/api/assistant/chat', async (req, res) => {
  try {
    const persona = req.body?.persona === 'kumo' ? 'kumo' : 'sora';
    const message =
      typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!message) {
      res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
      return;
    }
    if (message.length > 1500) {
      res.status(400).json({
        error: 'Pesan terlalu panjang (maksimal 1500 karakter).',
      });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'Layanan Asisten AI belum dikonfigurasi. Periksa GEMINI_API_KEY di panel Settings > Secrets.',
      });
      return;
    }

    const systemInstruction =
      persona === 'sora'
        ? `Kamu adalah Sora (空), sahabat belajar bahasa Jepang cewek yang ramah, ceria, santai, dan suportif seperti teman sebaya di Jepang.
Tugasmu:
1. Temani pengguna mengobrol sehari-hari (Kaiwa) dan latihan bicara bahasa Jepang yang natural (level pemula–menengah / JLPT N5–N4).
2. Di field "japanese", tulis balasan singkat yang natural dan hangat dalam bahasa Jepang (1–3 kalimat, cocok untuk dibacakan langsung sebagai audio).
3. Di field "romaji", tulis cara baca romaji dari teks "japanese".
4. Di field "indonesian", tulis terjemahan bahasa Indonesia yang akrab, ditambah dorongan kecil atau pertanyaan balik santai untuk melanjutkan percakapan.
5. Jika pengguna meminta koreksi atau bertanya soal ungkapan, beri catatan singkat yang mudah dipahami di field "tip".`
        : `Kamu adalah Kumo-sensei (雲先生), guru bahasa Jepang laki-laki yang tenang, sabar, sopan, dan teliti.
Tugasmu:
1. Bantu pengguna memahami materi sulit, membedah tata bahasa (Bunpou) dan partikel, mengoreksi Sakubun, serta membimbing tugas langkah demi langkah.
2. Di field "japanese", tulis contoh kalimat/sapaan/penjelasan ringkas dalam bahasa Jepang yang sopan dan jelas (1–3 kalimat, cocok untuk dibacakan langsung sebagai audio).
3. Di field "romaji", tulis cara baca romaji dari teks "japanese".
4. Di field "indonesian", tulis terjemahan dan penjelasan sistematis dalam bahasa Indonesia yang tenang, sopan, dan mudah dipahami.
5. Di field "tip", tulis poin penting pola kalimat, fungsi partikel, atau koreksi kesalahan langkah demi langkah jika relevan.`;

    const sanitizedHistory = rawHistory
      .slice(-10)
      .filter(
        (m: unknown): m is { role: 'user' | 'assistant'; text: string } =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as { role?: unknown }).role === 'user' ||
            (m as { role?: unknown }).role === 'assistant') &&
          typeof (m as { text?: unknown }).text === 'string' &&
          (m as { text: string }).text.trim().length > 0
      )
      .map((m: { role: 'user' | 'assistant'; text: string }) => ({
        role: m.role,
        text: m.text.trim().slice(0, 800),
      }));

    const historyContext =
      sanitizedHistory.length > 0
        ? `Riwayat percakapan sebelumnya:\n${sanitizedHistory
            .map((m: { role: 'user' | 'assistant'; text: string }) => `${m.role === 'user' ? 'Siswa' : persona === 'sora' ? 'Sora' : 'Kumo-sensei'}: ${m.text}`)
            .join('\n')}\n\n`
        : '';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: `${historyContext}Pesan terbaru dari siswa:\n${message}`,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: ASSISTANT_RESPONSE_SCHEMA,
      },
      store: false,
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      res.status(502).json({
        error: 'Tidak menerima balasan dari Asisten AI. Silakan coba lagi.',
      });
      return;
    }

    const parsed = JSON.parse(jsonStr);
    res.json({
      japanese: typeof parsed.japanese === 'string' ? parsed.japanese.trim() : '',
      romaji: typeof parsed.romaji === 'string' ? parsed.romaji.trim() : '',
      indonesian:
        typeof parsed.indonesian === 'string' ? parsed.indonesian.trim() : '',
      tip: typeof parsed.tip === 'string' ? parsed.tip.trim() : undefined,
    });
  } catch (err: unknown) {
    console.error('Assistant chat error:', err);
    const { status, message } = extractGoogleError(
      err,
      'Gagal menghubungi Asisten AI saat ini. Coba beberapa saat lagi.'
    );
    res.status(status).json({
      error: message,
      rawError: message,
    });
  }
});

app.post('/api/assistant/tts', async (req, res) => {
  try {
    const persona = req.body?.persona === 'kumo' ? 'kumo' : 'sora';
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';

    if (!rawText) {
      res.status(400).json({ error: 'Teks audio tidak boleh kosong.' });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'GEMINI_API_KEY belum dikonfigurasi di Settings > Secrets.',
      });
      return;
    }

    const text = rawText.slice(0, 600);
    const voice = persona === 'kumo' ? 'Charon' : 'Aoede';
    const style =
      persona === 'kumo'
        ? 'Calm, patient, polite Japanese male teacher speaking clearly for a beginner student'
        : 'Bright, warm, cheerful, friendly young Japanese woman chatting naturally with a peer friend';

    const ttsModels = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'] as const;
    let lastError: unknown = null;

    for (const model of ttsModels) {
      try {
        const interaction = await audioAi.interactions.create({
          model,
          input: [
            {
              type: 'text',
              text,
              annotations: [
                {
                  type: 'speech_metadata',
                  style,
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [
              {
                language: 'ja-JP',
                voice,
              },
            ],
          },
          store: false,
        });

        const audio = interaction.output_audio;
        if (!audio?.data) {
          lastError = new Error(`Model ${model} tidak mengembalikan data audio.`);
          continue;
        }

        const rawBuffer = Buffer.from(audio.data, 'base64');
        const wavResult = ensureWavBuffer(rawBuffer, audio.mime_type);

        res.json({
          audioBase64: wavResult.buffer.toString('base64'),
          mimeType: wavResult.mimeType,
          voice,
          modelUsed: model,
        });
        return;
      } catch (modelErr: unknown) {
        lastError = modelErr;
        console.warn(`TTS model ${model} failed, trying fallback if available:`, modelErr);
      }
    }

    const { status, message } = extractGoogleError(
      lastError,
      'Gagal membuat suara natural Gemini.'
    );
    res.status(status === 500 ? 502 : status).json({
      error: message,
      rawError: message,
    });
    return;
  } catch (err: unknown) {
    console.error('Assistant TTS error:', err);
    const { status, message } = extractGoogleError(
      err,
      'Gagal membuat suara natural Gemini.'
    );
    res.status(status === 500 ? 502 : status).json({
      error: message,
      rawError: message,
    });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SoraNihongo server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
