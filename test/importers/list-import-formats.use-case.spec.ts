import { describe, expect, it } from 'vitest';

import type { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import type { ImporterRegistry } from '@/modules/imports/application/types/importer-registry.interface';

import { ListImportFormatsUseCase } from '@/modules/imports/application/use-cases/list-import-formats.use-case';
import { createEntityId } from '@/shared/domain/entity-id';

/** Import format listing is part of the backend contract the frontend will consume during rewrite. */
describe('ListImportFormatsUseCase', () => {
	it('returns registry formats after project authorization', async () => {
		const projectId = createEntityId();
		const actorUserId = createEntityId();
		const authorizations: string[] = [];
		const registry: ImporterRegistry = {
			getImporter() {
				throw new Error('Importer lookup is not needed for format listing.');
			},
			listSourceFormats() {
				return ['openapi-json', 'curl'];
			},
		};
		const authorize = {
			async execute(input: { readonly permission: string }): Promise<void> {
				authorizations.push(input.permission);
			},
		} as unknown as AuthorizeProjectActionUseCase;

		const result = await new ListImportFormatsUseCase(registry, authorize).execute({
			projectId,
			actor: {
				userId: actorUserId,
				displayName: 'Amir',
				email: null,
				systemRole: 'member',
				source: 'development-header',
			},
		});

		expect(result.formats).toEqual(['openapi-json', 'curl']);
		expect(authorizations).toEqual(['import.preview']);
	});
});
