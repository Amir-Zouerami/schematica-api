import { describe, expect, it } from 'vitest';

import type { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import type { ExporterRegistry } from '@/modules/exports/application/types/exporter-registry.interface';

import { ListExportFormatsUseCase } from '@/modules/exports/application/use-cases/list-export-formats.use-case';
import { createEntityId } from '@/shared/domain/entity-id';

/** Export format listing keeps frontend option dialogs aligned with backend plugin registration. */
describe('ListExportFormatsUseCase', () => {
	it('returns registry formats after project authorization', async () => {
		const projectId = createEntityId();
		const actorUserId = createEntityId();
		const authorizations: string[] = [];
		const registry: ExporterRegistry = {
			getExporter() {
				throw new Error('Exporter lookup is not needed for format listing.');
			},
			listFormats() {
				return ['openapi-json', 'postman-collection'];
			},
		};
		const authorize = {
			async execute(input: { readonly permission: string }): Promise<void> {
				authorizations.push(input.permission);
			},
		} as unknown as AuthorizeProjectActionUseCase;

		const result = await new ListExportFormatsUseCase(registry, authorize).execute({
			projectId,
			actor: {
				userId: actorUserId,
				displayName: 'Amir',
				email: null,
				systemRole: 'member',
				source: 'development-header',
			},
		});

		expect(result.formats).toEqual(['openapi-json', 'postman-collection']);
		expect(authorizations).toEqual(['export.read']);
	});
});
