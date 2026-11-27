import { Inject, Injectable } from '@nestjs/common';

import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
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

import type { ApiResponseExampleWriteResult } from '../types/api-response-example-write.result';
import type { UpsertApiResponseExampleCommand } from '../types/upsert-api-response-example.command';

import { toAuditActor } from '../support/audit-actor.mapper';

/** Creates or replaces one named response example without collapsing sibling examples. */
@Injectable()
export class UpsertApiResponseExampleUseCase implements UseCase<
	UpsertApiResponseExampleCommand,
	ApiResponseExampleWriteResult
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

	async execute(
		command: UpsertApiResponseExampleCommand,
	): Promise<ApiResponseExampleWriteResult> {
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
			if (currentDocument === null)
				throw new ApplicationError(
					'RESOURCE_NOT_FOUND',
					'Project does not have an imported API document.',
				);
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

			const nextDocumentJson = this.responseEditor.upsertExample(
				currentDocument.document.document,
				command.path,
				command.method,
				command.statusCode,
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
				action: 'api_response_example.upserted',
				actor: toAuditActor(command.actor),
				subject: { type: 'api_response' },
				summary: `Saved ${command.name} example for ${command.statusCode} ${command.method.toUpperCase()} ${command.path}.`,
				metadata: {
					path: command.path,
					method: command.method,
					statusCode: command.statusCode,
					mediaType: command.mediaType,
					exampleName: command.name,
					revision: nextRevision,
				},
			});

			const example = this.responseEditor.getExample(
				parsed.document.document,
				command.path,
				command.method,
				command.statusCode,
				command.mediaType,
				command.name,
			);
			if (example === null)
				throw new ApplicationError(
					'UNPROCESSABLE_OPERATION',
					'Saved response example could not be read back.',
				);
			return { example, revision: nextRevision };
		});
	}
}
