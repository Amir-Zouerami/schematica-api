import type {
	DeleteApiOperationServerResult,
	UpsertApiOperationServerResult,
} from '@/modules/api-operations/application/types/api-operation-server-command.types';
import type {
	GetApiOperationServerResult,
	ListApiOperationServersResult,
} from '@/modules/api-operations/application/types/api-operation-server-query.types';
import type { ApiOperationServerState } from '@/modules/api-operations/domain/types/api-operation-server-state.interface';

import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';

import type { ApiOperationServerListResponseDto } from '../dto/api-operation-server-list-response.dto';
import type { ApiOperationServerReadResponseDto } from '../dto/api-operation-server-read-response.dto';
import type { ApiOperationServerResponseDto } from '../dto/api-operation-server-response.dto';
import type { ApiOperationServerWriteResponseDto } from '../dto/api-operation-server-write-response.dto';
import type { DeleteApiOperationServerResponseDto } from '../dto/delete-api-operation-server-response.dto';

export function toApiOperationServerResponseDto(
	server: ApiOperationServerState,
): ApiOperationServerResponseDto {
	return {
		path: server.path,
		method: server.method,
		url: server.url,
		description: server.description,
		variables: server.variables,
		rawServer: server.rawServer,
	};
}

export function toApiOperationServerListResponseDto(
	result: ListApiOperationServersResult,
): ApiOperationServerListResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		servers: result.servers.map(toApiOperationServerResponseDto),
	};
}

export function toApiOperationServerReadResponseDto(
	result: GetApiOperationServerResult,
): ApiOperationServerReadResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		server: toApiOperationServerResponseDto(result.server),
	};
}

export function toApiOperationServerWriteResponseDto(
	result: UpsertApiOperationServerResult,
): ApiOperationServerWriteResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		server: toApiOperationServerResponseDto(result.server),
	};
}

export function toDeleteApiOperationServerResponseDto(
	result: DeleteApiOperationServerResult,
): DeleteApiOperationServerResponseDto {
	return {
		deleted: result.deleted,
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}
