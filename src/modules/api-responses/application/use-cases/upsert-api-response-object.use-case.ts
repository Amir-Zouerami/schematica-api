import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ApiResponseObjectKind } from '@/modules/api-responses/domain/types/api-response-object-kind.type';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { AuditAction } from '@/modules/audit-log/domain/types/audit-action.type';
import type { OpenApiDocumentParser } from '@/modules/openapi-core/application/types/openapi-document-parser.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { OpenApiResponseEditor } from '@/modules/api-responses/domain/openapi-response-editor.service';
import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { OPENAPI_DOCUMENT_PARSER } from '@/modules/openapi-core/application/tokens/openapi-core.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type {
	UpsertApiResponseObjectCommand,
	UpsertApiResponseObjectResult,
} from '../types/api-response-object-command.types';

/** Creates or replaces one response header or link object without touching sibling objects. */
@Injectable()
export class UpsertApiResponseObjectUseCase implements UseCase<
	UpsertApiResponseObjectCommand,
	UpsertApiResponseObjectResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		private readonly responseEditor: OpenApiResponseEditor,
		@Inject(OPENAPI_DOCUMENT_PARSER)
		private readonly parseOpenApiDocument: OpenApiDocumentParser,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		@Inject(AUDIT_RECORDER)
		private readonly recordAuditEvent: AuditRecorder,
	) {}

	async execute(command: UpsertApiResponseObjectCommand): Promise<UpsertApiResponseObjectResult> {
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

			const nextDocumentJson = this.responseEditor.upsertResponseObject(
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
				action: toUpsertAuditAction(command.kind),
				actor: toAuditActor(command.actor),
				subject: { type: 'api_response' },
				summary: `Saved response ${singularKindLabel(command.kind)} ${command.name} for ${command.statusCode} ${command.method.toUpperCase()} ${command.path}.`,
				metadata: {
					path: command.path,
					method: command.method,
					statusCode: command.statusCode,
					kind: command.kind,
					name: command.name,
					revision: nextRevision,
				},
			});

			const object = this.responseEditor.getResponseObject(
				parsed.document.document,
				command.path,
				command.method,
				command.statusCode,
				command.kind,
				command.name,
			);
			if (object === null) {
				throw new ApplicationError(
					'UNPROCESSABLE_OPERATION',
					'Saved response header or link object could not be read back.',
				);
			}
			return { object, revision: nextRevision };
		});
	}
}

function toUpsertAuditAction(kind: ApiResponseObjectKind): AuditAction {
	return kind === 'headers' ? 'api_response_header.upserted' : 'api_response_link.upserted';
}

function singularKindLabel(kind: ApiResponseObjectKind): string {
	return kind === 'headers' ? 'header' : 'link';
}
