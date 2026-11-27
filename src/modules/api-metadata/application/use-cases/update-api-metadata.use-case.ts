import { Inject, Injectable } from '@nestjs/common';

import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { AuditAction } from '@/modules/audit-log/domain/types/audit-action.type';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { OpenApiMetadataEditor } from '@/modules/api-metadata/domain/openapi-metadata-editor.service';
import { RecordAuditEventUseCase } from '@/modules/audit-log/application/use-cases/record-audit-event.use-case';
import { ParseOpenApiDocumentUseCase } from '@/modules/openapi-core/application/use-cases/parse-openapi-document.use-case';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type {
	ApiMetadataMutation,
	UpdateApiMetadataCommand,
} from '../types/update-api-metadata.command';
import type { UpdateApiMetadataResult } from '../types/update-api-metadata.result';

import { toAuditActor } from '../support/audit-actor.mapper';

/** Applies document metadata mutations with authorization, ETag concurrency, validation, and audit. */
@Injectable()
export class UpdateApiMetadataUseCase implements UseCase<
	UpdateApiMetadataCommand,
	UpdateApiMetadataResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		private readonly authorizeProjectAction: AuthorizeProjectActionUseCase,
		private readonly metadataEditor: OpenApiMetadataEditor,
		private readonly parseOpenApiDocument: ParseOpenApiDocumentUseCase,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		private readonly recordAuditEvent: RecordAuditEventUseCase,
	) {}

	async execute(command: UpdateApiMetadataCommand): Promise<UpdateApiMetadataResult> {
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

				const nextDocumentJson = this.applyMutation(
					currentDocument.document.document,
					command.mutation,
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
					action: this.auditActionFor(command.mutation),
					actor: toAuditActor(command.actor),
					subject: { type: 'api_document' },
					summary: `Updated OpenAPI metadata: ${command.mutation.kind}.`,
					metadata: { mutationKind: command.mutation.kind, revision: nextRevision },
				});

				return {
					revision: nextRevision,
					metadata: this.metadataEditor.readMetadata(parsed.document.document),
				};
			},
			{ label: 'api_metadata.update' },
		);
	}

	private applyMutation(
		document: OpenApiJsonObject,
		mutation: ApiMetadataMutation,
	): OpenApiJsonObject {
		switch (mutation.kind) {
			case 'update_info':
				return this.metadataEditor.updateInfo(document, mutation.info);
			case 'replace_servers':
				return this.metadataEditor.replaceServers(document, mutation.servers);
			case 'upsert_server':
				return this.metadataEditor.upsertServer(document, mutation.server);
			case 'delete_server':
				return this.metadataEditor.deleteServer(document, mutation.url);
			case 'replace_tags':
				return this.metadataEditor.replaceTags(document, mutation.tags);
			case 'upsert_tag':
				return this.metadataEditor.upsertTag(document, mutation.tag);
			case 'delete_tag':
				return this.metadataEditor.deleteTag(
					document,
					mutation.name,
					mutation.deleteReferences,
				);
			case 'upsert_security_scheme':
				return this.metadataEditor.upsertSecurityScheme(document, mutation.securityScheme);
			case 'delete_security_scheme':
				return this.metadataEditor.deleteSecurityScheme(
					document,
					mutation.name,
					mutation.deleteReferences,
				);
			case 'replace_global_security':
				return this.metadataEditor.replaceGlobalSecurity(document, mutation.requirements);
			case 'upsert_global_security_requirement':
				return this.metadataEditor.upsertGlobalSecurityRequirement(
					document,
					mutation.requirement,
				);
			case 'delete_global_security_requirement':
				return this.metadataEditor.deleteGlobalSecurityRequirement(
					document,
					mutation.index,
				);
		}
	}

	private auditActionFor(mutation: ApiMetadataMutation): AuditAction {
		switch (mutation.kind) {
			case 'upsert_server':
				return 'api_server.upserted';
			case 'delete_server':
				return 'api_server.deleted';
			case 'upsert_tag':
				return 'api_tag.upserted';
			case 'delete_tag':
				return 'api_tag.deleted';
			case 'upsert_security_scheme':
				return 'api_security_scheme.upserted';
			case 'delete_security_scheme':
				return 'api_security_scheme.deleted';
			case 'upsert_global_security_requirement':
				return 'api_security_requirement.upserted';
			case 'delete_global_security_requirement':
				return 'api_security_requirement.deleted';
			default:
				return 'api_metadata.updated';
		}
	}
}
