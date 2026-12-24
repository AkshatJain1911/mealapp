/**
 * SERVER ONLY. One browser's Swiggy session. The tokens live in httpOnly cookies that only /api/swiggy
 * receives, so no script on a page can read them; they are never logged, and never sent anywhere but Swiggy.
 */
import { SWIGGY_BASE, SwiggyError, refreshTokens, type CallOptions, type Tokens } from '@mealapp/providers';

if (typeof window !== 'undefined') throw new Error('swiggy-session is server-only');

/** SWIGGY_MCP_URL points a test at a stand-in for Swiggy. */
export const swiggyBase = (): string => process.env.SWIGGY_MCP_URL || SWIGGY_BASE;

const PATH = '/api/swiggy';
const DAY = 86_400;
/** Swiggy's own limit for an idle session. */
const LASTS = 30 * DAY;
/** An expired token can't be refreshed, so it is refreshed well before. */
const REFRESH_WITHIN = 2 * DAY;
/** Browsers drop a cookie over about 4 KB, so a long token is split. */
const CHUNK = 3500;
const MOST_CHUNKS = 4;

const ACCESS = 'sw_access';
const REFRESH = 'sw_refresh';
const EXPIRES = 'sw_expires';
const ADDRESS = 'sw_address';
const FLOW = 'sw_flow';

export interface Flow { state: string; verifier: string; client_id: string; back: string }

// ─── Cookies ──────────────────────────────────────────────────────────────────────────────────

export function cookiesOf(req: Request): Map<string, string> {
  const out = new Map<string, string>();
  for (const part of (req.headers.get('cookie') ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i < 1) continue;
    try {
      out.set(part.slice(0, i).trim(), decodeURIComponent(part.slice(i + 1).trim()));
    } catch {
      // Not one of ours.
    }
  }
  return out;
}

export class CookieJar {
  private readonly lines: string[] = [];
  private readonly secure: string;
  constructor(req: Request) {
    this.secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  }
  set(name: string, value: string, maxAge: number): void {
    this.lines.push(`${name}=${encodeURIComponent(value)}; Path=${PATH}; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${this.secure}`);
  }
  drop(name: string): void {
    this.set(name, '', 0);
  }
  long(name: string, value: string): void {
    for (let i = 0; i < MOST_CHUNKS; i++) {
      const part = value.slice(i * CHUNK, (i + 1) * CHUNK);
      if (part) this.set(`${name}.${i}`, part, LASTS);
      else this.drop(`${name}.${i}`);
    }
  }
  tokens(t: Tokens): void {
    this.long(ACCESS, t.access_token);
    this.long(REFRESH, t.refresh_token ?? '');
    this.set(EXPIRES, String(t.expires_at), LASTS);
  }
  address(id: string): void {
    this.set(ADDRESS, id, LASTS);
  }
  flow(f: Flow | null): void {
    if (f) this.set(FLOW, JSON.stringify(f), 600);
    else this.drop(FLOW);
  }
  signedOut(): void {
    this.long(ACCESS, '');
    this.long(REFRESH, '');
    this.drop(EXPIRES);
    this.drop(ADDRESS);
  }
  on(headers: Headers): void {
    for (const l of this.lines) headers.append('Set-Cookie', l);
  }
}

const longOf = (c: ReadonlyMap<string, string>, name: string) => Array.from({ length: MOST_CHUNKS }, (_, i) => c.get(`${name}.${i}`) ?? '').join('');
export const addressOf = (c: ReadonlyMap<string, string>): string | null => c.get(ADDRESS) || null;
export const accessOf = (c: ReadonlyMap<string, string>): string => longOf(c, ACCESS);

export function flowOf(c: ReadonlyMap<string, string>): Flow | null {
  try {
    const f = JSON.parse(c.get(FLOW) ?? '') as Flow;
    return [f.state, f.verifier, f.client_id, f.back].every((x) => typeof x === 'string' && x) ? f : null;
  } catch {
    return null;
  }
}

// ─── Refreshing ───────────────────────────────────────────────────────────────────────────────

/** Refresh tokens work once. Two requests at the same moment share one refresh, or the second would sign the user out. */
const refreshing = new Map<string, Promise<Tokens>>();
function refresh(token: string): Promise<Tokens> {
  let p = refreshing.get(token);
  if (!p) {
    p = refreshTokens(token, { base: swiggyBase() });
    refreshing.set(token, p);
    setTimeout(() => refreshing.delete(token), 60_000).unref?.();
  }
  return p;
}

/** Runs `fn` with a working token, refreshing it when needed. Throws SwiggyError 'auth' when the user has to sign in. */
export async function withSwiggy<T>(req: Request, jar: CookieJar, fn: (o: CallOptions) => Promise<T>): Promise<T> {
  const c = cookiesOf(req);
  let token = accessOf(c);
  const again = longOf(c, REFRESH);
  if (!token) throw new SwiggyError('auth', 'Not signed in');
  const opts = (): CallOptions => ({ token, base: swiggyBase(), signal: req.signal });
  const renew = async () => {
    const t = await refresh(again);
    jar.tokens(t);
    token = t.access_token;
  };
  const left = Number(c.get(EXPIRES) ?? 0) - Date.now() / 1000;
  let fresh = false;
  if (again && left < REFRESH_WITHIN) {
    // The token in hand may still work: only a call that is refused means signing in again.
    fresh = await renew().then(() => true, () => false);
  }
  try {
    return await fn(opts());
  } catch (e) {
    if (!(e instanceof SwiggyError && e.kind === 'auth') || !again || fresh) throw e;
    await renew();
    return fn(opts());
  }
}

// ─── Requests and replies ─────────────────────────────────────────────────────────────────────

/** Where Swiggy sends the user back to. Swiggy allows http only on localhost, and an https address once it has approved it. */
export function redirectUri(req: Request): string | null {
  const set = process.env.SWIGGY_REDIRECT_URI;
  if (set) return set;
  const host = req.headers.get('host') ?? new URL(req.url).host;
  return /^localhost(:\d+)?$/.test(host) ? `http://${host}${PATH}/callback` : null;
}

/** Only the app's own pages may ask. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return req.method === 'GET' && req.headers.get('sec-fetch-site') !== 'cross-site';
  try {
    return new URL(origin).host === (req.headers.get('host') ?? new URL(req.url).host);
  } catch {
    return false;
  }
}

export function reply(body: unknown, status = 200, jar?: CookieJar): Response {
  const res = Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
  jar?.on(res.headers);
  return res;
}

/** What the page is told when Swiggy can't be used. Never Swiggy's own words: they can hold an address. */
export function failure(e: unknown, jar: CookieJar): Response {
  if (e instanceof SwiggyError) {
    if (e.kind === 'auth') {
      jar.signedOut();
      return reply({ need: 'connect' }, 401, jar);
    }
    // The kind only: Swiggy's own words can hold an address.
    console.warn(`[swiggy] ${e.kind}`);
    return reply({ error: e.kind }, e.kind === 'refused' ? 403 : 502, jar);
  }
  return reply({ error: 'failed' }, 500, jar);
}
