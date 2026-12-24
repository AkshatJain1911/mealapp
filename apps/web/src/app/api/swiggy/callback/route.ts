/** GET: back from Swiggy's sign-in page, with a code to exchange for this user's tokens. */
import { exchangeCode } from '@mealapp/providers';
import { CookieJar, cookiesOf, flowOf, redirectUri, swiggyBase } from '@/server/swiggy-session';

export async function GET(req: Request): Promise<Response> {
  const q = new URL(req.url).searchParams;
  const jar = new CookieJar(req);
  const flow = flowOf(cookiesOf(req));
  const redirect = redirectUri(req);
  const code = q.get('code');
  jar.flow(null);
  let how = 'failed';
  if (flow && redirect && code && q.get('state') === flow.state) {
    try {
      jar.tokens(await exchangeCode({ clientId: flow.client_id, redirectUri: redirect, code, verifier: flow.verifier }, { base: swiggyBase() }));
      how = 'connected';
    } catch {
      // Said on the page they came from.
    }
  }
  const back = flow?.back ?? '/groceries';
  const headers = new Headers({ Location: `${back}${back.includes('?') ? '&' : '?'}instamart=${how}`, 'Cache-Control': 'no-store' });
  jar.on(headers);
  return new Response(null, { status: 302, headers });
}
