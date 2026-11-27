import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';

import type { ImporterRegistry } from '../types/importer-registry.interface';
import type { ListImportFormatsQuery } from '../types/list-import-formats.query';
import type { ListImportFormatsResult } from '../types/list-import-formats.result';

import { IMPORTER_REGISTRY } from '../tokens/imports.tokens';

/**
 * Exposes registered import plugins through an authorized use-case so the frontend can render format
 * pickers from backend capability state instead of hard-coded constants.
 */
@Injectable()
export class ListImportFormatsUseCase implements UseCase<
	ListImportFormatsQuery,
	ListImportFormatsResult
> {
	constructor(
		@Inject(IMPORTER_REGISTRY)
		private readonly importerRegistry: ImporterRegistry,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
	) {}

	async execute(query: ListImportFormatsQuery): Promise<ListImportFormatsResult> {
		await this.authorizeProjectAction.execute({
			projectId: query.projectId,
			actorUserId: query.actor.userId,
			permission: 'import.preview',
		});

		return { formats: this.importerRegistry.listSourceFormats() };
	}
}
