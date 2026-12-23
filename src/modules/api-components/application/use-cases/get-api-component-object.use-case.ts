import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { OpenApiComponentObjectEditor } from '@/modules/api-components/domain/openapi-component-object-editor.service';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type {
	GetApiComponentObjectQuery,
	GetApiComponentObjectResult,
} from '../types/api-component-object-query.types';

/** Reads one reusable non-schema component object after project read authorization. */
@Injectable()
export class GetApiComponentObjectUseCase implements UseCase<
	GetApiComponentObjectQuery,
	GetApiComponentObjectResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		private readonly componentEditor: OpenApiComponentObjectEditor,
	) {}

	async execute(query: GetApiComponentObjectQuery): Promise<GetApiComponentObjectResult> {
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

		const component = this.componentEditor.getComponentObject(
			currentDocument.document.document,
			query.kind,
			query.name,
		);
		if (component === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Reusable component object was not found.',
				{
					details: { kind: query.kind, name: query.name },
				},
			);
		}

		return { component, revision: currentDocument.revision };
	}
}
