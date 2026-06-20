import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AGENT_BACKEND_IDS,
  DEFAULT_AGENT_BACKEND_ID,
  isAgentBackendId,
} from './types.js';

const __filename = fileURLToPath(import.meta.url);
const REPO_DEFAULT_CONFIG = path.resolve(__filename, '../../../../../config/agent-backends.json');

const readJsonFile = (filePath) => {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const normalizeConfig = (input) => {
  const enabled = input?.enabled !== false;
  const defaultAgentBackend = isAgentBackendId(input?.defaultAgentBackend)
    ? input.defaultAgentBackend
    : DEFAULT_AGENT_BACKEND_ID;
  const requested = Array.isArray(input?.backends) ? input.backends : AGENT_BACKEND_IDS;
  const backends = requested.filter((entry) => isAgentBackendId(entry));
  const uniqueBackends = [...new Set(backends.length > 0 ? backends : AGENT_BACKEND_IDS)];

  if (!uniqueBackends.includes(defaultAgentBackend)) {
    uniqueBackends.unshift(defaultAgentBackend);
  }

  return {
    enabled,
    defaultAgentBackend,
    backends: uniqueBackends,
  };
};

/** @param {string | null | undefined} openchamberDataDir */
export const loadAgentBackendConfig = (openchamberDataDir) => {
  const repoDefaults = readJsonFile(REPO_DEFAULT_CONFIG);
  const userPath = openchamberDataDir
    ? path.join(openchamberDataDir, 'agent-backends.json')
    : null;
  const userOverrides = userPath ? readJsonFile(userPath) : null;

  return normalizeConfig({
    ...repoDefaults,
    ...userOverrides,
    backends: userOverrides?.backends ?? repoDefaults?.backends ?? AGENT_BACKEND_IDS,
  });
};
