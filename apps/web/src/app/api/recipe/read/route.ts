/**
 * POST { image: base64, media_type, dish_id? } → ReadOutcome. The photo is read and dropped: it is
 * not stored, cached or logged.
 */
import { READ_MAX_BYTES, READ_MEDIA_TYPES, type ReadMediaType, type ReadOutcome } from '@/recipes/read-types';
import { readerFromEnv } from '@/server/recipe-reader';

const reply = (o: ReadOutcome, status = 200) => Response.json(o, { status, headers: { 'Cache-Control': 'no-store' } });

// Base64 is 4/3 the bytes, plus a little JSON around it.
const MAX_BODY = Math.ceil((READ_MAX_BYTES * 4) / 3) + 4096;

export async function POST(req: Request): Promise<Response> {
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY) return reply({ ok: false, error: 'too_large' }, 413);
  let body: unknown;
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return reply({ ok: false, error: 'too_large' }, 413);
    body = JSON.parse(raw);
  } catch {
    return reply({ ok: false, error: 'failed' }, 400);
  }
  const { image, media_type, dish_id } = (body ?? {}) as { image?: unknown; media_type?: unknown; dish_id?: unknown };
  if (typeof image !== 'string' || !image || !/^[A-Za-z0-9+/]+={0,2}$/.test(image) || !READ_MEDIA_TYPES.includes(media_type as ReadMediaType)) {
    return reply({ ok: false, error: 'failed' }, 400);
  }
  if ((image.length * 3) / 4 > READ_MAX_BYTES) return reply({ ok: false, error: 'too_large' }, 413);
  const dish = typeof dish_id === 'string' && /^[a-z0-9-]{1,60}$/.test(dish_id) ? dish_id : null;
  const outcome = await readerFromEnv().read({ data: image, media_type: media_type as ReadMediaType }, dish);
  return reply(outcome);
}
