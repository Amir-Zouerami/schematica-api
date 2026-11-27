import type { CommentResourceState } from '@/modules/comments/domain/types/comment-resource-state.interface';
import type { RowReader } from '@/platform/database/sql/row-reader';
import type { SqlValue } from '@/platform/database/sql/sql-database.port';

import { commentResourceKinds } from '@/modules/comments/domain/types/comment-resource-kind.type';

/** Column mapping for the resource a comment or notification points at, shared by both tables. */
export function toResourceColumns(
	resource: CommentResourceState,
): Readonly<Record<string, SqlValue>> {
	return {
		resource_kind: resource.kind,
		resource_key: resource.key,
		resource_label: resource.label,
		resource_entity_id: resource.entityId,
		resource_path: resource.path,
		resource_method: resource.method,
		resource_status_code: resource.statusCode,
		resource_media_type: resource.mediaType,
		resource_name: resource.name,
	};
}

export function toResourceState(row: RowReader): CommentResourceState {
	return {
		kind: row.oneOf('resource_kind', commentResourceKinds),
		key: row.text('resource_key'),
		label: row.nullableText('resource_label'),
		entityId: row.nullableEntityId('resource_entity_id'),
		path: row.nullableText('resource_path'),
		method: row.nullableText('resource_method'),
		statusCode: row.nullableText('resource_status_code'),
		mediaType: row.nullableText('resource_media_type'),
		name: row.nullableText('resource_name'),
	};
}
