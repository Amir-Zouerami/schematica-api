import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { OpenApiOperationEditor } from '@/modules/api-operations/domain/openapi-operation-editor.service';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';

import type {
	GetApiOperationCallbackQuery,
	GetApiOperationCallbackResult,
} from '../types/api-operation-callback-query.types';

/** Reads one operation-level Callback Object by its exact OpenAPI callback key. */
@Injectable()
export class GetApiOperationCallbackUseCase implements UseCase<
	GetApiOperationCallbackQuery,
	GetApiOperationCallbackResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		private readonly operationEditor: OpenApiOperationEditor,
	) {}

	async execute(query: GetApiOperationCallbackQuery): Promise<GetApiOperationCallbackResult> {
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

		const callback = this.operationEditor.getCallback(
			currentDocument.document.document,
			query.path,
			query.method,
			query.name,
		);
		if (callback === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Operation callback was not found.', {
				details: { path: query.path, method: query.method, name: query.name },
			});
		}

		return { callback, revision: currentDocument.revision };
	}
}
