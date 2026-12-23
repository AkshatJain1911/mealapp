/** GET: the user's saved addresses, shown to pick from and never stored. POST { id }: deliver there. */
import { getAddresses } from '@mealapp/providers';
import { CookieJar, addressOf, cookiesOf, failure, reply, sameOrigin, withSwiggy } from '@/server/swiggy-session';
import { bodyOf } from '@/server/swiggy-input';

export async function GET(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return reply({ error: 'failed' }, 403);
  const jar = new CookieJar(req);
  try {
    const { addresses } = await withSwiggy(req, jar, getAddresses);
    return reply({ addresses, use: addressOf(cookiesOf(req)) }, 200, jar);
  } catch (e) {
    return failure(e, jar);
  }
}

export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return reply({ error: 'failed' }, 403);
  const id = (await bodyOf(req))?.id;
  if (typeof id !== 'string' || !/^[\w.:-]{1,120}$/.test(id)) return reply({ error: 'failed' }, 400);
  const jar = new CookieJar(req);
  jar.address(id);
  return reply({ ok: true }, 200, jar);
}
