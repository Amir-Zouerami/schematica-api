import { Inject, Injectable } from '@nestjs/common';

import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { OpenApiWebhookEditor } from '@/modules/api-webhooks/domain/openapi-webhook-editor.service';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type { ApiWebhookListResult } from '../types/api-webhook-list.result';
import type { ListApiWebhooksQuery } from '../types/list-api-webhooks.query';

/** Lists webhooks for the editor webhook tree after project read authorization. */
@Injectable()
export class ListApiWebhooksUseCase implements UseCase<ListApiWebhooksQuery, ApiWebhookListResult> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		private readonly authorizeProjectAction: AuthorizeProjectActionUseCase,
		private readonly webhookEditor: OpenApiWebhookEditor,
	) {}

	async execute(query: ListApiWebhooksQuery): Promise<ApiWebhookListResult> {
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
				'Project does not have an imported API document.',
			);
		}

		return {
			webhooks: this.webhookEditor.list(currentDocument.document.document),
			revision: currentDocument.revision,
		};
	}
}
