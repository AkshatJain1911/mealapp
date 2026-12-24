/**
 * One call to a tool on Swiggy's MCP server, for one signed-in user. The transport is stateless, so a
 * call is a single POST. Nothing here logs: arguments and results hold a user's address and cart.
 */
export const SWIGGY_BASE = 'https://mcp.swiggy.com';

/**
 * `tool`: Swiggy ran the call and it failed (an item it can't look up). `refused`: signed in, but Swiggy blocks
 * every call. Seen live (Dec 2026) with a sign-in a minute old, so signing in again doesn't help. Neither `refused` nor `busy` says anything about an item.
 */
export type SwiggyErrorKind = 'auth' | 'refused' | 'busy' | 'offline' | 'tool';

export class SwiggyError extends Error {
  constructor(readonly kind: SwiggyErrorKind, message: string) {
    super(message);
    this.name = 'SwiggyError';
  }
}

export interface CallOptions {
  token: string;
  /** Swiggy, or a stand-in when testing. */
  base?: string;
  signal?: AbortSignal;
  fetch?: typeof fetch;
}

const TRIES = 3;
const TIMEOUT_MS = 15_000;
/** Longer than this and it is better to say so than to keep someone waiting. */
const MAX_WAIT_MS = 8_000;

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Waits, or rejects as soon as the user cancels. */
function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const stop = () => { clearTimeout(t); reject(signal!.reason); };
    const t = setTimeout(() => { signal?.removeEventListener('abort', stop); resolve(); }, ms);
    signal?.addEventListener('abort', stop, { once: true });
  });
}

/** The JSON-RPC reply, sent as JSON or as a one-event stream. */
export function parseReply(text: string, type: string): Json | null {
  const read = (s: string): Json | null => {
    try {
      const v: unknown = JSON.parse(s);
      return isObj(v) ? v : null;
    } catch {
      return null;
    }
  };
  if (!type.includes('text/event-stream')) return read(text);
  for (const event of text.split(/\r?\n\r?\n/)) {
    const v = read(event.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trimStart()).join('\n'));
    if (v && ('result' in v || 'error' in v)) return v;
  }
  return null;
}

/** The tool's data: `structuredContent`, else the JSON envelope in the text. A failed call throws. */
export function readToolData(result: unknown): Json {
  if (!isObj(result)) throw new SwiggyError('tool', 'No result');
  const structured = isObj(result.structuredContent) ? result.structuredContent : null;
  const first = Array.isArray(result.content) ? (result.content as unknown[]).find((b): b is Json => isObj(b) && b.type === 'text') : undefined;
  const text = typeof first?.text === 'string' ? first.text : '';
  let envelope: Json | null = null;
  try {
    const v: unknown = JSON.parse(text);
    envelope = isObj(v) ? v : null;
  } catch {
    // A summary in words, not data.
  }
  const failed = (p: Json | null) => p?.success === false;
  if (result.isError === true || failed(structured) || failed(envelope)) {
    const e = structured?.error ?? envelope?.error;
    const message = isObj(e) && typeof e.message === 'string' ? e.message : typeof e === 'string' ? e : text;
    throw new SwiggyError('tool', message || 'The call failed');
  }
  const from = structured && Object.keys(structured).length ? structured : envelope;
  if (!from) throw new SwiggyError('tool', 'No readable result');
  return isObj(from.data) ? { ...from, ...from.data } : from;
}

export async function callTool(name: string, args: Json, o: CallOptions): Promise<Json> {
  const send = o.fetch ?? fetch;
  for (let turn = 1; ; turn++) {
    const timeout = AbortSignal.timeout(TIMEOUT_MS);
    let res: Response;
    let text: string;
    try {
      res = await send(`${o.base ?? SWIGGY_BASE}/im`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${o.token}`, 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
        signal: o.signal ? AbortSignal.any([o.signal, timeout]) : timeout,
        cache: 'no-store',
      });
      text = await res.text();
    } catch {
      if (o.signal?.aborted) throw o.signal.reason;
      if (turn >= TRIES) throw new SwiggyError('offline', 'Swiggy did not answer');
      await wait(500 * 2 ** (turn - 1), o.signal);
      continue;
    }
    // 419: the session was ended by Swiggy.
    if (res.status === 401 || res.status === 419) throw new SwiggyError('auth', 'Signed out');
    if (res.status === 429 || res.status >= 500) {
      const asked = Number(res.headers.get('retry-after')) * 1000;
      const ms = asked > 0 ? asked : 500 * 2 ** (turn - 1) + Math.random() * 250;
      if (turn >= TRIES || ms > MAX_WAIT_MS) throw new SwiggyError('busy', `Swiggy is busy (${res.status})`);
      await wait(ms, o.signal);
      continue;
    }
    // Sent with a web page, not a reply, so the reason isn't given.
    if (res.status === 403) throw new SwiggyError('refused', 'Refused (403)');
    const reply = parseReply(text, res.headers.get('content-type') ?? '');
    const error = reply?.error;
    if (isObj(error)) {
      if (error.code === -32001) throw new SwiggyError('auth', 'Signed out');
      if (error.code === -32003) throw new SwiggyError('refused', 'Refused (-32003)');
      throw new SwiggyError(error.code === -32000 ? 'busy' : 'tool', typeof error.message === 'string' ? error.message : 'The call failed');
    }
    if (!res.ok || !reply) throw new SwiggyError('busy', `Unexpected reply (${res.status})`);
    return readToolData(reply.result);
  }
}
