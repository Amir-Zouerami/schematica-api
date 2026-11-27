import { Inject, Injectable } from '@nestjs/common';

import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';

import type { ExporterRegistry } from '../types/exporter-registry.interface';
import type { ListExportFormatsQuery } from '../types/list-export-formats.query';
import type { ListExportFormatsResult } from '../types/list-export-formats.result';

import { EXPORTER_REGISTRY } from '../tokens/exports.tokens';

/**
 * Exposes registered export plugins through an authorized use-case so frontend dialogs follow backend
 * capability state and cannot drift from the real exporter registry.
 */
@Injectable()
export class ListExportFormatsUseCase implements UseCase<
	ListExportFormatsQuery,
	ListExportFormatsResult
> {
	constructor(
		@Inject(EXPORTER_REGISTRY)
		private readonly exporterRegistry: ExporterRegistry,
		private readonly authorizeProjectAction: AuthorizeProjectActionUseCase,
	) {}

	async execute(query: ListExportFormatsQuery): Promise<ListExportFormatsResult> {
		await this.authorizeProjectAction.execute({
			projectId: query.projectId,
			actorUserId: query.actor.userId,
			permission: 'export.read',
		});

		return { formats: this.exporterRegistry.listFormats() };
	}
}
