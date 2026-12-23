import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { OpenApiDocumentValidator } from '@/modules/openapi-core/application/types/openapi-document-validator.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { OPENAPI_DOCUMENT_VALIDATOR } from '@/modules/openapi-core/application/tokens/openapi-core.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';

import type { ApiDocumentRepository } from '../types/api-document-repository.interface';
import type { GetApiDocumentValidationQuery } from '../types/get-api-document-validation.query';
import type { GetApiDocumentValidationResult } from '../types/get-api-document-validation.result';

import { API_DOCUMENT_REPOSITORY } from '../tokens/api-documents.tokens';

/**
 * Revalidates the saved current document with the project's lint policy. This endpoint powers the
 * editor validation panel and deliberately reports policy-blocking lint findings instead of throwing,
 * because the user needs to see what must change before strict saves/imports can succeed.
 */
@Injectable()
export class GetApiDocumentValidationUseCase implements UseCase<
	GetApiDocumentValidationQuery,
	GetApiDocumentValidationResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		@Inject(OPENAPI_DOCUMENT_VALIDATOR)
		private readonly validateOpenApiDocument: OpenApiDocumentValidator,
		@Inject(CLOCK)
		private readonly clock: Clock,
	) {}

	async execute(query: GetApiDocumentValidationQuery): Promise<GetApiDocumentValidationResult> {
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
				'This project has no API document yet. Import one first.',
			);
		}

		const report = await this.validateOpenApiDocument.execute({
			document: document.document.document,
			lintPolicy: project.validation.lintPolicy,
		});

		return {
			projectId: query.projectId,
			revision: document.revision,
			title: document.document.title,
			validatedAt: this.clock.now().toISOString(),
			report,
		};
	}
}
