import type { CollaborationLockState } from './collaboration-lock-state.interface';
import type { CollaborationPresenceState } from './collaboration-presence-state.interface';

/** Project-scoped collaboration snapshot returned to clients. */
export interface CollaborationState {
	readonly presences: readonly CollaborationPresenceState[];
	readonly locks: readonly CollaborationLockState[];
	readonly staleItemsRemoved: number;
}
