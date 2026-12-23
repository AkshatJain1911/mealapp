/** POST { items: CartLine[], mine: sku[] } → the user's own Instamart cart, filled. Nothing is ordered or paid. */
import { OtherAddressError, fillCart } from '@mealapp/providers';
import { CookieJar, addressOf, cookiesOf, failure, reply, sameOrigin, withSwiggy } from '@/server/swiggy-session';
import { bodyOf, linesOf, skusOf } from '@/server/swiggy-input';

export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return reply({ error: 'failed' }, 403);
  const jar = new CookieJar(req);
  const body = await bodyOf(req);
  const lines = linesOf(body?.items);
  const address = addressOf(cookiesOf(req));
  if (!lines || !address) return reply({ error: 'failed' }, 400);
  try {
    return reply(await withSwiggy(req, jar, (o) => fillCart(lines, address, skusOf(body?.mine), o)), 200, jar);
  } catch (e) {
    return e instanceof OtherAddressError ? reply({ error: 'other_address' }, 409, jar) : failure(e, jar);
  }
}
