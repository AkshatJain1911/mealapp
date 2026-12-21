// WhatsApp Cloud API webhook stub.
// GET  /webhook  — Meta's subscription handshake (hub.mode / hub.verify_token / hub.challenge)
// POST /webhook  — inbound messages; logged and acknowledged. No state machine yet.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';

const PORT = Number(process.env.PORT ?? 3001);
const VERIFY_TOKEN = process.env.WA_VERIFY_TOKEN ?? 'dev-verify-token';

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function send(res: ServerResponse, status: number, body = ''): void {
  res.writeHead(status, { 'content-type': 'text/plain' });
  res.end(body);
}

export const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

  if (url.pathname !== '/webhook') return send(res, 404);

  if (req.method === 'GET') {
    const mode = url.searchParams.get('hub.mode');
    const token = url.searchParams.get('hub.verify_token');
    const challenge = url.searchParams.get('hub.challenge');
    if (mode === 'subscribe' && token === VERIFY_TOKEN && challenge) return send(res, 200, challenge);
    return send(res, 403);
  }

  if (req.method === 'POST') {
    // TODO: verify X-Hub-Signature-256 against the app secret before trusting the payload.
    const raw = await readBody(req);
    try {
      const payload: unknown = JSON.parse(raw);
      console.log('[bot] inbound', JSON.stringify(payload));
    } catch {
      console.warn('[bot] non-JSON body ignored');
    }
    // Always 200 quickly; Meta retries on anything else.
    return send(res, 200);
  }

  return send(res, 405);
});

server.listen(PORT, () => console.log(`[bot] webhook listening on :${PORT}/webhook`));
