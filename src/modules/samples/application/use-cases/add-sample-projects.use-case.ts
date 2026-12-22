import { Inject, Injectable } from '@nestjs/common';

import type { ImportApplier } from '@/modules/imports/application/types/import-applier.interface';
import type { ImportPreviewer } from '@/modules/imports/application/types/import-previewer.interface';
import type { NamespaceAccess } from '@/modules/namespaces/application/types/namespace-access.interface';
import type { ProjectCreator } from '@/modules/projects/application/types/project-creator.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { IMPORT_PREVIEWER } from '@/modules/imports/application/tokens/imports.tokens';
import { IMPORT_APPLIER } from '@/modules/imports/application/tokens/imports.tokens';
import { NAMESPACE_ACCESS } from '@/modules/namespaces/application/tokens/namespaces.tokens';
import { PROJECT_CREATOR } from '@/modules/projects/application/tokens/projects.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';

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
		@Inject(PROJECT_CREATOR)
		private readonly createProject: ProjectCreator,
		@Inject(NAMESPACE_ACCESS)
		private readonly namespaceAccess: NamespaceAccess,
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(IMPORT_PREVIEWER)
		private readonly previewImport: ImportPreviewer,
		@Inject(IMPORT_APPLIER)
		private readonly applyImport: ImportApplier,
	) {}

	async execute(actor: AuthenticatedActor): Promise<void> {
		// Samples are projects in the default namespace; where the person may not create one, they get none.
		if (!(await this.namespaceAccess.canCreateProjects(defaultNamespaceId, actor.userId)))
			return;

		for (const sample of this.catalog.list()) {
			const project = await this.createProject.execute({
				actor,
				namespaceId: defaultNamespaceId,
				name: await this.freeName(sample.name),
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

	/** Every account gets its own copy, and a namespace holds one project per name. */
	private async freeName(name: string): Promise<string> {
		for (let copy = 1; ; copy += 1) {
			const candidate = copy === 1 ? name : `${name} (${String(copy)})`;
			if ((await this.projects.findByName(defaultNamespaceId, candidate)) === null) {
				return candidate;
			}
		}
	}
}
