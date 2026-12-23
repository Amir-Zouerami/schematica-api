import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { OpenApiComponentSchemaEditor } from '@/modules/api-components/domain/openapi-component-schema-editor.service';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type { GetApiComponentSchemaQuery } from '../types/get-api-component-schema.query';
import type { GetApiComponentSchemaResult } from '../types/get-api-component-schema.result';

/** Reads one reusable component schema with authorization and revision metadata. */
@Injectable()
export class GetApiComponentSchemaUseCase implements UseCase<
	GetApiComponentSchemaQuery,
	GetApiComponentSchemaResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		private readonly schemaEditor: OpenApiComponentSchemaEditor,
	) {}

	async execute(query: GetApiComponentSchemaQuery): Promise<GetApiComponentSchemaResult> {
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

		const schema = this.schemaEditor.getSchema(currentDocument.document.document, query.name);
		if (schema === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Component schema was not found.', {
				details: { name: query.name },
			});
		}

		return { schema, revision: currentDocument.revision };
	}
}
