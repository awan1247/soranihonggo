import { GoogleGenAI } from '@google/genai';

interface VercelLikeRequest {
  method?: string;
  body?: unknown;
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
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
      error?: { message?: unknown; code?: unknown };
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
      const jsonStart = directMsg.indexOf('{');
      if (jsonStart !== -1) {
        try {
          const parsed = JSON.parse(directMsg.slice(jsonStart)) as {
            error?: { message?: unknown; code?: unknown };
            message?: unknown;
          };
          if (
            typeof parsed.error?.code === 'number' &&
            parsed.error.code >= 400 &&
            parsed.error.code <= 599
          ) {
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

function parseBody(rawBody: unknown): Record<string, unknown> {
  if (!rawBody) return {};
  if (typeof rawBody === 'string') {
    try {
      const parsed = JSON.parse(rawBody);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return typeof rawBody === 'object' ? (rawBody as Record<string, unknown>) : {};
}

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(405).json({ error: 'Method Not Allowed. Gunakan POST.' });
    return;
  }

  try {
    const body = parseBody(req.body);
    const persona = body.persona === 'kumo' ? 'kumo' : 'sora';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const rawHistory = Array.isArray(body.history) ? body.history : [];

    if (!message) {
      res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
      return;
    }
    if (message.length > 1500) {
      res.status(400).json({ error: 'Pesan terlalu panjang (maksimal 1500 karakter).' });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'Layanan Asisten AI belum dikonfigurasi. Periksa GEMINI_API_KEY di Environment Variables server.',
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
            .map(
              (m: { role: 'user' | 'assistant'; text: string }) =>
                `${m.role === 'user' ? 'Siswa' : persona === 'sora' ? 'Sora' : 'Kumo-sensei'}: ${m.text}`
            )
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
    res.status(200).json({
      japanese: typeof parsed.japanese === 'string' ? parsed.japanese.trim() : '',
      romaji: typeof parsed.romaji === 'string' ? parsed.romaji.trim() : '',
      indonesian: typeof parsed.indonesian === 'string' ? parsed.indonesian.trim() : '',
      tip: typeof parsed.tip === 'string' ? parsed.tip.trim() : undefined,
    });
  } catch (err: unknown) {
    console.error('Vercel chat handler error:', err);
    const { status, message } = extractGoogleError(
      err,
      'Gagal menghubungi Asisten AI saat ini. Coba beberapa saat lagi.'
    );
    res.status(status).json({
      error: message,
      rawError: message,
    });
  }
}
