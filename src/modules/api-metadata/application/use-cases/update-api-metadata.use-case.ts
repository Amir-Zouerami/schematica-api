import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { AuditAction } from '@/modules/audit-log/domain/types/audit-action.type';
import type { OpenApiDocumentParser } from '@/modules/openapi-core/application/types/openapi-document-parser.interface';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { OpenApiMetadataEditor } from '@/modules/api-metadata/domain/openapi-metadata-editor.service';
import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { OPENAPI_DOCUMENT_PARSER } from '@/modules/openapi-core/application/tokens/openapi-core.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type {
	ApiMetadataMutation,
	UpdateApiMetadataCommand,
} from '../types/update-api-metadata.command';
import type { UpdateApiMetadataResult } from '../types/update-api-metadata.result';

const mutationSummaries: Record<ApiMetadataMutation['kind'], string> = {
	update_info: 'Updated the API information.',
	replace_servers: 'Updated the servers.',
	upsert_server: 'Saved a server.',
	delete_server: 'Removed a server.',
	replace_tags: 'Updated the tags.',
	upsert_tag: 'Saved a tag.',
	delete_tag: 'Removed a tag.',
	upsert_security_scheme: 'Saved a security scheme.',
	delete_security_scheme: 'Removed a security scheme.',
	replace_global_security: 'Updated the global security requirements.',
	upsert_global_security_requirement: 'Saved a global security requirement.',
	delete_global_security_requirement: 'Removed a global security requirement.',
};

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
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		private readonly metadataEditor: OpenApiMetadataEditor,
		@Inject(OPENAPI_DOCUMENT_PARSER)
		private readonly parseOpenApiDocument: OpenApiDocumentParser,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		@Inject(AUDIT_RECORDER)
		private readonly recordAuditEvent: AuditRecorder,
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
					summary: mutationSummaries[command.mutation.kind],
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
