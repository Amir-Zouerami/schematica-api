import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { OpenApiComponentExampleEditor } from '@/modules/api-components/domain/openapi-component-example-editor.service';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type { GetApiComponentExampleQuery } from '../types/get-api-component-example.query';
import type { GetApiComponentExampleResult } from '../types/get-api-component-example.result';

/** Reads one reusable component example after project read authorization. */
@Injectable()
export class GetApiComponentExampleUseCase implements UseCase<
	GetApiComponentExampleQuery,
	GetApiComponentExampleResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		private readonly exampleEditor: OpenApiComponentExampleEditor,
	) {}

	async execute(query: GetApiComponentExampleQuery): Promise<GetApiComponentExampleResult> {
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
		const example = this.exampleEditor.getExample(
			currentDocument.document.document,
			query.name,
		);
		if (example === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Component example was not found.', {
				details: { name: query.name },
			});
		}

		return { example, revision: currentDocument.revision };
	}
}
