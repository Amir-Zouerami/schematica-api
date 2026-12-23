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
	GetApiOperationSecurityRequirementQuery,
	GetApiOperationSecurityRequirementResult,
} from '../types/api-operation-security-requirement-query.types';

/** Reads one operation-level Security Requirement Object by array index. */
@Injectable()
export class GetApiOperationSecurityRequirementUseCase implements UseCase<
	GetApiOperationSecurityRequirementQuery,
	GetApiOperationSecurityRequirementResult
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

	async execute(
		query: GetApiOperationSecurityRequirementQuery,
	): Promise<GetApiOperationSecurityRequirementResult> {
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

		const requirement = this.operationEditor.getSecurityRequirement(
			currentDocument.document.document,
			query.path,
			query.method,
			query.index,
		);
		if (requirement === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Operation security requirement was not found.',
				{ details: { path: query.path, method: query.method, index: query.index } },
			);
		}

		return { requirement, revision: currentDocument.revision };
	}
}
