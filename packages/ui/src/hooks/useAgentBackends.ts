import { useCallback, useEffect, useState } from 'react';
import { runtimeFetch } from '@/lib/runtime-fetch';
import type { AgentBackendCapabilities, AgentBackendId } from '@/lib/agentBackendCapabilities';
import { DEFAULT_AGENT_BACKEND_ID } from '@/lib/agentBackendCapabilities';

export type AgentBackendDescriptor = {
  id: AgentBackendId;
  name: string;
  installed: boolean;
  installHint: string;
  capabilities: AgentBackendCapabilities;
};

type AgentBackendsResponse = {
  enabled?: boolean;
  defaultAgentBackend?: AgentBackendId;
  backends?: AgentBackendDescriptor[];
};

let cachedResponse: AgentBackendsResponse | null = null;
let inflight: Promise<AgentBackendsResponse> | null = null;

export const fetchAgentBackends = async (): Promise<AgentBackendsResponse> => {
  if (cachedResponse) return cachedResponse;
  if (inflight) return inflight;

  inflight = runtimeFetch('/api/agent-backends')
    .then(async (response) => {
      if (!response.ok) {
        throw new Error(`Failed to load agent backends (${response.status})`);
      }
      const payload = await response.json() as AgentBackendsResponse;
      cachedResponse = payload;
      return payload;
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
};

export const invalidateAgentBackendsCache = () => {
  cachedResponse = null;
};

export const useAgentBackends = () => {
  const [backends, setBackends] = useState<AgentBackendDescriptor[]>([]);
  const [defaultAgentBackend, setDefaultAgentBackend] = useState<AgentBackendId>(DEFAULT_AGENT_BACKEND_ID);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      invalidateAgentBackendsCache();
      const payload = await fetchAgentBackends();
      setBackends(Array.isArray(payload.backends) ? payload.backends : []);
      setDefaultAgentBackend(payload.defaultAgentBackend ?? DEFAULT_AGENT_BACKEND_ID);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao carregar agentes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    backends,
    defaultAgentBackend,
    loading,
    error,
    refresh,
  };
};
