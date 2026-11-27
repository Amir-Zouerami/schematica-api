import type { ApiSecurityRequirementState } from '@/modules/api-metadata/domain/types/api-security-requirement-state.interface';

import type { ApiSecurityRequirementResponseDto } from '../dto/api-security-requirement-response.dto';

/** Maps root-level security requirement state to the HTTP DTO contract. */
export function toApiSecurityRequirementResponseDto(
	requirement: ApiSecurityRequirementState,
): ApiSecurityRequirementResponseDto {
	return {
		index: requirement.index,
		schemeNames: requirement.schemeNames,
		rawRequirement: requirement.rawRequirement,
	};
}
