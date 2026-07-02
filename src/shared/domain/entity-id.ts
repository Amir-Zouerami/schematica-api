import { randomUUID } from 'node:crypto';

import type { EntityId } from './types/entity-id.type';

const uuidLikePattern =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

/**
 * Creates IDs at the domain boundary instead of letting infrastructure-specific IDs leak inward.
 * Repositories can still map this value to database-native text/uuid columns.
 */
export function createEntityId(): EntityId {
	return randomUUID() as EntityId;
}

/**
 * Converts a persisted ID back into the branded form after basic shape validation. This keeps raw
 * request values from being treated as trusted entity IDs before validation.
 */
export function parseEntityId(value: string): EntityId {
	if (!uuidLikePattern.test(value)) {
		throw new Error('Invalid entity identifier.');
	}

	return value as EntityId;
}
