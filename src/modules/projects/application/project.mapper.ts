import type { Project } from '../domain/project.entity';
import type { ProjectReadModel } from './types/project-read-model.interface';

/**
 * Converts the domain aggregate into an application read model. Keeping this mapping outside the
 * entity avoids turning domain objects into transport DTOs.
 */
export function toProjectReadModel(project: Project, operationCount: number): ProjectReadModel {
	return {
		id: project.id,
		namespaceId: project.namespaceId,
		name: project.name,
		description: project.description,
		validation: project.validation,
		links: project.links,
		operationCount,
		createdAt: project.createdAt.toISOString(),
		updatedAt: project.updatedAt.toISOString(),
	};
}
