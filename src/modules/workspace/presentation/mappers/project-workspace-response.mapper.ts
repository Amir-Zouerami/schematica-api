import type { ProjectWorkspaceSummaryReadModel } from '@/modules/workspace/application/types/project-workspace-summary.result';

import { toProjectResponseDto } from '@/modules/projects/presentation/mappers/project-response.mapper';

import type { ProjectWorkspaceSummaryResponseDto } from '../dto/project-workspace-summary-response.dto';

/** Converts workspace read models into the route DTO consumed by the future project editor shell. */
export function toProjectWorkspaceSummaryResponseDto(
	result: ProjectWorkspaceSummaryReadModel,
): ProjectWorkspaceSummaryResponseDto {
	return {
		project: toProjectResponseDto(result.project),
		actor: {
			role: result.actor.role,
			permissions: [...result.actor.permissions],
		},
		document: result.document === null ? null : { ...result.document },
		latestExport: result.latestExport === null ? null : { ...result.latestExport },
		counts: { ...result.counts },
	};
}
