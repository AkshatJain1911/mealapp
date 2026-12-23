/** GET ?back=/groceries → Swiggy's own sign-in page. */
import { authorizeUrl, randomString, registerClient } from '@mealapp/providers';
import { CookieJar, redirectUri, sameOrigin, swiggyBase } from '@/server/swiggy-session';

/** Pages of this app only: never a redirect to somewhere else. */
const pathOf = (raw: string | null): string => (raw && /^\/[a-z0-9-]*(\?[\w=&-]*)?$/i.test(raw) ? raw : '/groceries');

export async function GET(req: Request): Promise<Response> {
  const back = pathOf(new URL(req.url).searchParams.get('back'));
  const jar = new CookieJar(req);
  const go = (to: string) => {
    const headers = new Headers({ Location: to, 'Cache-Control': 'no-store' });
    jar.on(headers);
    return new Response(null, { status: 302, headers });
  };
  const failed = (why: string) => go(`${back}${back.includes('?') ? '&' : '?'}instamart=${why}`);
  if (!sameOrigin(req)) return failed('failed');
  const redirect = redirectUri(req);
  if (!redirect) return failed('here');
  try {
    const client_id = await registerClient(redirect, { base: swiggyBase() });
    const flow = { state: randomString(16), verifier: randomString(), client_id, back };
    jar.flow(flow);
    return go(await authorizeUrl({ clientId: client_id, redirectUri: redirect, state: flow.state, verifier: flow.verifier, base: swiggyBase() }));
  } catch {
    return failed('failed');
  }
}
