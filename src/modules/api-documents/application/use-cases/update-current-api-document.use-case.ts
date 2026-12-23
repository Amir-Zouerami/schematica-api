import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { OpenApiDocumentParser } from '@/modules/openapi-core/application/types/openapi-document-parser.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { OPENAPI_DOCUMENT_PARSER } from '@/modules/openapi-core/application/tokens/openapi-core.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { ApiDocumentRepository } from '../types/api-document-repository.interface';
import type { UpdateCurrentApiDocumentCommand } from '../types/update-current-api-document.command';
import type { UpdateCurrentApiDocumentResult } from '../types/update-current-api-document.result';

import { assertCurrentRevision } from '../support/assert-current-revision';
import { API_DOCUMENT_REPOSITORY } from '../tokens/api-documents.tokens';

/**
 * Replaces the active OpenAPI document after checking the caller's expected revision. This is the
 * backend half of optimistic concurrency: stale saves cannot overwrite newer imports/manual edits.
 */
@Injectable()
export class UpdateCurrentApiDocumentUseCase implements UseCase<
	UpdateCurrentApiDocumentCommand,
	UpdateCurrentApiDocumentResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		@Inject(OPENAPI_DOCUMENT_PARSER)
		private readonly parseOpenApiDocument: OpenApiDocumentParser,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		@Inject(AUDIT_RECORDER)
		private readonly recordAuditEvent: AuditRecorder,
	) {}

	async execute(
		command: UpdateCurrentApiDocumentCommand,
	): Promise<UpdateCurrentApiDocumentResult> {
		const project = await this.projects.findById(command.projectId);
		if (project === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');
		}

		await this.authorizeProjectAction.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'api_document.update',
		});

		const currentDocument = await this.documents.findCurrentByProjectId(command.projectId);
		if (currentDocument === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'This project has no API document yet. Import one first.',
			);
		}

		if (currentDocument.revision !== command.expectedRevision) {
			throw new ApplicationError(
				'PRECONDITION_FAILED',
				'The API document changed since you loaded it, so this edit was not applied. Reload it and make the change again.',
				{
					details: {
						expectedRevision: command.expectedRevision,
						currentRevision: currentDocument.revision,
					},
				},
			);
		}

		const parsed = await this.parseOpenApiDocument.execute({
			sourceFormat: command.sourceFormat,
			content: command.content,
		});
		const updatedAt = this.clock.now();
		const updatedDocument = {
			projectId: command.projectId,
			sourceImportJobId: currentDocument.sourceImportJobId,
			document: parsed.document,
			revision: currentDocument.revision + 1,
			importedAt: currentDocument.importedAt,
			updatedAt,
		};

		await this.transactions.withTransaction(
			async () => {
				await assertCurrentRevision(
					this.documents,
					command.projectId,
					command.expectedRevision,
				);
				await this.documents.saveCurrentDocument(updatedDocument);
				await this.recordAuditEvent.execute({
					projectId: command.projectId,
					action: 'api_document.replaced',
					actor: toAuditActor(command.actor),
					subject: { type: 'api_document' },
					summary: 'Replaced the active API document.',
					metadata: {
						previousRevision: currentDocument.revision,
						revision: updatedDocument.revision,
						sourceFormat: command.sourceFormat,
					},
				});
			},
			{ label: 'api_document.replace' },
		);

		return updatedDocument;
	}
}
