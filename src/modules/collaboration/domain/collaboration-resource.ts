import { DomainError } from '@/shared/domain/domain-error';

import type { CollaborationResourceKind } from './types/collaboration-resource-kind.type';
import type { CollaborationResourceState } from './types/collaboration-resource-state.interface';

const allowedKinds: readonly CollaborationResourceKind[] = [
	'api_document',
	'api_operation',
	'api_response',
	'api_component_schema',
	'api_metadata',
	'api_environment',
	'project',
];

/**
 * Normalizes collaboration resource identity into a deterministic lock key. The key format is kept
 * independent from HTTP routes so future frontend route changes do not invalidate active locks.
 */
export class CollaborationResource {
	private constructor(private readonly state: CollaborationResourceState) {}

	static create(input: {
		readonly kind: CollaborationResourceKind;
		readonly label?: string | null;
		readonly path?: string | null;
		readonly method?: string | null;
		readonly statusCode?: string | null;
		readonly mediaType?: string | null;
		readonly name?: string | null;
	}): CollaborationResource {
		if (!allowedKinds.includes(input.kind)) {
			throw new DomainError('DOMAIN_RULE_VIOLATION', 'Unknown collaboration resource kind.');
		}

		const method = normalizeNullable(input.method)?.toUpperCase() ?? null;
		const path = normalizeNullable(input.path) ?? null;
		const statusCode = normalizeNullable(input.statusCode) ?? null;
		const mediaType = normalizeNullable(input.mediaType) ?? null;
		const name = normalizeNullable(input.name) ?? null;
		const label = normalizeNullable(input.label) ?? null;
		const key = buildResourceKey({
			kind: input.kind,
			path,
			method,
			statusCode,
			mediaType,
			name,
		});

		return new CollaborationResource({
			kind: input.kind,
			key,
			label,
			path,
			method,
			statusCode,
			mediaType,
			name,
		});
	}

	static rehydrate(state: CollaborationResourceState): CollaborationResource {
		return new CollaborationResource({ ...state });
	}

	get key(): string {
		return this.state.key;
	}

	toState(): CollaborationResourceState {
		return { ...this.state };
	}
}

function normalizeNullable(value: string | null | undefined): string | null {
	if (value === null || value === undefined) return null;
	const normalized = value.trim();
	return normalized.length === 0 ? null : normalized;
}

function buildResourceKey(input: {
	readonly kind: CollaborationResourceKind;
	readonly path: string | null;
	readonly method: string | null;
	readonly statusCode: string | null;
	readonly mediaType: string | null;
	readonly name: string | null;
}): string {
	const parts = [
		input.kind,
		input.path ?? '-',
		input.method ?? '-',
		input.statusCode ?? '-',
		input.mediaType ?? '-',
		input.name ?? '-',
	];

	return parts.map((part) => encodeURIComponent(part)).join(':');
}
