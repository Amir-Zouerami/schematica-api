import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { OpenApiWebhookEditor } from '@/modules/api-webhooks/domain/openapi-webhook-editor.service';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type { ApiWebhookDetailResult } from '../types/api-webhook-detail.result';
import type { GetApiWebhookQuery } from '../types/get-api-webhook.query';

/** Reads one webhook with webhook-level parameters, servers, and operation method summary. */
@Injectable()
export class GetApiWebhookUseCase implements UseCase<GetApiWebhookQuery, ApiWebhookDetailResult> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		private readonly webhookEditor: OpenApiWebhookEditor,
	) {}

	async execute(query: GetApiWebhookQuery): Promise<ApiWebhookDetailResult> {
		const project = await this.projects.findById(query.projectId);
		if (project === null)
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');

		await this.authorizeProjectAction.execute({
			projectId: query.projectId,
			actorUserId: query.actor.userId,
			permission: 'api_document.read',
		});

		const currentDocument = await this.documents.findCurrentByProjectId(query.projectId);
		if (currentDocument === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'This project has no API document yet. Import one first.',
			);
		}

		const webhook = this.webhookEditor.get(currentDocument.document.document, query.name);
		if (webhook === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Webhook was not found.', {
				details: { name: query.name },
			});
		}

		return { webhook, revision: currentDocument.revision };
	}
}
