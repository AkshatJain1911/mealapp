/** POST: signs out of Swiggy and forgets the tokens. */
import { signOut } from '@mealapp/providers';
import { CookieJar, accessOf, cookiesOf, reply, sameOrigin, swiggyBase } from '@/server/swiggy-session';

export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return reply({ error: 'failed' }, 403);
  const token = accessOf(cookiesOf(req));
  if (token) await signOut(token, { base: swiggyBase() });
  const jar = new CookieJar(req);
  jar.signedOut();
  return reply({ ok: true }, 200, jar);
}
