import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { OpenApiResponseEditor } from '@/modules/api-responses/domain/openapi-response-editor.service';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type { ListApiResponsesQuery } from '../types/list-api-responses.query';
import type { ListApiResponsesResult } from '../types/list-api-responses.result';

/** Lists operation responses through the same authorization boundary as operation reads. */
@Injectable()
export class ListApiResponsesUseCase implements UseCase<
	ListApiResponsesQuery,
	ListApiResponsesResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		private readonly responseEditor: OpenApiResponseEditor,
	) {}

	async execute(query: ListApiResponsesQuery): Promise<ListApiResponsesResult> {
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

		return {
			responses: this.responseEditor.listResponses(
				currentDocument.document.document,
				query.path,
				query.method,
			),
			revision: currentDocument.revision,
		};
	}
}
