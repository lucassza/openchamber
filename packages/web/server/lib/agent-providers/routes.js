import { createAgentBackendRegistry, isAgentBackendId } from './registry.js';
import { createAgentSessionsStore } from './agent-sessions-store.js';
import { createId } from './stream-adapters/index.js';
import { isExternalSessionId } from './types.js';

const activeRuns = new Map();

export const registerAgentBackendRoutes = (app, dependencies) => {
  const {
    openchamberDataDir,
    resolveOptionalProjectDirectory,
  } = dependencies;

  const registry = createAgentBackendRegistry(openchamberDataDir);
  const sessionsStore = createAgentSessionsStore(openchamberDataDir);

  if (!registry.isEnabled()) {
    return;
  }

  app.get('/api/agent-backends', async (_req, res) => {
    try {
      const backends = await registry.listBackends();
      return res.json({
        enabled: true,
        defaultAgentBackend: registry.defaultBackendId,
        backends,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to list agent backends';
      return res.status(500).json({ error: message });
    }
  });

  app.get('/api/agent-backends/sessions', async (_req, res) => {
    try {
      const sessions = await sessionsStore.listSessions();
      return res.json({
        sessions: sessions.map((session) => sessionsStore.toOpenChamberSession(session)),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to list external sessions';
      return res.status(500).json({ error: message });
    }
  });

  app.post('/api/agent-backends/:backendId/sessions', async (req, res) => {
    const backendId = req.params.backendId;
    if (!isAgentBackendId(backendId)) {
      return res.status(400).json({ error: 'Invalid agent backend id' });
    }
    if (backendId === 'opencode') {
      return res.status(400).json({ error: 'Use OpenCode SDK to create OpenCode sessions' });
    }

    const backend = registry.getBackend(backendId);
    if (!backend) {
      return res.status(404).json({ error: 'Agent backend not found' });
    }
    if (!(await backend.isInstalled())) {
      return res.status(503).json({ error: backend.getInstallHint() });
    }

    const { directory, error } = await resolveOptionalProjectDirectory(req);
    if (error) {
      return res.status(400).json({ error });
    }

    try {
      const session = await sessionsStore.createSession({
        agentBackendId: backendId,
        title: typeof req.body?.title === 'string' ? req.body.title : undefined,
        directory: directory || req.body?.directory || null,
      });
      return res.status(201).json({ session: sessionsStore.toOpenChamberSession(session) });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create session';
      return res.status(500).json({ error: message });
    }
  });

  app.delete('/api/agent-backends/sessions/:sessionId', async (req, res) => {
    const sessionId = req.params.sessionId;
    if (!isExternalSessionId(sessionId)) {
      return res.status(400).json({ error: 'Not an external session id' });
    }
    try {
      const deleted = await sessionsStore.deleteSession(sessionId);
      activeRuns.get(sessionId)?.abort();
      activeRuns.delete(sessionId);
      return res.json({ success: deleted });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete session';
      return res.status(500).json({ error: message });
    }
  });

  app.post('/api/agent-backends/:backendId/sessions/:sessionId/messages', async (req, res) => {
    const backendId = req.params.backendId;
    const sessionId = req.params.sessionId;
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt : '';
    const userMessageId = typeof req.body?.userMessageId === 'string' ? req.body.userMessageId : createId('message');
    const assistantMessageId = typeof req.body?.assistantMessageId === 'string' ? req.body.assistantMessageId : createId('message');
    const assistantPartId = typeof req.body?.assistantPartId === 'string' ? req.body.assistantPartId : createId('part');

    if (!isAgentBackendId(backendId)) {
      return res.status(400).json({ error: 'Invalid agent backend id' });
    }
    if (backendId === 'opencode') {
      return res.status(400).json({ error: 'Use OpenCode SDK for opencode sessions' });
    }
    if (!isExternalSessionId(sessionId)) {
      return res.status(400).json({ error: 'Invalid external session id' });
    }
    if (!prompt.trim()) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const backend = registry.getBackend(backendId);
    if (!backend || typeof backend.sendMessage !== 'function') {
      return res.status(404).json({ error: 'Agent backend not found' });
    }
    if (!(await backend.isInstalled())) {
      return res.status(503).json({ error: backend.getInstallHint() });
    }

    const session = await sessionsStore.readSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    if (session.agentBackendId !== backendId) {
      return res.status(409).json({ error: 'Session backend mismatch' });
    }

    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const abortController = new AbortController();
    activeRuns.set(sessionId, abortController);
    req.on('close', () => {
      if (!res.writableEnded) abortController.abort();
    });

    const emit = (event) => {
      if (res.writableEnded || res.destroyed) return;
      res.write(`${JSON.stringify(event)}\n`);
    };

    try {
      await sessionsStore.appendMessage(sessionId, 'user', prompt);
      const result = await backend.sendMessage({
        sessionId,
        prompt,
        directory: session.directory,
        session,
        signal: abortController.signal,
        assistantMessageId,
        assistantPartId,
      }, emit);

      if (result?.text) {
        await sessionsStore.appendMessage(sessionId, 'assistant', result.text);
      }

      if (!res.writableEnded) {
        res.end();
      }
    } catch (error) {
      emitIdleSafe(emit, sessionId);
      if (!res.writableEnded) {
        const message = error instanceof Error ? error.message : 'Agent backend failed';
        res.write(`${JSON.stringify({ type: 'agent-backend:error', properties: { message } })}\n`);
        res.end();
      }
    } finally {
      activeRuns.delete(sessionId);
    }
  });

  app.post('/api/agent-backends/sessions/:sessionId/abort', async (req, res) => {
    const sessionId = req.params.sessionId;
    const controller = activeRuns.get(sessionId);
    if (controller) {
      controller.abort();
      activeRuns.delete(sessionId);
      return res.json({ success: true });
    }
    return res.json({ success: false });
  });
};

const emitIdleSafe = (emit, sessionId) => {
  emit({
    type: 'session.status',
    properties: {
      sessionID: sessionId,
      status: { type: 'idle' },
    },
  });
};
