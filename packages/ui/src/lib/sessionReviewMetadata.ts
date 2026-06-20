import type { Session } from '@opencode-ai/sdk/v2';

export type SessionMetadataRecord = Record<string, unknown>;

import type { AgentBackendId } from '@/lib/agentBackendCapabilities';
import { DEFAULT_AGENT_BACKEND_ID, isAgentBackendId } from '@/lib/agentBackendCapabilities';

type OpenChamberMetadata = {
  kind?: 'review';
  originalSessionID?: string;
  reviewSessionID?: string;
  agentBackendId?: AgentBackendId;
  externalSessionKey?: string | null;
  external?: boolean;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value));

export const getSessionMetadata = (session: Session | null | undefined): SessionMetadataRecord => {
  const metadata = (session as (Session & { metadata?: unknown }) | null | undefined)?.metadata;
  return isRecord(metadata) ? metadata : {};
};

const getOpenChamberMetadata = (metadata: SessionMetadataRecord): OpenChamberMetadata => {
  const value = metadata.openchamber;
  return isRecord(value) ? value as OpenChamberMetadata : {};
};

export const getAgentBackendId = (session: Session | null | undefined): AgentBackendId => {
  const value = getOpenChamberMetadata(getSessionMetadata(session)).agentBackendId;
  return isAgentBackendId(value) ? value : DEFAULT_AGENT_BACKEND_ID;
};

export const isExternalAgentSession = (session: Session | null | undefined): boolean => {
  const metadata = getOpenChamberMetadata(getSessionMetadata(session));
  return metadata.external === true || (typeof session?.id === 'string' && session.id.startsWith('ext_'));
};

export const withAgentBackendId = (
  metadata: SessionMetadataRecord,
  agentBackendId: AgentBackendId,
): SessionMetadataRecord => {
  const current = getOpenChamberMetadata(metadata);
  return {
    ...metadata,
    openchamber: {
      ...current,
      agentBackendId,
    },
  };
};

export const getReviewSessionID = (session: Session | null | undefined): string | null => {
  const value = getOpenChamberMetadata(getSessionMetadata(session)).reviewSessionID;
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
};

export const getOriginalSessionID = (session: Session | null | undefined): string | null => {
  const value = getOpenChamberMetadata(getSessionMetadata(session)).originalSessionID;
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
};

export const isReviewSession = (session: Session | null | undefined): boolean =>
  getOpenChamberMetadata(getSessionMetadata(session)).kind === 'review' && Boolean(getOriginalSessionID(session));

export const withReviewSessionLink = (
  metadata: SessionMetadataRecord,
  reviewSessionID: string,
): SessionMetadataRecord => {
  const current = getOpenChamberMetadata(metadata);
  return {
    ...metadata,
    openchamber: {
      ...current,
      reviewSessionID,
    },
  };
};

export const withReviewSessionMarker = (
  metadata: SessionMetadataRecord,
  originalSessionID: string,
): SessionMetadataRecord => {
  const current = getOpenChamberMetadata(metadata);
  return {
    ...metadata,
    openchamber: {
      ...current,
      kind: 'review' as const,
      originalSessionID,
    },
  };
};

export const withoutReviewSessionLink = (
  metadata: SessionMetadataRecord,
  reviewSessionID: string,
): SessionMetadataRecord => {
  const current = getOpenChamberMetadata(metadata);
  if (current.reviewSessionID !== reviewSessionID) return metadata;

  const restOpenChamber = { ...current };
  delete restOpenChamber.reviewSessionID;
  const next: SessionMetadataRecord = { ...metadata };
  if (Object.keys(restOpenChamber).length > 0) {
    next.openchamber = restOpenChamber;
  } else {
    delete next.openchamber;
  }
  return next;
};
