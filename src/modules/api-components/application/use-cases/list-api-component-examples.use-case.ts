import { Inject, Injectable } from '@nestjs/common';

import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { OpenApiComponentExampleEditor } from '@/modules/api-components/domain/openapi-component-example-editor.service';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type { ListApiComponentExamplesQuery } from '../types/list-api-component-examples.query';
import type { ListApiComponentExamplesResult } from '../types/list-api-component-examples.result';

/** Lists reusable component examples after project read authorization. */
@Injectable()
export class ListApiComponentExamplesUseCase implements UseCase<
	ListApiComponentExamplesQuery,
	ListApiComponentExamplesResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		private readonly authorizeProjectAction: AuthorizeProjectActionUseCase,
		private readonly exampleEditor: OpenApiComponentExampleEditor,
	) {}

	async execute(query: ListApiComponentExamplesQuery): Promise<ListApiComponentExamplesResult> {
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
			examples: this.exampleEditor.listExamples(currentDocument.document.document),
			revision: currentDocument.revision,
		};
	}
}
