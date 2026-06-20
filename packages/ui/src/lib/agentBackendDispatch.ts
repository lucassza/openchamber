import type { Event } from '@opencode-ai/sdk/v2/client';
import { runtimeFetch } from '@/lib/runtime-fetch';
import type { AgentBackendId } from '@/lib/agentBackendCapabilities';
import { isExternalSessionId } from '@/lib/agentBackendCapabilities';
import { applySyncDirectoryEvent } from '@/sync/sync-refs';

const readNdjsonStream = async (
  response: Response,
  onEvent: (event: Event) => void,
) => {
  const reader = response.body?.getReader();
  if (!reader) throw new Error('Streaming body unavailable');

  const decoder = new TextDecoder();
  let carry = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    carry += decoder.decode(value, { stream: true });
    const lines = carry.split('\n');
    carry = lines.pop() ?? '';
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const parsed = JSON.parse(line) as Record<string, unknown>;
        if (parsed.type === 'agent-backend:error') {
          const properties = parsed.properties;
          const message = properties && typeof properties === 'object'
            ? (properties as { message?: string }).message
            : undefined;
          throw new Error(message || 'Agent backend failed');
        }
        onEvent(parsed as Event);
      } catch (error) {
        if (error instanceof Error && error.message !== 'Unexpected end of JSON input') {
          throw error;
        }
      }
    }
  }
};

export const createExternalAgentSession = async (
  backendId: AgentBackendId,
  options?: { title?: string; directory?: string | null },
) => {
  const query = options?.directory ? `?directory=${encodeURIComponent(options.directory)}` : '';
  const response = await runtimeFetch(`/api/agent-backends/${backendId}/sessions${query}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: options?.title,
      directory: options?.directory ?? null,
    }),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(payload?.error || `Failed to create external session (${response.status})`);
  }

  const payload = await response.json() as { session?: Record<string, unknown> };
  return payload.session;
};

export const sendExternalAgentMessage = async (input: {
  backendId: AgentBackendId;
  sessionId: string;
  directory?: string | null;
  prompt: string;
  userMessageId?: string;
  assistantMessageId?: string;
  assistantPartId?: string;
}) => {
  if (!isExternalSessionId(input.sessionId)) {
    throw new Error('Not an external session');
  }

  const response = await runtimeFetch(
    `/api/agent-backends/${input.backendId}/sessions/${encodeURIComponent(input.sessionId)}/messages`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: input.prompt,
        userMessageId: input.userMessageId,
        assistantMessageId: input.assistantMessageId,
        assistantPartId: input.assistantPartId,
      }),
    },
  );

  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(payload?.error || `External agent request failed (${response.status})`);
  }

  await readNdjsonStream(response, (event) => {
    applySyncDirectoryEvent(input.directory, event);
  });
};

export const deleteExternalAgentSession = async (sessionId: string) => {
  const response = await runtimeFetch(`/api/agent-backends/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(payload?.error || `Failed to delete external session (${response.status})`);
  }
};

export const fetchExternalAgentSessions = async () => {
  const response = await runtimeFetch('/api/agent-backends/sessions');
  if (!response.ok) {
    return [] as Array<Record<string, unknown>>;
  }
  const payload = await response.json() as { sessions?: Array<Record<string, unknown>> };
  return Array.isArray(payload.sessions) ? payload.sessions : [];
};

export const resolveSessionAgentBackendId = (
  sessionId: string,
  fallback: AgentBackendId = 'opencode',
): AgentBackendId => {
  if (isExternalSessionId(sessionId)) {
    const [, backendId] = sessionId.split('_');
    if (backendId === 'claude' || backendId === 'cursor' || backendId === 'codex' || backendId === 'gemini') {
      return backendId;
    }
  }
  return fallback;
};
