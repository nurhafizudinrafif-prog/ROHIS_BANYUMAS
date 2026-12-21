import { randomUUID } from 'node:crypto';

export const PHOTO_KEY_PREFIX = 'rokaba:photo:';
const MAX_DATA_LENGTH = 1_400_000;
const MAX_BODY_LENGTH = MAX_DATA_LENGTH + 1024;
const PHOTO_ID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function decodePhoto(value) {
  if (typeof value !== 'string' || value.length > MAX_DATA_LENGTH) return null;
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return null;

  const [, type, encoded] = match;
  const bytes = Buffer.from(encoded, 'base64');
  const valid = type === 'image/jpeg'
    ? bytes.length > 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
    : type === 'image/png'
      ? bytes.subarray(0, 8).equals(PNG_SIGNATURE)
      : bytes.length >= 16 && bytes.toString('ascii', 0, 4) === 'RIFF' &&
        bytes.toString('ascii', 8, 12) === 'WEBP' &&
        ['VP8 ', 'VP8L', 'VP8X'].includes(bytes.toString('ascii', 12, 16));
  return valid ? { type, bytes } : null;
}

function sendJson(response, status, data) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(JSON.stringify(data));
}

async function readUploadBody(request) {
  if (request.body && typeof request.body === 'object') return request.body;
  const raw = request.body ?? await new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    request.on('data', chunk => {
      size += chunk.length;
      if (size <= MAX_BODY_LENGTH) chunks.push(chunk);
    });
    request.on('end', () => resolve(size <= MAX_BODY_LENGTH ? Buffer.concat(chunks).toString('utf8') : ''));
    request.on('error', reject);
  });
  if (typeof raw !== 'string' || raw.length > MAX_BODY_LENGTH) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function handlePhotoStorage(request, response, { photo, authorized, storage }) {
  try {
    if (request.method === 'GET') {
      if (typeof photo !== 'string' || !PHOTO_ID.test(photo)) {
        return sendJson(response, 404, { error: 'Foto tidak ditemukan.' });
      }
      if (!storage) return sendJson(response, 503, { error: 'Penyimpanan foto tidak tersedia.' });
      const entry = decodePhoto(await storage.read(photo));
      if (!entry) return sendJson(response, 404, { error: 'Foto tidak ditemukan.' });
      response.setHeader('Content-Type', entry.type);
      response.setHeader('X-Content-Type-Options', 'nosniff');
      response.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return response.end(entry.bytes);
    }

    if (request.method !== 'POST' || photo !== 'upload') {
      return sendJson(response, 405, { error: 'Operasi foto tidak didukung.' });
    }
    if (!authorized) return sendJson(response, 401, { error: 'Masuk kembali untuk mengunggah foto.' });
    if (!storage) return sendJson(response, 503, { error: 'Penyimpanan foto di server belum dikonfigurasi.' });

    const body = await readUploadBody(request);
    if (!decodePhoto(body?.image)) {
      return sendJson(response, 400, { error: 'Foto harus berupa JPG, PNG, atau WebP yang valid dan berukuran kecil.' });
    }
    const id = randomUUID();
    await storage.write(id, body.image);
    return sendJson(response, 201, { id });
  } catch {
    return sendJson(response, 500, { error: 'Server foto sedang bermasalah. Coba lagi.' });
  }
}
