import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface RetargetOperationCommentsCommand {
	readonly projectId: EntityId;
	readonly from: { readonly path: string; readonly method: string };
	readonly to: { readonly path: string; readonly method: string };
}
