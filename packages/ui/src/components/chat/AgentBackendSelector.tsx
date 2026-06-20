import React from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Icon } from '@/components/icon/Icon';
import { cn } from '@/lib/utils';
import { BACKEND_DISPLAY_NAMES, type AgentBackendId } from '@/lib/agentBackendCapabilities';
import { useAgentBackends } from '@/hooks/useAgentBackends';
import { useSelectionStore } from '@/sync/selection-store';
import { useSessionUIStore } from '@/sync/session-ui-store';
import { toast } from '@/components/ui';

type AgentBackendSelectorProps = {
  className?: string;
  sessionId?: string | null;
  compact?: boolean;
};

export const AgentBackendSelector: React.FC<AgentBackendSelectorProps> = ({
  className,
  sessionId,
  compact = false,
}) => {
  const { backends, defaultAgentBackend, loading } = useAgentBackends();
  const currentSessionId = useSessionUIStore((state) => state.currentSessionId);
  const draftOpen = useSessionUIStore((state) => state.newSessionDraft.open);
  const draftAgentBackend = useSessionUIStore((state) => state.newSessionDraft.agentBackendId);
  const setDraftAgentBackend = useSessionUIStore((state) => state.setDraftAgentBackend);
  const saveSessionAgentBackend = useSelectionStore((state) => state.saveSessionAgentBackend);
  const getSessionAgentBackend = useSelectionStore((state) => state.getSessionAgentBackend);
  const setDefaultAgentBackend = useSelectionStore((state) => state.setDefaultAgentBackend);

  const effectiveSessionId = sessionId ?? currentSessionId;
  const selectedBackend: AgentBackendId = draftOpen
    ? (draftAgentBackend ?? defaultAgentBackend)
    : (effectiveSessionId ? getSessionAgentBackend(effectiveSessionId) : defaultAgentBackend);

  const selectedDescriptor = backends.find((entry) => entry.id === selectedBackend);
  const label = BACKEND_DISPLAY_NAMES[selectedBackend] ?? selectedBackend;

  const handleSelect = (backendId: AgentBackendId) => {
    const descriptor = backends.find((entry) => entry.id === backendId);
    if (descriptor && !descriptor.installed) {
      toast.error('CLI não instalado', { description: descriptor.installHint });
      return;
    }

    if (draftOpen) {
      setDraftAgentBackend(backendId);
      setDefaultAgentBackend(backendId);
      return;
    }

    if (effectiveSessionId) {
      saveSessionAgentBackend(effectiveSessionId, backendId);
    } else {
      setDefaultAgentBackend(backendId);
    }
  };

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2 py-1 typography-micro font-medium',
                'hover:bg-muted/60 transition-colors min-w-0',
                className,
              )}
              disabled={loading}
            >
              <Icon name="ai-agent" className="size-3.5 flex-shrink-0" />
              <span className="truncate max-w-[120px]">{label}</span>
              {!compact && selectedDescriptor && !selectedDescriptor.installed ? (
                <span className="text-destructive">!</span>
              ) : null}
            </button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>Selecionar agente backend</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="min-w-[220px]">
        {backends.map((backend) => (
          <DropdownMenuItem
            key={backend.id}
            disabled={!backend.installed}
            onSelect={() => handleSelect(backend.id)}
            className={cn(selectedBackend === backend.id && 'bg-muted/50')}
          >
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="font-medium">{backend.name}</span>
              {!backend.installed ? (
                <span className="typography-micro text-muted-foreground truncate">{backend.installHint}</span>
              ) : null}
            </div>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
