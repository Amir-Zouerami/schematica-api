import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { CommentResourceKind } from './comment-resource-kind.type';

/** User-submitted comment target and text before domain normalization. */
export interface CommentThreadWriteInput {
	readonly kind: CommentResourceKind;
	readonly label?: string | null;
	readonly entityId?: EntityId | null;
	readonly path?: string | null;
	readonly method?: string | null;
	readonly statusCode?: string | null;
	readonly mediaType?: string | null;
	readonly name?: string | null;
	readonly body: string;
}
