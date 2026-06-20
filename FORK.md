# Fork OpenChamber — Multi-agent Backends

Este fork adiciona suporte a múltiplos agentes CLI preservando compatibilidade com upstream.

## Touch points upstream (arquivos alterados)

| Arquivo | Motivo |
|---------|--------|
| `packages/web/server/index.js` | Registra `fork-extensions.js` |
| `packages/ui/src/sync/submit.ts` | *(não alterado — dispatch via `routeMessage`)* |
| `packages/ui/src/sync/session-actions.ts` | Criação/remoção de sessões externas |
| `packages/ui/src/sync/session-ui-store.ts` | `routeMessage` dispatch + draft backend |
| `packages/ui/src/sync/selection-store.ts` | Persistência `agentBackendId` por sessão |
| `packages/ui/src/sync/sync-context.tsx` | Applier de eventos para backends externos |
| `packages/ui/src/sync/sync-refs.ts` | `applySyncDirectoryEvent` |
| `packages/ui/src/lib/sessionReviewMetadata.ts` | Metadados `metadata.openchamber.agentBackendId` |
| `packages/ui/src/components/chat/ModelControls.tsx` | Seletor + ocultação de controles OpenCode |
| `packages/ui/src/stores/useGlobalSessionsStore.ts` | Merge sessões externas na sidebar |

## Arquivos novos (fork-only)

- `config/agent-backends.json`
- `packages/web/server/fork-extensions.js`
- `packages/web/server/lib/agent-providers/**`
- `packages/ui/src/hooks/useAgentBackends.ts`
- `packages/ui/src/lib/agentBackendCapabilities.ts`
- `packages/ui/src/lib/agentBackendDispatch.ts`
- `packages/ui/src/components/chat/AgentBackendSelector.tsx`
- `docs/MULTI_AGENT_BACKENDS.md`

## Merge upstream

1. Preferir resolver conflitos mantendo upstream no core OpenCode.
2. Reaplicar apenas os hooks listados acima.
3. `fork-extensions.js` e `agent-providers/` podem permanecer inteiros sem merge.
