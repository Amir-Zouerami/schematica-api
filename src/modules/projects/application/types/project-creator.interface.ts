import type { CreateProjectCommand } from '@/modules/projects/application/types/create-project.command';
import type { ProjectReadModel } from '@/modules/projects/application/types/project-read-model.interface';

/** Creates a project for a person. */
export interface ProjectCreator {
	execute(command: CreateProjectCommand): Promise<ProjectReadModel>;
}
