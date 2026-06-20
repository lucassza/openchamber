# Agent Backends (Fork)

Multi-agent backend module for executing official CLIs via Node.js spawn.

## Routes

- `GET /api/agent-backends` — list backends, install status, capabilities
- `GET /api/agent-backends/sessions` — external (non-OpenCode) sessions
- `POST /api/agent-backends/:backendId/sessions` — create external session
- `POST /api/agent-backends/:backendId/sessions/:sessionId/messages` — stream NDJSON OpenCode-shaped events
- `DELETE /api/agent-backends/sessions/:sessionId` — delete external session
- `POST /api/agent-backends/sessions/:sessionId/abort` — abort in-flight CLI run

## Config

- Repo default: `config/agent-backends.json`
- User override: `~/.config/openchamber/agent-backends.json`
