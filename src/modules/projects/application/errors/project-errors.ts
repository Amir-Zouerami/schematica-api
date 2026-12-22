import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ApplicationError } from '@/shared/application/application-error';

/**
 * Centralizes project use-case failures so controllers do not duplicate message or code choices.
 */
export function projectNotFound(projectId: EntityId): ApplicationError {
	return new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.', {
		severity: 'info',
		details: { projectId },
	});
}

/** Names are unique within a namespace, so the person is told which one to change. */
export function projectNameTaken(name: string): ApplicationError {
	return new ApplicationError(
		'RESOURCE_CONFLICT',
		`A project named "${name}" already exists in this namespace. Choose a different name.`,
	);
}
