import {
  createId,
  emitBusy,
  emitIdle,
  emitMessageUpdated,
  emitTextPartDelta,
  emitTextPartUpdated,
  consumeLineBuffer,
  extractStreamJsonTextDelta,
  extractCodexJsonTextDelta,
} from '../stream-adapters/index.js';
import {
  getInstallHint,
  isBackendInstalled,
  resolveBackendBinary,
  sanitizeWorkingDirectory,
  spawnCliProcess,
} from '../cli-utils.js';
import { BACKEND_DISPLAY_NAMES } from '../types.js';

/** @typedef {import('../types.js').AgentBackendId} AgentBackendId */

/**
 * @param {AgentBackendId} id
 * @param {{ buildArgs: (input: { prompt: string; directory?: string | null; session?: Record<string, unknown> | null; }) => string[]; parseLine?: (line: string) => string | null; }} spec
 */
const createCliBackend = (id, spec) => ({
  id,
  name: BACKEND_DISPLAY_NAMES[id],
  isInstalled: () => isBackendInstalled(id),
  getInstallHint: () => getInstallHint(id),
  async sendMessage(input, emit) {
    const binary = resolveBackendBinary(id);
    if (!binary) {
      throw new Error(getInstallHint(id));
    }

    const prompt = typeof input.prompt === 'string' ? input.prompt.trim() : '';
    if (!prompt) {
      throw new Error('Prompt is required');
    }

    const sessionId = input.sessionId;
    const assistantMessageId = input.assistantMessageId || createId('message');
    const assistantPartId = input.assistantPartId || createId('part');
    const cwd = sanitizeWorkingDirectory(input.directory);

    emitBusy(emit, sessionId);
    emitMessageUpdated(emit, {
      sessionId,
      messageId: assistantMessageId,
      role: 'assistant',
      agent: id,
    });
    emitTextPartUpdated(emit, {
      sessionId,
      messageId: assistantMessageId,
      partId: assistantPartId,
      text: '',
    });

    const args = spec.buildArgs({
      prompt,
      directory: cwd,
      session: input.session ?? null,
    });

    let carry = '';
    let accumulated = '';
    const parseLine = spec.parseLine || extractStreamJsonTextDelta;

    await spawnCliProcess(binary, args, {
      cwd,
      signal: input.signal,
      onStdout: (chunk) => {
        const { carry: nextCarry, deltas } = consumeLineBuffer(chunk, carry, parseLine);
        carry = nextCarry;
        for (const delta of deltas) {
          accumulated += delta;
          emitTextPartDelta(emit, {
            messageId: assistantMessageId,
            partId: assistantPartId,
            delta,
          });
        }
      },
    });

    if (carry.trim()) {
      const trailing = parseLine(carry.trim());
      if (trailing) {
        accumulated += trailing;
        emitTextPartDelta(emit, {
          messageId: assistantMessageId,
          partId: assistantPartId,
          delta: trailing,
        });
      }
    }

    if (!accumulated.trim()) {
      emitTextPartDelta(emit, {
        messageId: assistantMessageId,
        partId: assistantPartId,
        delta: '(sem resposta do CLI)',
      });
    }

    emitIdle(emit, sessionId);
    return {
      assistantMessageId,
      assistantPartId,
      text: accumulated,
    };
  },
});

export const opencodeBackend = {
  id: 'opencode',
  name: BACKEND_DISPLAY_NAMES.opencode,
  isInstalled: () => isBackendInstalled('opencode'),
  getInstallHint: () => getInstallHint('opencode'),
};

export const claudeBackend = createCliBackend('claude', {
  buildArgs: ({ prompt }) => ['-p', '--output-format', 'stream-json', '--verbose', prompt],
});

export const cursorBackend = createCliBackend('cursor', {
  buildArgs: ({ prompt }) => ['-p', '--output-format', 'stream-json', '--stream-partial-output', prompt],
});

export const codexBackend = createCliBackend('codex', {
  buildArgs: ({ prompt }) => ['exec', '--json', prompt],
  parseLine: extractCodexJsonTextDelta,
});

export const geminiBackend = createCliBackend('gemini', {
  buildArgs: ({ prompt }) => ['-p', prompt],
  parseLine: (line) => {
    const fromStream = extractStreamJsonTextDelta(line);
    if (fromStream) return fromStream;
    return line.trim() || null;
  },
});
