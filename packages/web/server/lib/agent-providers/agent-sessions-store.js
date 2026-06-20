import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { isAgentBackendId } from './types.js';

const SESSIONS_DIR_NAME = 'agent-sessions';

/** @param {string} openchamberDataDir */
export const createAgentSessionsStore = (openchamberDataDir) => {
  const sessionsDir = path.join(openchamberDataDir, SESSIONS_DIR_NAME);

  const ensureDir = async () => {
    await fs.mkdir(sessionsDir, { recursive: true });
  };

  const sessionPath = (sessionId) => path.join(sessionsDir, `${sessionId}.json`);

  const readSession = async (sessionId) => {
    try {
      const raw = await fs.readFile(sessionPath(sessionId), 'utf8');
      return JSON.parse(raw);
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
        return null;
      }
      throw error;
    }
  };

  const writeSession = async (session) => {
    await ensureDir();
    const tmp = `${sessionPath(session.id)}.tmp-${process.pid}-${Date.now()}`;
    await fs.writeFile(tmp, JSON.stringify(session, null, 2), 'utf8');
    await fs.rename(tmp, sessionPath(session.id));
    return session;
  };

  const listSessions = async () => {
    await ensureDir();
    const entries = await fs.readdir(sessionsDir);
    const sessions = [];
    for (const entry of entries) {
      if (!entry.endsWith('.json')) continue;
      try {
        const raw = await fs.readFile(path.join(sessionsDir, entry), 'utf8');
        sessions.push(JSON.parse(raw));
      } catch {
        // skip corrupt files
      }
    }
    return sessions.sort((left, right) => (right.updatedAt || 0) - (left.updatedAt || 0));
  };

  const createSession = async ({ agentBackendId, title, directory }) => {
    if (!isAgentBackendId(agentBackendId)) {
      throw new Error('Invalid agent backend id');
    }
    const now = Date.now();
    const id = `ext_${agentBackendId}_${crypto.randomBytes(6).toString('hex')}`;
    const session = {
      id,
      agentBackendId,
      title: typeof title === 'string' && title.trim() ? title.trim() : 'Nova conversa',
      directory: directory || null,
      createdAt: now,
      updatedAt: now,
      externalSessionKey: null,
      messages: [],
    };
    return writeSession(session);
  };

  const appendMessage = async (sessionId, role, text) => {
    const session = await readSession(sessionId);
    if (!session) throw new Error('Session not found');
    session.messages = Array.isArray(session.messages) ? session.messages : [];
    session.messages.push({ role, text, at: Date.now() });
    session.updatedAt = Date.now();
    return writeSession(session);
  };

  const deleteSession = async (sessionId) => {
    try {
      await fs.unlink(sessionPath(sessionId));
      return true;
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
        return false;
      }
      throw error;
    }
  };

  const toOpenChamberSession = (session) => ({
    id: session.id,
    title: session.title,
    directory: session.directory,
    time: {
      created: session.createdAt,
      updated: session.updatedAt,
    },
    metadata: {
      openchamber: {
        agentBackendId: session.agentBackendId,
        externalSessionKey: session.externalSessionKey ?? null,
        external: true,
      },
    },
  });

  return {
    createSession,
    readSession,
    writeSession,
    listSessions,
    appendMessage,
    deleteSession,
    toOpenChamberSession,
  };
};
