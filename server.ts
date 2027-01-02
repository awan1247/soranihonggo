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

const app = express();
app.use(express.json({ limit: '1mb' }));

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
