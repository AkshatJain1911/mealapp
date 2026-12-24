import { SwiggyError } from '@mealapp/providers';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET as callback } from '@/app/api/swiggy/callback/route';
import { POST as cart } from '@/app/api/swiggy/cart/route';
import { GET as connect } from '@/app/api/swiggy/connect/route';
import { POST as quote } from '@/app/api/swiggy/quote/route';
import { CookieJar, accessOf, cookiesOf, withSwiggy } from './swiggy-session';

const HOME = 'http://localhost:3000';
const DAY = 86_400;
const now = () => Math.floor(Date.now() / 1000);

const req = (path: string, o: { cookie?: string; body?: unknown; origin?: string; host?: string } = {}) => {
  const host = o.host ?? 'localhost:3000';
  return new Request(`http://${host}${path}`, {
    headers: { host, ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.origin ? { origin: o.origin } : {}) },
    ...(o.body === undefined ? {} : { method: 'POST', body: JSON.stringify(o.body) }),
  });
};
const linesOf = (jar: CookieJar) => {
  const h = new Headers();
  jar.on(h);
  return h.getSetCookie();
};
/** What the browser would send back after these Set-Cookie lines. */
const sentBack = (lines: string[]) => lines.filter((l) => !l.includes('Max-Age=0')).map((l) => l.split(';')[0]).join('; ');
const signedIn = (access: string, refresh: string | null, expires_at: number) => {
  const jar = new CookieJar(req('/'));
  jar.tokens({ access_token: access, refresh_token: refresh, expires_at });
  return sentBack(linesOf(jar));
};
/** A stand-in for Swiggy's sign-in: counts the calls to each path. */
const swiggy = (token: () => Response = () => Response.json({ access_token: 'new', refresh_token: 'r2', expires_in: 5 * DAY })) => {
  const calls: string[] = [];
  vi.stubGlobal('fetch', async (url: string | URL | Request) => {
    const path = new URL(String(url)).pathname;
    calls.push(path);
    return path === '/auth/register' ? Response.json({ client_id: 'c' }) : token();
  });
  return calls;
};
afterEach(() => vi.unstubAllGlobals());

describe('signing in', () => {
  it('goes to Swiggy’s own page and comes back to where the user was', async () => {
    swiggy();
    const out = await connect(req('/api/swiggy/connect?back=%2Fgroceries%3Fsetup%3D1'));
    const to = new URL(out.headers.get('location')!);
    expect(to.origin + to.pathname).toBe('https://mcp.swiggy.com/auth/authorize');
    expect(to.searchParams.get('redirect_uri')).toBe(`${HOME}/api/swiggy/callback`);
    const back = await callback(req(`/api/swiggy/callback?code=k&state=${to.searchParams.get('state')}`, { cookie: sentBack(out.headers.getSetCookie()) }));
    expect(back.headers.get('location')).toBe('/groceries?setup=1&instamart=connected');
    expect(accessOf(cookiesOf(req('/', { cookie: sentBack(back.headers.getSetCookie()) })))).toBe('new');
  });

  it('never sends the user to another site', async () => {
    swiggy();
    for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example']) {
      const out = await connect(req(`/api/swiggy/connect?back=${encodeURIComponent(bad)}`));
      expect(decodeURIComponent(sentBack(out.headers.getSetCookie()))).toContain('"back":"/groceries"');
    }
  });

  it('says so on an address Swiggy won’t return to', async () => {
    const calls = swiggy();
    const out = await connect(req('/api/swiggy/connect?back=/groceries', { host: '192.168.1.5:3000' }));
    expect(out.headers.get('location')).toBe('/groceries?instamart=here');
    expect(calls).toEqual([]);
  });

  it('refuses a return that this browser didn’t start', async () => {
    const calls = swiggy();
    const out = await connect(req('/api/swiggy/connect'));
    for (const cookie of [undefined, sentBack(out.headers.getSetCookie())]) {
      const back = await callback(req('/api/swiggy/callback?code=k&state=someone-else', cookie ? { cookie } : {}));
      expect(back.headers.get('location')).toBe('/groceries?instamart=failed');
    }
    expect(calls).not.toContain('/auth/token');
  });
});

describe('the tokens', () => {
  it('are out of reach of scripts, go only to /api/swiggy, and survive being long', () => {
    const long = 'x'.repeat(9000);
    const jar = new CookieJar(req('/'));
    jar.tokens({ access_token: long, refresh_token: 'r', expires_at: 1 });
    for (const l of linesOf(jar)) {
      expect(l).toMatch(/; Path=\/api\/swiggy; .*HttpOnly; SameSite=Lax/);
      expect(l.length).toBeLessThan(4096);
    }
    expect(accessOf(cookiesOf(req('/', { cookie: sentBack(linesOf(jar)) })))).toBe(long);
  });

  it('are refreshed once for requests made together', async () => {
    const calls = swiggy();
    const cookie = signedIn('old', 'once', now() + DAY);
    const used = await Promise.all([1, 2, 3].map(() => withSwiggy(req('/', { cookie }), new CookieJar(req('/')), async (o) => o.token)));
    expect(used).toEqual(['new', 'new', 'new']);
    expect(calls).toEqual(['/auth/token']);
  });

  it('are left alone while they have days to run', async () => {
    const calls = swiggy();
    expect(await withSwiggy(req('/', { cookie: signedIn('old', 'days-left', now() + 4 * DAY) }), new CookieJar(req('/')), async (o) => o.token)).toBe('old');
    expect(calls).toEqual([]);
  });

  it('are used while they still work, even when refreshing fails', async () => {
    swiggy(() => new Response('{}', { status: 503 }));
    expect(await withSwiggy(req('/', { cookie: signedIn('old', 'fails', now() + DAY) }), new CookieJar(req('/')), async (o) => o.token)).toBe('old');
  });

  it('are refreshed and the call made again when Swiggy refuses them early', async () => {
    swiggy();
    const cookie = signedIn('old', 'refused', now() + 4 * DAY);
    const token = await withSwiggy(req('/', { cookie }), new CookieJar(req('/')), async (o) => {
      if (o.token === 'old') throw new SwiggyError('auth', 'expired');
      return o.token;
    });
    expect(token).toBe('new');
  });
});

describe('what a page may ask', () => {
  const items = [{ id: 'onion', name: 'Onions', unit: 'g', amount: 1000 }];

  it('is refused from another site', async () => {
    for (const ask of [quote, cart]) expect((await ask(req('/api/swiggy/x', { body: { items }, origin: 'https://evil.example' }))).status).toBe(403);
  });

  it('needs a sign-in, and clears a dead one', async () => {
    const out = await quote(req('/api/swiggy/quote', { body: { items }, origin: HOME }));
    expect([out.status, await out.json()]).toEqual([401, { need: 'connect' }]);
    expect(out.headers.getSetCookie().find((l) => l.startsWith('sw_access.0='))).toContain('Max-Age=0');
  });

  it('must make sense before anything is sent to Swiggy', async () => {
    const calls = swiggy();
    const cookie = `${signedIn('t', null, now() + 4 * DAY)}; sw_address=a1`;
    const line = { id: 'onion', spin_id: 's', sku_id: 'k', count: 1 };
    for (const bad of [[], [{ ...line, count: 0 }], [{ ...line, count: 1.5 }], [{ ...line, sku_id: '<x>' }], 'onion']) {
      expect((await cart(req('/api/swiggy/cart', { cookie, body: { items: bad }, origin: HOME }))).status).toBe(400);
    }
    expect(calls).toEqual([]);
  });
});
