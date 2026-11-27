import { Inject, Injectable } from '@nestjs/common';

import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type { ApiDocumentRepository } from '../types/api-document-repository.interface';
import type { GetApiDocumentRevisionQuery } from '../types/get-api-document-revision.query';
import type { GetApiDocumentRevisionResult } from '../types/get-api-document-revision.result';

import { API_DOCUMENT_REPOSITORY } from '../tokens/api-documents.tokens';

/** Reads one immutable document revision, including the normalized OpenAPI JSON snapshot. */
@Injectable()
export class GetApiDocumentRevisionUseCase implements UseCase<
	GetApiDocumentRevisionQuery,
	GetApiDocumentRevisionResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		private readonly authorizeProjectAction: AuthorizeProjectActionUseCase,
	) {}

	async execute(query: GetApiDocumentRevisionQuery): Promise<GetApiDocumentRevisionResult> {
		const project = await this.projects.findById(query.projectId);
		if (project === null)
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');

		await this.authorizeProjectAction.execute({
			projectId: query.projectId,
			actorUserId: query.actor.userId,
			permission: 'api_document.read',
		});

		const revision = await this.documents.findRevisionByProjectId(
			query.projectId,
			query.revision,
		);
		if (revision === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'API document revision was not found.',
				{
					details: { revision: query.revision },
				},
			);
		}

		return revision;
	}
}
