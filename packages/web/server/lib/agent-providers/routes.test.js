import { describe, expect, it } from 'vitest';
import {
  AGENT_BACKEND_IDS,
  BACKEND_CAPABILITIES,
  DEFAULT_AGENT_BACKEND_ID,
  isAgentBackendId,
  isExternalSessionId,
} from './types.js';
import { loadAgentBackendConfig } from './config.js';
import { extractStreamJsonTextDelta, consumeLineBuffer } from './stream-adapters/index.js';

describe('agent-providers/types', () => {
  it('recognizes valid backend ids', () => {
    expect(isAgentBackendId('claude')).toBe(true);
    expect(isAgentBackendId('invalid')).toBe(false);
    expect(AGENT_BACKEND_IDS).toContain(DEFAULT_AGENT_BACKEND_ID);
  });

  it('detects external session ids', () => {
    expect(isExternalSessionId('ext_claude_abc123')).toBe(true);
    expect(isExternalSessionId('ses_normal')).toBe(false);
  });

  it('defines capabilities for each backend', () => {
    for (const id of AGENT_BACKEND_IDS) {
      expect(BACKEND_CAPABILITIES[id]).toBeTruthy();
    }
  });
});

describe('agent-providers/config', () => {
  it('loads repo defaults when user override is absent', () => {
    const config = loadAgentBackendConfig('/tmp/openchamber-test-missing');
    expect(config.enabled).toBe(true);
    expect(config.backends.length).toBeGreaterThan(0);
    expect(config.defaultAgentBackend).toBe(DEFAULT_AGENT_BACKEND_ID);
  });
});

describe('agent-providers/stream-adapters', () => {
  it('extracts text deltas from stream-json lines', () => {
    const delta = extractStreamJsonTextDelta(JSON.stringify({
      type: 'content_block_delta',
      delta: { text: 'hello' },
    }));
    expect(delta).toBe('hello');
  });

  it('buffers partial stdout lines', () => {
    const first = consumeLineBuffer('{"text":"hel', '', extractStreamJsonTextDelta);
    expect(first.deltas).toEqual([]);
    const second = consumeLineBuffer('lo"}\n', first.carry, extractStreamJsonTextDelta);
    expect(second.deltas.join('')).toBe('hello');
  });
});
