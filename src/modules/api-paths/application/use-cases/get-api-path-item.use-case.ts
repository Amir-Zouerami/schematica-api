import { Inject, Injectable } from '@nestjs/common';

import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { OpenApiPathItemEditor } from '@/modules/api-paths/domain/openapi-path-item-editor.service';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type { ApiPathItemDetailResult } from '../types/api-path-item-detail.result';
import type { GetApiPathItemQuery } from '../types/get-api-path-item.query';

/** Reads one path item with path-level parameters, servers, and operation method summary. */
@Injectable()
export class GetApiPathItemUseCase implements UseCase<
	GetApiPathItemQuery,
	ApiPathItemDetailResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		private readonly authorizeProjectAction: AuthorizeProjectActionUseCase,
		private readonly pathItemEditor: OpenApiPathItemEditor,
	) {}

	async execute(query: GetApiPathItemQuery): Promise<ApiPathItemDetailResult> {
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

		const pathItem = this.pathItemEditor.get(currentDocument.document.document, query.path);
		if (pathItem === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Path item was not found.', {
				details: { path: query.path },
			});
		}

		return { pathItem, revision: currentDocument.revision };
	}
}
