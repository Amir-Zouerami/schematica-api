import type {
	DeleteApiComponentObjectResult,
	UpsertApiComponentObjectResult,
} from '@/modules/api-components/application/types/api-component-object-command.types';
import type {
	GetApiComponentObjectResult,
	ListApiComponentObjectsResult,
} from '@/modules/api-components/application/types/api-component-object-query.types';
import type { ApiComponentObjectState } from '@/modules/api-components/domain/types/api-component-object-state.interface';

import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';

import type { ApiComponentObjectListResponseDto } from '../dto/api-component-object-list-response.dto';
import type { ApiComponentObjectReadResponseDto } from '../dto/api-component-object-read-response.dto';
import type { ApiComponentObjectResponseDto } from '../dto/api-component-object-response.dto';
import type { ApiComponentObjectWriteResponseDto } from '../dto/api-component-object-write-response.dto';
import type { DeleteApiComponentObjectResponseDto } from '../dto/delete-api-component-object-response.dto';

export function toApiComponentObjectListResponseDto(
	result: ListApiComponentObjectsResult,
): ApiComponentObjectListResponseDto {
	return {
		components: result.components.map(toApiComponentObjectResponseDto),
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}

export function toApiComponentObjectReadResponseDto(
	result: GetApiComponentObjectResult,
): ApiComponentObjectReadResponseDto {
	return {
		component: toApiComponentObjectResponseDto(result.component),
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}

export function toApiComponentObjectWriteResponseDto(
	result: UpsertApiComponentObjectResult,
): ApiComponentObjectWriteResponseDto {
	return {
		component: toApiComponentObjectResponseDto(result.component),
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}

export function toDeleteApiComponentObjectResponseDto(
	result: DeleteApiComponentObjectResult,
): DeleteApiComponentObjectResponseDto {
	return {
		deleted: result.deleted,
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}

function toApiComponentObjectResponseDto(
	state: ApiComponentObjectState,
): ApiComponentObjectResponseDto {
	return {
		kind: state.kind,
		sectionKey: state.sectionKey,
		name: state.name,
		description: state.description,
		required: state.required,
		rawComponent: state.rawComponent,
	};
}
