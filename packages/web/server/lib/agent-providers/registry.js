import { loadAgentBackendConfig } from './config.js';
import {
  BACKEND_CAPABILITIES,
  BACKEND_DISPLAY_NAMES,
  DEFAULT_AGENT_BACKEND_ID,
  isAgentBackendId,
} from './types.js';
import {
  claudeBackend,
  codexBackend,
  cursorBackend,
  geminiBackend,
  opencodeBackend,
} from './backends/index.js';
import { getInstallHint, isBackendInstalled } from './cli-utils.js';

/** @type {Record<string, import('./backends/index.js').opencodeBackend>} */
const BACKEND_MAP = {
  opencode: opencodeBackend,
  claude: claudeBackend,
  cursor: cursorBackend,
  codex: codexBackend,
  gemini: geminiBackend,
};

/** @param {string | null | undefined} openchamberDataDir */
export const createAgentBackendRegistry = (openchamberDataDir) => {
  const config = loadAgentBackendConfig(openchamberDataDir);

  const getBackend = (backendId) => {
    if (!isAgentBackendId(backendId)) return null;
    return BACKEND_MAP[backendId] || null;
  };

  const listBackends = async () => {
    const entries = await Promise.all(config.backends.map(async (id) => {
      const installed = await isBackendInstalled(id);
      return {
        id,
        name: BACKEND_DISPLAY_NAMES[id] || id,
        installed,
        installHint: getInstallHint(id),
        capabilities: BACKEND_CAPABILITIES[id],
      };
    }));
    return entries;
  };

  return {
    config,
    getBackend,
    listBackends,
    defaultBackendId: config.defaultAgentBackend || DEFAULT_AGENT_BACKEND_ID,
    isEnabled: () => config.enabled !== false,
  };
};

export { BACKEND_CAPABILITIES, BACKEND_DISPLAY_NAMES, DEFAULT_AGENT_BACKEND_ID, isAgentBackendId };
