// Haus's MCP server online, for Claude's custom connector: one POST per message, answered with JSON ("streamable HTTP"
// without streams). Every request needs the access key, checked before anything is read. Put online by
// backend/scripts/mcp-online.js, with a Firebase key that can only read.

import './cairo.js';
import { createHash, timingSafeEqual } from 'crypto';
import { createServer } from './about.js';
import { failure, handleMessage } from './protocol.js';

const SHORTEST_KEY = 32;
const LARGEST_BODY = 100_000;
const digest = (value) => createHash('sha256').update(value).digest();

/** Whether the Authorization header carries the key. No key set, or a short one, lets nobody in. */
export function allowed(header, key) {
  if (!key || key.length < SHORTEST_KEY) return false;
  const given = /^Bearer (.+)$/i.exec(header ?? '')?.[1] ?? '';
  return timingSafeEqual(digest(given), digest(key));
}

async function readMessage(req) {
  let body = req.body; // Vercel has read it already; a plain Node server has not.
  if (body === undefined) {
    body = '';
    for await (const chunk of req) {
      body += chunk;
      if (body.length > LARGEST_BODY) throw new Error('Too large');
    }
  }
  return typeof body === 'string' || Buffer.isBuffer(body) ? JSON.parse(body.toString()) : body;
}

export function createHandler(server, accessKey = () => process.env.MCP_ACCESS_KEY) {
  return async (req, res) => {
    const send = (status, body) => {
      res.statusCode = status;
      res.setHeader('Cache-Control', 'no-store');
      if (body === undefined) return res.end();
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify(body));
    };
    if (!allowed(req.headers.authorization, accessKey())) return send(401, { error: 'The access key is missing or wrong' });
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(405); }

    let message;
    try { message = await readMessage(req); } catch { return send(400, failure(null, -32700, 'Could not read that message')); }
    if (Array.isArray(message)) return send(400, failure(null, -32600, 'One message at a time'));
    const answer = await handleMessage(message, server);
    return answer ? send(200, answer) : send(202);
  };
}

export default createHandler(createServer());
