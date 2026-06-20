# Multi-agent Backends

Plataforma multiagente do fork OpenChamber: executa CLIs oficiais via Node.js (`spawn`) sem copiar código proprietário.

## Backends suportados

| ID | CLI | Detecção |
|----|-----|----------|
| `opencode` | OpenCode (fluxo nativo via SDK) | `which opencode` |
| `claude` | Claude Code | `which claude` |
| `cursor` | Cursor Agent | `which cursor-agent` ou `which agent` |
| `codex` | OpenAI Codex | `which codex` |
| `gemini` | Gemini CLI | `which gemini` |

## Configuração

Defaults versionados: [`config/agent-backends.json`](../config/agent-backends.json)

Override local: `~/.config/openchamber/agent-backends.json`

```json
{
  "enabled": true,
  "defaultAgentBackend": "opencode",
  "backends": ["opencode", "claude", "cursor", "codex", "gemini"]
}
```

## API

- `GET /api/agent-backends` — lista backends, status de instalação e capacidades
- `GET /api/agent-backends/sessions` — sessões externas (`ext_*`)
- `POST /api/agent-backends/:backendId/sessions` — criar sessão externa
- `POST /api/agent-backends/:backendId/sessions/:sessionId/messages` — enviar prompt (NDJSON streaming)
- `DELETE /api/agent-backends/sessions/:sessionId` — remover sessão externa

## Persistência por conversa

- OpenCode: `session.metadata.openchamber.agentBackendId`
- Externas: `~/.config/openchamber/agent-sessions/<id>.json`
- UI: `selection-store` → `sessionAgentBackendSelections`

## Capacidades por backend

| Recurso | OpenCode | CLIs externos |
|---------|----------|---------------|
| Chat + streaming | Sim | Sim |
| Model/agent picker OpenCode | Sim | Oculto |
| Timeline /undo / fork | Sim | Não |
| Permissions UI | Sim | Não |

## Desenvolvimento

```bash
bun install
bun run type-check
bun run --cwd packages/web test
```

Teste manual: criar sessões com backends diferentes e enviar prompts; verificar mensagem amigável quando CLI ausente.
