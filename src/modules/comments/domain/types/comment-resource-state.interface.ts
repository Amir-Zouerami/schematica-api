import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { CommentResourceKind } from './comment-resource-kind.type';

/** OpenAPI-aware target identity for a comment thread. */
export interface CommentResourceState {
	readonly kind: CommentResourceKind;
	readonly key: string;
	readonly label: string | null;
	readonly entityId: EntityId | null;
	readonly path: string | null;
	readonly method: string | null;
	readonly statusCode: string | null;
	readonly mediaType: string | null;
	readonly name: string | null;
}
