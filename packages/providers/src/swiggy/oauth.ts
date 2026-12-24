/**
 * Signing in to Swiggy: OAuth 2.1 with PKCE, on Swiggy's own page (phone number and OTP). The app only
 * ever holds the tokens that come back, never the phone number or the code.
 */
import { SWIGGY_BASE, SwiggyError } from './mcp';

export interface Tokens {
  access_token: string;
  refresh_token: string | null;
  /** Epoch seconds. */
  expires_at: number;
}

interface Net {
  base?: string;
  fetch?: typeof fetch;
}

const b64url = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export const randomString = (bytes = 32): string => b64url(crypto.getRandomValues(new Uint8Array(bytes)));

export const challengeOf = async (verifier: string): Promise<string> =>
  b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));

async function post(path: string, body: Record<string, unknown>, net: Net): Promise<Record<string, unknown>> {
  let res: Response;
  try {
    res = await (net.fetch ?? fetch)(`${net.base ?? SWIGGY_BASE}${path}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000), cache: 'no-store',
    });
  } catch {
    throw new SwiggyError('offline', 'Swiggy did not answer');
  }
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok || typeof json !== 'object' || json === null) throw new SwiggyError(res.status >= 500 || res.status === 429 ? 'busy' : 'auth', `Sign-in failed (${res.status})`);
  return json as Record<string, unknown>;
}

/** Registers this app's return address and gets the client id to sign in with. No personal details are sent. */
export async function registerClient(redirectUri: string, net: Net = {}): Promise<string> {
  const r = await post('/auth/register', {
    client_name: 'Meal planner', redirect_uris: [redirectUri], grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'], token_endpoint_auth_method: 'none', scope: 'mcp:tools',
  }, net);
  if (typeof r.client_id !== 'string') throw new SwiggyError('auth', 'No client id');
  return r.client_id;
}

export async function authorizeUrl(a: { clientId: string; redirectUri: string; state: string; verifier: string; base?: string }): Promise<string> {
  const u = new URL('/auth/authorize', a.base ?? SWIGGY_BASE);
  u.search = new URLSearchParams({
    response_type: 'code', client_id: a.clientId, redirect_uri: a.redirectUri, code_challenge: await challengeOf(a.verifier),
    code_challenge_method: 'S256', state: a.state, scope: 'mcp:tools',
  }).toString();
  return u.toString();
}

function tokensOf(r: Record<string, unknown>, now: number): Tokens {
  if (typeof r.access_token !== 'string' || !r.access_token) throw new SwiggyError('auth', 'No token');
  const lasts = Number(r.expires_in);
  return {
    access_token: r.access_token,
    refresh_token: typeof r.refresh_token === 'string' && r.refresh_token ? r.refresh_token : null,
    expires_at: Math.floor(now / 1000) + (lasts > 0 ? lasts : 3600),
  };
}

export const exchangeCode = async (a: { clientId: string; redirectUri: string; code: string; verifier: string }, net: Net = {}, now = Date.now()): Promise<Tokens> =>
  tokensOf(await post('/auth/token', { grant_type: 'authorization_code', code: a.code, code_verifier: a.verifier, redirect_uri: a.redirectUri, client_id: a.clientId }, net), now);

export const refreshTokens = async (refreshToken: string, net: Net = {}, now = Date.now()): Promise<Tokens> =>
  tokensOf(await post('/auth/token', { grant_type: 'refresh_token', refresh_token: refreshToken }, net), now);

/** Ends the session at Swiggy. The app forgets the tokens whether or not this gets through. */
export async function signOut(token: string, net: Net = {}): Promise<void> {
  await (net.fetch ?? fetch)(`${net.base ?? SWIGGY_BASE}/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(5_000) }).catch(() => undefined);
}
