import { Inject, Injectable } from '@nestjs/common';

import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ApiResponseObjectKind } from '@/modules/api-responses/domain/types/api-response-object-kind.type';
import type { AuditAction } from '@/modules/audit-log/domain/types/audit-action.type';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { OpenApiResponseEditor } from '@/modules/api-responses/domain/openapi-response-editor.service';
import { RecordAuditEventUseCase } from '@/modules/audit-log/application/use-cases/record-audit-event.use-case';
import { ParseOpenApiDocumentUseCase } from '@/modules/openapi-core/application/use-cases/parse-openapi-document.use-case';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type {
	DeleteApiResponseObjectCommand,
	DeleteApiResponseObjectResult,
} from '../types/api-response-object-command.types';

import { toAuditActor } from '../support/audit-actor.mapper';

/** Deletes one response header or link object while keeping sibling response data intact. */
@Injectable()
export class DeleteApiResponseObjectUseCase implements UseCase<
	DeleteApiResponseObjectCommand,
	DeleteApiResponseObjectResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		private readonly authorizeProjectAction: AuthorizeProjectActionUseCase,
		private readonly responseEditor: OpenApiResponseEditor,
		private readonly parseOpenApiDocument: ParseOpenApiDocumentUseCase,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		private readonly recordAuditEvent: RecordAuditEventUseCase,
	) {}

	async execute(command: DeleteApiResponseObjectCommand): Promise<DeleteApiResponseObjectResult> {
		const project = await this.projects.findById(command.projectId);
		if (project === null)
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');

		await this.authorizeProjectAction.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'api_document.update',
		});

		return this.transactions.withTransaction(async () => {
			const currentDocument = await this.documents.findCurrentByProjectId(command.projectId);
			if (currentDocument === null) {
				throw new ApplicationError(
					'RESOURCE_NOT_FOUND',
					'Project does not have an imported API document.',
				);
			}
			if (currentDocument.revision !== command.expectedRevision) {
				throw new ApplicationError(
					'PRECONDITION_FAILED',
					'Active API document revision does not match If-Match.',
					{
						details: {
							expectedRevision: command.expectedRevision,
							currentRevision: currentDocument.revision,
						},
					},
				);
			}

			const nextDocumentJson = this.responseEditor.deleteResponseObject(
				currentDocument.document.document,
				command.path,
				command.method,
				command.statusCode,
				command.kind,
				command.name,
			);
			const parsed = await this.parseOpenApiDocument.execute({
				sourceFormat: 'json',
				content: JSON.stringify(nextDocumentJson),
			});
			const nextRevision = currentDocument.revision + 1;
			await this.documents.saveCurrentDocument({
				projectId: command.projectId,
				sourceImportJobId: currentDocument.sourceImportJobId,
				document: parsed.document,
				revision: nextRevision,
				importedAt: currentDocument.importedAt,
				updatedAt: this.clock.now(),
			});
			await this.recordAuditEvent.execute({
				projectId: command.projectId,
				action: toDeleteAuditAction(command.kind),
				actor: toAuditActor(command.actor),
				subject: { type: 'api_response' },
				summary: `Deleted response ${singularKindLabel(command.kind)} ${command.name} from ${command.statusCode} ${command.method.toUpperCase()} ${command.path}.`,
				metadata: {
					path: command.path,
					method: command.method,
					statusCode: command.statusCode,
					kind: command.kind,
					name: command.name,
					revision: nextRevision,
				},
			});

			return { deleted: true, revision: nextRevision };
		});
	}
}

function toDeleteAuditAction(kind: ApiResponseObjectKind): AuditAction {
	return kind === 'headers' ? 'api_response_header.deleted' : 'api_response_link.deleted';
}

function singularKindLabel(kind: ApiResponseObjectKind): string {
	return kind === 'headers' ? 'header' : 'link';
}
