export type AgentBackendId = 'opencode' | 'claude' | 'cursor' | 'codex' | 'gemini';

export type AgentBackendCapabilities = {
  chatStreaming: boolean;
  toolUi: boolean;
  permissions: boolean;
  timelineUndo: boolean;
  modelPicker: boolean;
};

export const AGENT_BACKEND_IDS: AgentBackendId[] = [
  'opencode',
  'claude',
  'cursor',
  'codex',
  'gemini',
];

export const DEFAULT_AGENT_BACKEND_ID: AgentBackendId = 'opencode';

export const BACKEND_DISPLAY_NAMES: Record<AgentBackendId, string> = {
  opencode: 'OpenCode',
  claude: 'Claude',
  cursor: 'Cursor',
  codex: 'Codex',
  gemini: 'Gemini',
};

export const BACKEND_CAPABILITIES: Record<AgentBackendId, AgentBackendCapabilities> = {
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

export const isAgentBackendId = (value: unknown): value is AgentBackendId =>
  typeof value === 'string' && AGENT_BACKEND_IDS.includes(value as AgentBackendId);

export const isExternalSessionId = (sessionId: string | null | undefined): boolean =>
  typeof sessionId === 'string' && sessionId.startsWith('ext_');

export const getBackendCapabilities = (backendId: AgentBackendId): AgentBackendCapabilities =>
  BACKEND_CAPABILITIES[backendId] ?? BACKEND_CAPABILITIES.opencode;

export const usesOpenCodeRuntime = (backendId: AgentBackendId): boolean => backendId === 'opencode';
