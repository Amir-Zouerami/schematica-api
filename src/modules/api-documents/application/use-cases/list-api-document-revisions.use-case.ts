import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type { ApiDocumentRepository } from '../types/api-document-repository.interface';
import type { ListApiDocumentRevisionsQuery } from '../types/list-api-document-revisions.query';
import type { ListApiDocumentRevisionsResult } from '../types/list-api-document-revisions.result';

import { API_DOCUMENT_REPOSITORY } from '../tokens/api-documents.tokens';

/**
 * Lists immutable document revisions for a project. The timeline is read-only and authorization is
 * checked here so later DB-backed history cannot be exposed through alternate transports.
 */
@Injectable()
export class ListApiDocumentRevisionsUseCase implements UseCase<
	ListApiDocumentRevisionsQuery,
	ListApiDocumentRevisionsResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
	) {}

	async execute(query: ListApiDocumentRevisionsQuery): Promise<ListApiDocumentRevisionsResult> {
		const project = await this.projects.findById(query.projectId);
		if (project === null)
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');

		await this.authorizeProjectAction.execute({
			projectId: query.projectId,
			actorUserId: query.actor.userId,
			permission: 'api_document.read',
		});

		return { revisions: await this.documents.listRevisionsByProjectId(query.projectId) };
	}
}
