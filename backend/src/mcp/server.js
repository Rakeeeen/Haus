// Haus's MCP server on this Mac (the online one, for Claude's custom connector, is http.js). Claude starts it (`node backend/src/mcp/server.js`) and
// talks to it over standard input and output; it opens no port and writes nothing. It uses the bot's service account key
// (backend/serviceAccountKey.json) and stops when Claude closes it.

import './quiet.js';
import readline from 'readline';
import { failure, handleMessage } from './protocol.js';
import { createServer } from './about.js';

const server = createServer();

const send = (message) => process.stdout.write(`${JSON.stringify(message)}\n`);
let pending = 0;
let closed = false;
// Leave once Claude has closed the line and every answer has gone out.
const leaveIfDone = () => { if (closed && pending === 0) process.stdout.write('', () => process.exit(0)); };

const lines = readline.createInterface({ input: process.stdin });
lines.on('line', async (line) => {
  if (!line.trim()) return;
  let message;
  try { message = JSON.parse(line); } catch { send(failure(null, -32700, 'Could not read that message')); return; }
  pending += 1;
  try {
    const answer = await handleMessage(message, server);
    if (answer) send(answer);
  } finally {
    pending -= 1;
    leaveIfDone();
  }
});
lines.on('close', () => { closed = true; leaveIfDone(); });
