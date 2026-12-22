import type { ProjectReadModel } from '@/modules/projects/application/types/project-read-model.interface';
import type { PaginatedResult } from '@/shared/application/types/pagination.type';

import { projectEtag } from '@/modules/projects/domain/project-etag';

import type { ProjectListResponseDto } from '../dto/project-list-response.dto';
import type { ProjectResponseDto } from '../dto/project-response.dto';

/**
 * Maps application read models into HTTP DTO shapes. This keeps controllers thin and prevents DTO
 * decorators from leaking into the application layer.
 */
export function toProjectResponseDto(project: ProjectReadModel): ProjectResponseDto {
	return {
		id: project.id,
		namespaceId: project.namespaceId,
		name: project.name,
		description: project.description,
		validation: { ...project.validation },
		links: project.links.map((link) => ({ ...link })),
		operationCount: project.operationCount,
		etag: projectEtag(project.updatedAt),
		createdAt: project.createdAt,
		updatedAt: project.updatedAt,
	};
}

export function toProjectListResponseDto(
	projects: PaginatedResult<ProjectReadModel>,
): ProjectListResponseDto {
	return {
		items: projects.items.map(toProjectResponseDto),
		meta: projects.meta,
	};
}
