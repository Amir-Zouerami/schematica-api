import type {
	DeleteApiOperationCallbackResult,
	UpsertApiOperationCallbackResult,
} from '@/modules/api-operations/application/types/api-operation-callback-command.types';
import type {
	GetApiOperationCallbackResult,
	ListApiOperationCallbacksResult,
} from '@/modules/api-operations/application/types/api-operation-callback-query.types';
import type { ApiOperationCallbackState } from '@/modules/api-operations/domain/types/api-operation-callback-state.interface';

import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';

import type { ApiOperationCallbackListResponseDto } from '../dto/api-operation-callback-list-response.dto';
import type { ApiOperationCallbackReadResponseDto } from '../dto/api-operation-callback-read-response.dto';
import type { ApiOperationCallbackResponseDto } from '../dto/api-operation-callback-response.dto';
import type { ApiOperationCallbackWriteResponseDto } from '../dto/api-operation-callback-write-response.dto';
import type { DeleteApiOperationCallbackResponseDto } from '../dto/delete-api-operation-callback-response.dto';

export function toApiOperationCallbackResponseDto(
	callback: ApiOperationCallbackState,
): ApiOperationCallbackResponseDto {
	return {
		path: callback.path,
		method: callback.method,
		name: callback.name,
		rawCallback: callback.rawCallback,
	};
}

export function toApiOperationCallbackListResponseDto(
	result: ListApiOperationCallbacksResult,
): ApiOperationCallbackListResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		callbacks: result.callbacks.map(toApiOperationCallbackResponseDto),
	};
}

export function toApiOperationCallbackReadResponseDto(
	result: GetApiOperationCallbackResult,
): ApiOperationCallbackReadResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		callback: toApiOperationCallbackResponseDto(result.callback),
	};
}

export function toApiOperationCallbackWriteResponseDto(
	result: UpsertApiOperationCallbackResult,
): ApiOperationCallbackWriteResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		callback: toApiOperationCallbackResponseDto(result.callback),
	};
}

export function toDeleteApiOperationCallbackResponseDto(
	result: DeleteApiOperationCallbackResult,
): DeleteApiOperationCallbackResponseDto {
	return {
		deleted: result.deleted,
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}
