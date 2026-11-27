import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ApplicationError } from '@/shared/application/application-error';

import type { CommentResourceState } from './types/comment-resource-state.interface';

import { type CommentResourceKind, commentResourceKinds } from './types/comment-resource-kind.type';

/**
 * Builds a deterministic target key for comments. It mirrors collaboration-resource intent but keeps
 * comment targets versionable so future thread migrations do not depend on live lock key semantics.
 */
export class CommentResource {
	private constructor(private readonly state: CommentResourceState) {}

	static create(input: {
		readonly kind: CommentResourceKind;
		readonly label?: string | null;
		readonly entityId?: EntityId | null;
		readonly path?: string | null;
		readonly method?: string | null;
		readonly statusCode?: string | null;
		readonly mediaType?: string | null;
		readonly name?: string | null;
	}): CommentResource {
		if (!commentResourceKinds.includes(input.kind)) {
			throw new ApplicationError('VALIDATION_FAILED', 'Unknown comment resource kind.');
		}

		const path = normalizeNullable(input.path);
		const method = normalizeNullable(input.method)?.toUpperCase() ?? null;
		const statusCode = normalizeNullable(input.statusCode);
		const mediaType = normalizeNullable(input.mediaType);
		const name = normalizeNullable(input.name);
		const label = normalizeNullable(input.label);
		const entityId = input.entityId ?? null;
		const key = buildResourceKey({
			kind: input.kind,
			entityId,
			path,
			method,
			statusCode,
			mediaType,
			name,
		});

		return new CommentResource({
			kind: input.kind,
			key,
			label,
			entityId,
			path,
			method,
			statusCode,
			mediaType,
			name,
		});
	}

	static rehydrate(state: CommentResourceState): CommentResource {
		return new CommentResource({ ...state });
	}

	get key(): string {
		return this.state.key;
	}

	toState(): CommentResourceState {
		return { ...this.state };
	}
}

function normalizeNullable(value: string | null | undefined): string | null {
	if (value === null || value === undefined) return null;
	const normalized = value.trim();
	return normalized.length === 0 ? null : normalized;
}

function buildResourceKey(input: {
	readonly kind: CommentResourceKind;
	readonly entityId: EntityId | null;
	readonly path: string | null;
	readonly method: string | null;
	readonly statusCode: string | null;
	readonly mediaType: string | null;
	readonly name: string | null;
}): string {
	const parts = [
		input.kind,
		input.entityId ?? '-',
		input.path ?? '-',
		input.method ?? '-',
		input.statusCode ?? '-',
		input.mediaType ?? '-',
		input.name ?? '-',
	];

	return parts.map((part) => encodeURIComponent(part)).join(':');
}
