/** @typedef {'opencode' | 'claude' | 'cursor' | 'codex' | 'gemini'} AgentBackendId */

/** @typedef {{
 *   chatStreaming: boolean;
 *   toolUi: boolean;
 *   permissions: boolean;
 *   timelineUndo: boolean;
 *   modelPicker: boolean;
 * }} AgentBackendCapabilities */

/** @typedef {{
 *   id: AgentBackendId;
 *   name: string;
 *   installed: boolean;
 *   installHint: string;
 *   capabilities: AgentBackendCapabilities;
 * }} AgentBackendDescriptor */

/** @typedef {{
 *   id: string;
 *   agentBackendId: AgentBackendId;
 *   title: string;
 *   directory: string | null;
 *   createdAt: number;
 *   updatedAt: number;
 *   externalSessionKey?: string | null;
 *   messages?: Array<{ role: 'user' | 'assistant'; text: string; at: number }>;
 * }} ExternalAgentSession */

export const AGENT_BACKEND_IDS = /** @type {const} */ ([
  'opencode',
  'claude',
  'cursor',
  'codex',
  'gemini',
]);

export const DEFAULT_AGENT_BACKEND_ID = 'opencode';

/** @type {Record<AgentBackendId, AgentBackendCapabilities>} */
export const BACKEND_CAPABILITIES = {
  opencode: {
    chatStreaming: true,
    toolUi: true,
    permissions: true,
    timelineUndo: true,
    modelPicker: true,
  },
  claude: {
    chatStreaming: true,
    toolUi: true,
    permissions: false,
    timelineUndo: false,
    modelPicker: false,
  },
  cursor: {
    chatStreaming: true,
    toolUi: true,
    permissions: false,
    timelineUndo: false,
    modelPicker: false,
  },
  codex: {
    chatStreaming: true,
    toolUi: true,
    permissions: false,
    timelineUndo: false,
    modelPicker: false,
  },
  gemini: {
    chatStreaming: true,
    toolUi: false,
    permissions: false,
    timelineUndo: false,
    modelPicker: false,
  },
};

export const BACKEND_DISPLAY_NAMES = {
  opencode: 'OpenCode',
  claude: 'Claude Code',
  cursor: 'Cursor',
  codex: 'Codex',
  gemini: 'Gemini',
};

export const isAgentBackendId = (value) => typeof value === 'string' && AGENT_BACKEND_IDS.includes(/** @type {AgentBackendId} */ (value));

export const isExternalSessionId = (sessionId) => typeof sessionId === 'string' && sessionId.startsWith('ext_');
