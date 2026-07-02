import type { CollaborationLockState } from '@/modules/collaboration/domain/types/collaboration-lock-state.interface';
import type { CollaborationPresenceState } from '@/modules/collaboration/domain/types/collaboration-presence-state.interface';
import type { CollaborationState } from '@/modules/collaboration/domain/types/collaboration-state.interface';

export interface CollaborationStateResult {
	readonly state: CollaborationState;
}

export interface CollaborationPresenceResult {
	readonly presence: CollaborationPresenceState;
}

export interface CollaborationLockResult {
	readonly lock: CollaborationLockState;
}

export interface ReleaseCollaborationLockResult {
	readonly released: boolean;
}

export interface CollaborationDiagnostics {
	readonly websocketEnabled: boolean;
	readonly websocketPath: string;
	readonly provider: 'in-memory';
	readonly presenceTtlSeconds: number;
	readonly lockTtlSeconds: number;
	readonly activePresences: number;
	readonly activeLocks: number;
}
