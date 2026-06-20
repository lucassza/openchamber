import crypto from 'node:crypto';

export const createId = (prefix) => `${prefix}_${crypto.randomBytes(8).toString('hex')}`;

/**
 * @param {(event: Record<string, unknown>) => void} emit
 * @param {{ sessionId: string; userMessageId: string; assistantMessageId: string; assistantPartId: string; }} ids
 */
export const emitBusy = (emit, sessionId) => {
  emit({
    type: 'session.status',
    properties: {
      sessionID: sessionId,
      status: { type: 'busy' },
    },
  });
};

export const emitIdle = (emit, sessionId) => {
  emit({
    type: 'session.status',
    properties: {
      sessionID: sessionId,
      status: { type: 'idle' },
    },
  });
};

/**
 * @param {(event: Record<string, unknown>) => void} emit
 * @param {{ sessionId: string; messageId: string; role: 'user' | 'assistant'; agent?: string; }} input
 */
export const emitMessageUpdated = (emit, input) => {
  emit({
    type: 'message.updated',
    properties: {
      info: {
        id: input.messageId,
        sessionID: input.sessionId,
        role: input.role,
        time: { created: Date.now() },
        ...(input.agent ? { agent: input.agent } : {}),
      },
    },
  });
};

/**
 * @param {(event: Record<string, unknown>) => void} emit
 */
export const emitTextPartUpdated = (emit, { sessionId, messageId, partId, text }) => {
  emit({
    type: 'message.part.updated',
    properties: {
      part: {
        id: partId,
        messageID: messageId,
        sessionID: sessionId,
        type: 'text',
        text,
      },
    },
  });
};

export const emitTextPartDelta = (emit, { messageId, partId, delta }) => {
  if (!delta) return;
  emit({
    type: 'message.part.delta',
    properties: {
      messageID: messageId,
      partID: partId,
      field: 'text',
      delta,
    },
  });
};

/**
 * Parse stream-json lines from Claude/Cursor CLIs.
 * @param {string} line
 * @returns {string | null}
 */
export const extractStreamJsonTextDelta = (line) => {
  if (!line || !line.trim()) return null;
  try {
    const parsed = JSON.parse(line);
    if (typeof parsed?.result === 'string') return parsed.result;
    if (typeof parsed?.text === 'string') return parsed.text;
    if (typeof parsed?.delta === 'string') return parsed.delta;
    if (parsed?.type === 'content_block_delta' && typeof parsed?.delta?.text === 'string') {
      return parsed.delta.text;
    }
    if (parsed?.type === 'assistant' && parsed?.message?.content) {
      const blocks = parsed.message.content;
      if (Array.isArray(blocks)) {
        return blocks.map((block) => (typeof block?.text === 'string' ? block.text : '')).join('');
      }
    }
    if (parsed?.type === 'stream_event' && parsed?.event?.delta?.text) {
      return parsed.event.delta.text;
    }
    if (parsed?.type === 'message' && typeof parsed?.content === 'string') {
      return parsed.content;
    }
    if (parsed?.type === 'text' && typeof parsed?.content === 'string') {
      return parsed.content;
    }
  } catch {
    return line;
  }
  return null;
};

/**
 * Parse Codex exec --json JSONL events.
 * @param {string} line
 * @returns {string | null}
 */
export const extractCodexJsonTextDelta = (line) => {
  if (!line || !line.trim()) return null;
  try {
    const parsed = JSON.parse(line);
    if (typeof parsed?.text === 'string') return parsed.text;
    if (typeof parsed?.delta === 'string') return parsed.delta;
    if (typeof parsed?.content === 'string') return parsed.content;
    if (parsed?.type === 'message' && typeof parsed?.message === 'string') return parsed.message;
    if (parsed?.type === 'agent_message' && typeof parsed?.data?.content === 'string') {
      return parsed.data.content;
    }
    if (parsed?.type === 'item.completed' && typeof parsed?.item?.text === 'string') {
      return parsed.item.text;
    }
  } catch {
    return null;
  }
  return null;
};

/**
 * @param {string} chunk
 * @param {string} carry
 * @param {(line: string) => string | null} parseLine
 * @returns {{ carry: string; deltas: string[] }}
 */
export const consumeLineBuffer = (chunk, carry, parseLine) => {
  const combined = `${carry}${chunk}`;
  const lines = combined.split('\n');
  const nextCarry = lines.pop() ?? '';
  const deltas = [];
  for (const line of lines) {
    const delta = parseLine(line.trim());
    if (typeof delta === 'string' && delta.length > 0) {
      deltas.push(delta);
    }
  }
  return { carry: nextCarry, deltas };
};
