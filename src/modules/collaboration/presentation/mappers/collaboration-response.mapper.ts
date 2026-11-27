import type { CollaborationActorState } from '@/modules/collaboration/domain/types/collaboration-actor-state.interface';
import type { CollaborationLockState } from '@/modules/collaboration/domain/types/collaboration-lock-state.interface';
import type { CollaborationPresenceState } from '@/modules/collaboration/domain/types/collaboration-presence-state.interface';
import type { CollaborationResourceState } from '@/modules/collaboration/domain/types/collaboration-resource-state.interface';
import type { CollaborationState } from '@/modules/collaboration/domain/types/collaboration-state.interface';

import { CollaborationResource } from '@/modules/collaboration/domain/collaboration-resource';

import type { CollaborationActorResponseDto } from '../dto/collaboration-actor-response.dto';
import type { CollaborationLockResponseDto } from '../dto/collaboration-lock-response.dto';
import type { CollaborationPresenceResponseDto } from '../dto/collaboration-presence-response.dto';
import type { CollaborationResourceResponseDto } from '../dto/collaboration-resource-response.dto';
import type { CollaborationResourceDto } from '../dto/collaboration-resource.dto';
import type { CollaborationStateResponseDto } from '../dto/collaboration-state-response.dto';

export function toCollaborationResourceState(
	input: CollaborationResourceDto,
): CollaborationResourceState {
	return CollaborationResource.create({
		kind: input.kind,
		label: input.label ?? null,
		path: input.path ?? null,
		method: input.method ?? null,
		statusCode: input.statusCode ?? null,
		mediaType: input.mediaType ?? null,
		name: input.name ?? null,
	}).toState();
}

export function toCollaborationStateResponseDto(
	state: CollaborationState,
): CollaborationStateResponseDto {
	return {
		presences: state.presences.map(toPresenceResponseDto),
		locks: state.locks.map(toLockResponseDto),
		staleItemsRemoved: state.staleItemsRemoved,
	};
}

export function toPresenceResponseDto(
	state: CollaborationPresenceState,
): CollaborationPresenceResponseDto {
	return {
		id: state.id,
		projectId: state.projectId,
		actor: toActorResponseDto(state.actor),
		status: state.status,
		resource: state.resource === null ? null : toResourceResponseDto(state.resource),
		clientId: state.clientId,
		connectionId: state.connectionId,
		lastSeenAt: state.lastSeenAt.toISOString(),
		expiresAt: state.expiresAt.toISOString(),
	};
}

export function toLockResponseDto(state: CollaborationLockState): CollaborationLockResponseDto {
	return {
		id: state.id,
		projectId: state.projectId,
		resource: toResourceResponseDto(state.resource),
		owner: toActorResponseDto(state.owner),
		reason: state.reason,
		clientId: state.clientId,
		createdAt: state.createdAt.toISOString(),
		renewedAt: state.renewedAt.toISOString(),
		expiresAt: state.expiresAt.toISOString(),
	};
}

function toActorResponseDto(state: CollaborationActorState): CollaborationActorResponseDto {
	return {
		userId: state.userId,
		displayName: state.displayName,
		email: state.email,
	};
}

function toResourceResponseDto(
	state: CollaborationResourceState,
): CollaborationResourceResponseDto {
	return { ...state };
}
