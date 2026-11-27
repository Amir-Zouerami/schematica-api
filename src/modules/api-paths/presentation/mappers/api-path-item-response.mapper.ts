import type { ApiPathItemDetailResult } from '@/modules/api-paths/application/types/api-path-item-detail.result';
import type { ApiPathItemListResult } from '@/modules/api-paths/application/types/api-path-item-list.result';
import type { ApiPathItemWriteResult } from '@/modules/api-paths/application/types/api-path-item-write.result';
import type { DeleteApiPathItemResult } from '@/modules/api-paths/application/types/delete-api-path-item.result';
import type { ApiPathItemState } from '@/modules/api-paths/domain/types/api-path-item-state.interface';

import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';

import type { ApiPathItemDetailResponseDto } from '../dto/api-path-item-detail-response.dto';
import type { ApiPathItemListResponseDto } from '../dto/api-path-item-list-response.dto';
import type { ApiPathItemResponseDto } from '../dto/api-path-item-response.dto';
import type { ApiPathItemWriteResponseDto } from '../dto/api-path-item-write-response.dto';
import type { DeleteApiPathItemResponseDto } from '../dto/delete-api-path-item-response.dto';

export function toApiPathItemResponseDto(pathItem: ApiPathItemState): ApiPathItemResponseDto {
	return {
		path: pathItem.path,
		summary: pathItem.summary,
		description: pathItem.description,
		operationMethods: [...pathItem.operationMethods],
		parameterCount: pathItem.parameterCount,
		serverCount: pathItem.serverCount,
		parameters: pathItem.parameters.map((parameter) => ({ ...parameter })),
		servers: pathItem.servers.map((server) => ({ ...server })),
		rawPathItem: pathItem.rawPathItem,
	};
}

export function toApiPathItemListResponseDto(
	result: ApiPathItemListResult,
): ApiPathItemListResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		paths: result.paths.map(toApiPathItemResponseDto),
	};
}

export function toApiPathItemDetailResponseDto(
	result: ApiPathItemDetailResult,
): ApiPathItemDetailResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		pathItem: toApiPathItemResponseDto(result.pathItem),
	};
}

export function toApiPathItemWriteResponseDto(
	result: ApiPathItemWriteResult,
): ApiPathItemWriteResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		pathItem: toApiPathItemResponseDto(result.pathItem),
	};
}

export function toDeleteApiPathItemResponseDto(
	result: DeleteApiPathItemResult,
): DeleteApiPathItemResponseDto {
	return {
		deleted: result.deleted,
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}
