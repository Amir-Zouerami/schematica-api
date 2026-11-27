import { Inject, Injectable } from '@nestjs/common';

import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type { ApiDocumentRepository } from '../types/api-document-repository.interface';
import type { GetCurrentApiDocumentQuery } from '../types/get-current-api-document.query';
import type { GetCurrentApiDocumentResult } from '../types/get-current-api-document.result';

import { API_DOCUMENT_REPOSITORY } from '../tokens/api-documents.tokens';

/**
 * Reads the active OpenAPI document for a project. Read authorization lives in the use-case so future
 * transports cannot bypass it by reusing the repository directly.
 */
@Injectable()
export class GetCurrentApiDocumentUseCase implements UseCase<
	GetCurrentApiDocumentQuery,
	GetCurrentApiDocumentResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		private readonly authorizeProjectAction: AuthorizeProjectActionUseCase,
	) {}

	async execute(query: GetCurrentApiDocumentQuery): Promise<GetCurrentApiDocumentResult> {
		const project = await this.projects.findById(query.projectId);
		if (project === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');
		}

		await this.authorizeProjectAction.execute({
			projectId: query.projectId,
			actorUserId: query.actor.userId,
			permission: 'api_document.read',
		});

		const document = await this.documents.findCurrentByProjectId(query.projectId);
		if (document === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Project does not have an imported API document.',
			);
		}

		return document;
	}
}
