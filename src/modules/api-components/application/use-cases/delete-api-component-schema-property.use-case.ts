import { Inject, Injectable } from '@nestjs/common';

import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { OpenApiComponentSchemaEditor } from '@/modules/api-components/domain/openapi-component-schema-editor.service';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { RecordAuditEventUseCase } from '@/modules/audit-log/application/use-cases/record-audit-event.use-case';
import { ParseOpenApiDocumentUseCase } from '@/modules/openapi-core/application/use-cases/parse-openapi-document.use-case';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { ApiComponentSchemaPropertyWriteResult } from '../types/api-component-schema-property-write.result';
import type { DeleteApiComponentSchemaPropertyCommand } from '../types/delete-api-component-schema-property.command';

import { toAuditActor } from '../support/audit-actor.mapper';

/** Removes one property from a reusable component schema and its `required` array entry. */
@Injectable()
export class DeleteApiComponentSchemaPropertyUseCase implements UseCase<
	DeleteApiComponentSchemaPropertyCommand,
	ApiComponentSchemaPropertyWriteResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		private readonly authorizeProjectAction: AuthorizeProjectActionUseCase,
		private readonly schemaEditor: OpenApiComponentSchemaEditor,
		private readonly parseOpenApiDocument: ParseOpenApiDocumentUseCase,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		private readonly recordAuditEvent: RecordAuditEventUseCase,
	) {}

	async execute(
		command: DeleteApiComponentSchemaPropertyCommand,
	): Promise<ApiComponentSchemaPropertyWriteResult> {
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

				const nextDocumentJson = this.schemaEditor.deleteProperty(
					currentDocument.document.document,
					command.schemaName,
					command.propertyName,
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
					action: 'api_component_schema_property.deleted',
					actor: toAuditActor(command.actor),
					subject: { type: 'api_component_schema' },
					summary: `Deleted property ${command.propertyName} from component schema ${command.schemaName}.`,
					metadata: {
						schemaName: command.schemaName,
						propertyName: command.propertyName,
						revision: nextRevision,
					},
				});

				const schema = this.schemaEditor.getSchema(
					parsed.document.document,
					command.schemaName,
				);
				if (schema === null) {
					throw new ApplicationError(
						'UNPROCESSABLE_OPERATION',
						'Saved component schema could not be read back.',
					);
				}

				return { schema, revision: nextRevision };
			},
			{ label: 'api_component_schema_property.delete' },
		);
	}
}
