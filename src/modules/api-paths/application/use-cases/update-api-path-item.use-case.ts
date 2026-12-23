import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { OpenApiDocumentParser } from '@/modules/openapi-core/application/types/openapi-document-parser.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { OpenApiPathItemEditor } from '@/modules/api-paths/domain/openapi-path-item-editor.service';
import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { OPENAPI_DOCUMENT_PARSER } from '@/modules/openapi-core/application/tokens/openapi-core.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { ApiPathItemWriteResult } from '../types/api-path-item-write.result';
import type { UpdateApiPathItemCommand } from '../types/update-api-path-item.command';

/** Updates path-level OpenAPI metadata while preserving operations on that path. */
@Injectable()
export class UpdateApiPathItemUseCase implements UseCase<
	UpdateApiPathItemCommand,
	ApiPathItemWriteResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		private readonly pathItemEditor: OpenApiPathItemEditor,
		@Inject(OPENAPI_DOCUMENT_PARSER)
		private readonly parseOpenApiDocument: OpenApiDocumentParser,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		@Inject(AUDIT_RECORDER)
		private readonly recordAuditEvent: AuditRecorder,
	) {}

	async execute(command: UpdateApiPathItemCommand): Promise<ApiPathItemWriteResult> {
		const project = await this.projects.findById(command.projectId);
		if (project === null)
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');

		await this.authorizeProjectAction.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'api_document.update',
		});

		return this.transactions.withTransaction(
			async () => {
				const currentDocument = await this.documents.findCurrentByProjectId(
					command.projectId,
				);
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

				const nextDocumentJson = this.pathItemEditor.update(
					currentDocument.document.document,
					command.path,
					command,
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
					action: 'api_path_item.updated',
					actor: toAuditActor(command.actor),
					subject: { type: 'api_document' },
					summary: `Updated path item ${command.path}.`,
					metadata: { path: command.path, revision: nextRevision },
				});

				const pathItem = this.pathItemEditor.get(parsed.document.document, command.path);
				if (pathItem === null) {
					throw new ApplicationError(
						'UNPROCESSABLE_OPERATION',
						'Updated path item could not be read back.',
					);
				}

				return { pathItem, revision: nextRevision };
			},
			{ label: 'api_path_item.update' },
		);
	}
}
