import { Inject, Injectable } from '@nestjs/common';

import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { RecordAuditEventUseCase } from '@/modules/audit-log/application/use-cases/record-audit-event.use-case';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { ApiDocumentRepository } from '../types/api-document-repository.interface';
import type { RestoreApiDocumentRevisionCommand } from '../types/restore-api-document-revision.command';
import type { RestoreApiDocumentRevisionResult } from '../types/restore-api-document-revision.result';

import { assertCurrentRevision } from '../support/assert-current-revision';
import { toAuditActor } from '../support/audit-actor.mapper';
import { API_DOCUMENT_REPOSITORY } from '../tokens/api-documents.tokens';

/**
 * Restores a prior API-document revision by creating a new current revision from the old snapshot.
 * This preserves the append-only timeline and keeps restore safe under the same If-Match discipline
 * as other document mutations.
 */
@Injectable()
export class RestoreApiDocumentRevisionUseCase implements UseCase<
	RestoreApiDocumentRevisionCommand,
	RestoreApiDocumentRevisionResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		private readonly authorizeProjectAction: AuthorizeProjectActionUseCase,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		private readonly recordAuditEvent: RecordAuditEventUseCase,
	) {}

	async execute(
		command: RestoreApiDocumentRevisionCommand,
	): Promise<RestoreApiDocumentRevisionResult> {
		const project = await this.projects.findById(command.projectId);
		if (project === null)
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');

		await this.authorizeProjectAction.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'api_document.update',
		});

		const currentDocument = await this.documents.findCurrentByProjectId(command.projectId);
		if (currentDocument === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Project does not have an imported API document.',
			);
		}

		if (currentDocument.revision !== command.expectedCurrentRevision) {
			throw new ApplicationError(
				'PRECONDITION_FAILED',
				'Active API document revision does not match If-Match.',
				{
					details: {
						expectedRevision: command.expectedCurrentRevision,
						currentRevision: currentDocument.revision,
					},
				},
			);
		}

		const targetRevision = await this.documents.findRevisionByProjectId(
			command.projectId,
			command.targetRevision,
		);
		if (targetRevision === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'API document revision was not found.',
				{
					details: { revision: command.targetRevision },
				},
			);
		}

		const restoredDocument = {
			projectId: command.projectId,
			sourceImportJobId: currentDocument.sourceImportJobId,
			document: targetRevision.document,
			revision: currentDocument.revision + 1,
			importedAt: currentDocument.importedAt,
			updatedAt: this.clock.now(),
		};

		await this.transactions.withTransaction(
			async () => {
				await assertCurrentRevision(
					this.documents,
					command.projectId,
					command.expectedCurrentRevision,
				);
				await this.documents.saveCurrentDocument(restoredDocument);
				await this.recordAuditEvent.execute({
					projectId: command.projectId,
					action: 'api_document.revision_restored',
					actor: toAuditActor(command.actor),
					subject: { type: 'api_document' },
					summary: `Restored API document revision ${command.targetRevision}.`,
					metadata: {
						restoredFromRevision: command.targetRevision,
						previousRevision: currentDocument.revision,
						revision: restoredDocument.revision,
					},
				});
			},
			{ label: 'api_document.restore_revision' },
		);

		return restoredDocument;
	}
}
