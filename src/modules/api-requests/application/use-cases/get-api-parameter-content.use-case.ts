import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { OpenApiRequestEditor } from '@/modules/api-requests/domain/openapi-request-editor.service';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type {
	GetApiParameterContentQuery,
	GetApiParameterContentResult,
} from '../types/api-parameter-content-query.types';

/** Reads one content media type under an operation parameter after project authorization. */
@Injectable()
export class GetApiParameterContentUseCase implements UseCase<
	GetApiParameterContentQuery,
	GetApiParameterContentResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		private readonly requestEditor: OpenApiRequestEditor,
	) {}

	async execute(query: GetApiParameterContentQuery): Promise<GetApiParameterContentResult> {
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

		const content = this.requestEditor.getParameterContent(
			currentDocument.document.document,
			query.path,
			query.method,
			query.parameterName,
			query.location,
			query.mediaType,
		);
		if (content === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Operation parameter content media type was not found.',
				{
					details: {
						path: query.path,
						method: query.method,
						parameterName: query.parameterName,
						location: query.location,
						mediaType: query.mediaType,
					},
				},
			);
		}

		return { content, revision: currentDocument.revision };
	}
}
