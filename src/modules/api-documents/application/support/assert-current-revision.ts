import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ApplicationError } from '@/shared/application/application-error';

import type { ApiDocumentRepository } from '../types/api-document-repository.interface';

/**
 * The If-Match guard of a write. Call it inside the transaction that saves, so nothing can change
 * between the check and the save. Revision 0 means the project has no document yet.
 */
export async function assertCurrentRevision(
	documents: ApiDocumentRepository,
	projectId: EntityId,
	expectedRevision: number,
): Promise<void> {
	const currentRevision = (await documents.findCurrentByProjectId(projectId))?.revision ?? 0;
	if (currentRevision === expectedRevision) return;

	throw new ApplicationError(
		'PRECONDITION_FAILED',
		'Active API document revision does not match If-Match.',
		{ details: { expectedRevision, currentRevision } },
	);
}
