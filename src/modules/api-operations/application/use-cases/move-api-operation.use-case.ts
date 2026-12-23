import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { OperationCommentRetargeter } from '@/modules/comments/application/types/operation-comment-retargeter.interface';
import type { OpenApiDocumentParser } from '@/modules/openapi-core/application/types/openapi-document-parser.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { OpenApiOperationEditor } from '@/modules/api-operations/domain/openapi-operation-editor.service';
import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { OPERATION_COMMENT_RETARGETER } from '@/modules/comments/application/tokens/comments.tokens';
import { OPENAPI_DOCUMENT_PARSER } from '@/modules/openapi-core/application/tokens/openapi-core.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { ApiOperationWriteResult } from '../types/api-operation-write.result';
import type { MoveApiOperationCommand } from '../types/move-api-operation.command';

/**
 * Moves an operation through the same optimistic concurrency and validation path as other editor
 * saves. The operation JSON is copied as-is so path/method renames do not destroy advanced fields.
 */
@Injectable()
export class MoveApiOperationUseCase implements UseCase<
	MoveApiOperationCommand,
	ApiOperationWriteResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		private readonly operationEditor: OpenApiOperationEditor,
		@Inject(OPENAPI_DOCUMENT_PARSER)
		private readonly parseOpenApiDocument: OpenApiDocumentParser,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		@Inject(AUDIT_RECORDER)
		private readonly recordAuditEvent: AuditRecorder,
		@Inject(OPERATION_COMMENT_RETARGETER)
		private readonly retargetComments: OperationCommentRetargeter,
	) {}

	async execute(command: MoveApiOperationCommand): Promise<ApiOperationWriteResult> {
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

				const nextDocumentJson = this.operationEditor.move(
					currentDocument.document.document,
					command.sourcePath,
					command.sourceMethod,
					command.targetPath,
					command.targetMethod,
				);
				const parsed = await this.parseOpenApiDocument.execute({
					sourceFormat: 'json',
					content: JSON.stringify(nextDocumentJson),
				});
				const updatedAt = this.clock.now();
				const nextRevision = currentDocument.revision + 1;

				await this.documents.saveCurrentDocument({
					projectId: command.projectId,
					sourceImportJobId: currentDocument.sourceImportJobId,
					document: parsed.document,
					revision: nextRevision,
					importedAt: currentDocument.importedAt,
					updatedAt,
				});

				await this.retargetComments.execute({
					projectId: command.projectId,
					from: { path: command.sourcePath, method: command.sourceMethod },
					to: { path: command.targetPath, method: command.targetMethod },
				});

				await this.recordAuditEvent.execute({
					projectId: command.projectId,
					action: 'api_operation.moved',
					actor: toAuditActor(command.actor),
					subject: { type: 'api_operation' },
					summary: `Moved ${command.sourceMethod.toUpperCase()} ${command.sourcePath} to ${command.targetMethod.toUpperCase()} ${command.targetPath}.`,
					metadata: {
						previousPath: command.sourcePath,
						previousMethod: command.sourceMethod,
						path: command.targetPath,
						method: command.targetMethod,
						revision: nextRevision,
					},
				});

				const operation = this.operationEditor.get(
					parsed.document.document,
					command.targetPath,
					command.targetMethod,
				);
				if (operation === null) {
					throw new ApplicationError(
						'UNPROCESSABLE_OPERATION',
						'Moved operation could not be read back.',
					);
				}

				return { operation, revision: nextRevision };
			},
			{ label: 'api_operation.move' },
		);
	}
}
