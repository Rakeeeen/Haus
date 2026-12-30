// The Model Context Protocol, as much of it as a server with a few tools needs: JSON-RPC messages, one per line.

const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

const reply = (id, result) => ({ jsonrpc: '2.0', id, result });
export const failure = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });

/**
 * Answers one message; null when it needs no answer (a notification).
 * `tools` is a list of `{ name, description, inputSchema, run(args) }`; `run` returns a value, sent back as JSON text.
 */
export async function handleMessage(message, { tools, info, instructions }) {
  const { id, method, params = {} } = message ?? {};
  if (id === undefined || id === null) return null;
  if (typeof method !== 'string') return failure(id, -32600, 'Not a request');

  switch (method) {
    case 'initialize':
      return reply(id, {
        protocolVersion: VERSIONS.includes(params.protocolVersion) ? params.protocolVersion : VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: info,
        instructions,
      });
    case 'ping':
      return reply(id, {});
    case 'tools/list':
      return reply(id, { tools: tools.map(({ name, description, inputSchema, writes, destructive }) => ({ name, description, inputSchema, annotations: { readOnlyHint: !writes, ...(writes ? { destructiveHint: !!destructive } : {}) } })) });
    case 'tools/call': {
      const tool = tools.find((t) => t.name === params.name);
      if (!tool) return failure(id, -32602, `There is no tool called ${params.name}`);
      try {
        const value = await tool.run(params.arguments ?? {});
        return reply(id, { content: [{ type: 'text', text: JSON.stringify(value) }] });
      } catch (error) {
        // A tool that fails answers with its reason, so Claude can say what went wrong.
        return reply(id, { content: [{ type: 'text', text: error?.message || String(error) }], isError: true });
      }
    }
    default:
      return failure(id, -32601, `Unknown method ${method}`);
  }
}
