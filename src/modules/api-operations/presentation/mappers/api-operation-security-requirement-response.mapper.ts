import type {
	DeleteApiOperationSecurityRequirementResult,
	UpsertApiOperationSecurityRequirementResult,
} from '@/modules/api-operations/application/types/api-operation-security-requirement-command.types';
import type {
	GetApiOperationSecurityRequirementResult,
	ListApiOperationSecurityRequirementsResult,
} from '@/modules/api-operations/application/types/api-operation-security-requirement-query.types';
import type { ApiOperationSecurityRequirementState } from '@/modules/api-operations/domain/types/api-operation-security-requirement-state.interface';

import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';

import type { ApiOperationSecurityRequirementListResponseDto } from '../dto/api-operation-security-requirement-list-response.dto';
import type { ApiOperationSecurityRequirementReadResponseDto } from '../dto/api-operation-security-requirement-read-response.dto';
import type { ApiOperationSecurityRequirementResponseDto } from '../dto/api-operation-security-requirement-response.dto';
import type { ApiOperationSecurityRequirementWriteResponseDto } from '../dto/api-operation-security-requirement-write-response.dto';
import type { DeleteApiOperationSecurityRequirementResponseDto } from '../dto/delete-api-operation-security-requirement-response.dto';

export function toApiOperationSecurityRequirementResponseDto(
	requirement: ApiOperationSecurityRequirementState,
): ApiOperationSecurityRequirementResponseDto {
	return {
		path: requirement.path,
		method: requirement.method,
		index: requirement.index,
		schemeNames: requirement.schemeNames,
		rawRequirement: requirement.rawRequirement,
	};
}

export function toApiOperationSecurityRequirementListResponseDto(
	result: ListApiOperationSecurityRequirementsResult,
): ApiOperationSecurityRequirementListResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		requirements: result.requirements.map(toApiOperationSecurityRequirementResponseDto),
	};
}

export function toApiOperationSecurityRequirementReadResponseDto(
	result: GetApiOperationSecurityRequirementResult,
): ApiOperationSecurityRequirementReadResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		requirement: toApiOperationSecurityRequirementResponseDto(result.requirement),
	};
}

export function toApiOperationSecurityRequirementWriteResponseDto(
	result: UpsertApiOperationSecurityRequirementResult,
): ApiOperationSecurityRequirementWriteResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		requirement: toApiOperationSecurityRequirementResponseDto(result.requirement),
	};
}

export function toDeleteApiOperationSecurityRequirementResponseDto(
	result: DeleteApiOperationSecurityRequirementResult,
): DeleteApiOperationSecurityRequirementResponseDto {
	return {
		deleted: result.deleted,
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}
