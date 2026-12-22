import type { Project } from '@/modules/projects/domain/project.entity';

import { projectNameTaken } from './errors/project-errors';

/** A name belongs to one project per namespace, so two never look alike in the same list. */
export function assertNameIsFree(existing: Project | null, project: Project): void {
	if (existing !== null && existing.id !== project.id) throw projectNameTaken(project.name);
}
