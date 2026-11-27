import { Inject, Injectable } from '@nestjs/common';

import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { ApplyImportUseCase } from '@/modules/imports/application/use-cases/apply-import.use-case';
import { PreviewImportUseCase } from '@/modules/imports/application/use-cases/preview-import.use-case';
import { CreateProjectUseCase } from '@/modules/projects/application/use-cases/create-project.use-case';

import type { SampleProjectCatalog } from '../types/sample-project-catalog.interface';

import { SAMPLE_PROJECT_CATALOG } from '../tokens/samples.tokens';

/**
 * Creates the account's own copy of every sample. It goes through the same import pipeline as a user,
 * so a sample has history and behaves like any other project, and can be edited or deleted freely.
 */
@Injectable()
export class AddSampleProjectsUseCase implements UseCase<AuthenticatedActor, void> {
	constructor(
		@Inject(SAMPLE_PROJECT_CATALOG)
		private readonly catalog: SampleProjectCatalog,
		private readonly createProject: CreateProjectUseCase,
		private readonly previewImport: PreviewImportUseCase,
		private readonly applyImport: ApplyImportUseCase,
	) {}

	async execute(actor: AuthenticatedActor): Promise<void> {
		for (const sample of this.catalog.list()) {
			const project = await this.createProject.execute({
				actor,
				name: sample.name,
				description: sample.description,
			});
			const preview = await this.previewImport.execute({
				projectId: project.id,
				actor,
				sourceFormat: 'openapi-json',
				content: sample.content,
			});
			await this.applyImport.execute({
				projectId: project.id,
				importJobId: preview.importJobId,
				actor,
				mode: 'replace',
				deleteMissing: false,
				expectedRevision: 0,
			});
		}
	}
}
