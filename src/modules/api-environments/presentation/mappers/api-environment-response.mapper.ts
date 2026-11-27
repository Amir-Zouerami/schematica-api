import type {
	ApiEnvironmentListResult,
	ApiEnvironmentResult,
	DeleteApiEnvironmentResult,
} from '@/modules/api-environments/application/types/api-environment.result';
import type { ApiEnvironmentState } from '@/modules/api-environments/domain/types/api-environment-state.interface';

import { apiEnvironmentEtag } from '@/modules/api-environments/domain/api-environment-etag';

import type { ApiEnvironmentListResponseDto } from '../dto/api-environment-list-response.dto';
import type { ApiEnvironmentResponseDto } from '../dto/api-environment-response.dto';
import type { DeleteApiEnvironmentResponseDto } from '../dto/delete-api-environment-response.dto';

export function toApiEnvironmentResponseDto(
	result: ApiEnvironmentResult,
): ApiEnvironmentResponseDto {
	return toApiEnvironmentStateResponseDto(result.environment);
}

export function toApiEnvironmentListResponseDto(
	result: ApiEnvironmentListResult,
): ApiEnvironmentListResponseDto {
	return { items: result.items.map(toApiEnvironmentStateResponseDto) };
}

export function toDeleteApiEnvironmentResponseDto(
	result: DeleteApiEnvironmentResult,
): DeleteApiEnvironmentResponseDto {
	return { deleted: result.deleted };
}

function toApiEnvironmentStateResponseDto(state: ApiEnvironmentState): ApiEnvironmentResponseDto {
	return {
		id: state.id,
		projectId: state.projectId,
		name: state.name,
		description: state.description,
		variables: state.variables.map((variable) => ({
			key: variable.key,
			value: variable.secret ? null : variable.value,
			enabled: variable.enabled,
			secret: variable.secret,
			secretValueSet: variable.secret && variable.value.length > 0,
			description: variable.description,
		})),
		createdAt: state.createdAt.toISOString(),
		updatedAt: state.updatedAt.toISOString(),
		etag: apiEnvironmentEtag(state.updatedAt),
	};
}
