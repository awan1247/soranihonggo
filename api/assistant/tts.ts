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

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const TTS_MODELS = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'] as const;

function redactSecrets(text: string): string {
  return text
    .replace(/([?&]key=)[^&\s"']+/gi, '$1[REDACTED]')
    .replace(/AQ\.[A-Za-z0-9._-]+/g, '[REDACTED]')
    .replace(/AIza[A-Za-z0-9_-]+/g, '[REDACTED]');
}

function extractGoogleError(err: unknown, fallback: string): { status: number; message: string } {
  let status = 502;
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

function createWavHeader(
  dataLength: number,
  sampleRate = 24000,
  channels = 1,
  bitsPerSample = 16
): Buffer {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataLength, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataLength, 40);
  return header;
}

function ensureWavBuffer(
  rawBuffer: Buffer,
  mimeType?: string
): { buffer: Buffer; mimeType: string } {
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
    !normalizedMime || normalizedMime.includes('l16') || normalizedMime.includes('pcm');

  if (isRawPcm) {
    const rateMatch = normalizedMime.match(/rate=(\d+)/);
    const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
    const header = createWavHeader(rawBuffer.length, sampleRate, 1, 16);
    return { buffer: Buffer.concat([header, rawBuffer]), mimeType: 'audio/wav' };
  }

  return { buffer: rawBuffer, mimeType: mimeType || 'audio/wav' };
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
    const rawText = typeof body.text === 'string' ? body.text.trim() : '';

    if (!rawText) {
      res.status(400).json({ error: 'Teks audio tidak boleh kosong.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'GEMINI_API_KEY belum dikonfigurasi di Environment Variables server.',
      });
      return;
    }

    const text = rawText.slice(0, 600);
    const voice = persona === 'kumo' ? 'Charon' : 'Aoede';
    const style =
      persona === 'kumo'
        ? 'Calm, patient, polite Japanese male teacher speaking clearly for a beginner student'
        : 'Bright, warm, cheerful, friendly young Japanese woman chatting naturally with a peer friend';

    let lastError: unknown = null;
    for (const model of TTS_MODELS) {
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

        res.status(200).json({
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
  } catch (err: unknown) {
    console.error('Vercel TTS handler error:', err);
    const { status, message } = extractGoogleError(
      err,
      'Gagal membuat suara natural Gemini.'
    );
    res.status(status === 500 ? 502 : status).json({
      error: message,
      rawError: message,
    });
  }
}
