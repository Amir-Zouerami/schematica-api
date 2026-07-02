import { describe, expect, it } from 'vitest';

import { ApiEnvironment } from '@/modules/api-environments/domain/api-environment.entity';
import { toApiEnvironmentResponseDto } from '@/modules/api-environments/presentation/mappers/api-environment-response.mapper';
import { createEntityId } from '@/shared/domain/entity-id';

/** Environment reads must not leak secret values that collection exports can otherwise consume. */
describe('toApiEnvironmentResponseDto', () => {
	it('redacts secret variable values while preserving Persian descriptions', () => {
		const environment = ApiEnvironment.create(
			createEntityId(),
			{
				name: 'Production',
				description: 'محیط اصلی',
				variables: [
					{
						key: 'API_TOKEN',
						value: 'secret-token',
						enabled: true,
						secret: true,
						description: 'توکن خصوصی',
					},
					{
						key: 'baseUrl',
						value: 'https://api.example.com',
						enabled: true,
						secret: false,
						description: null,
					},
				],
			},
			new Date('2026-06-26T00:00:00.000Z'),
		);

		const response = toApiEnvironmentResponseDto({ environment: environment.toState() });

		expect(response.variables).toContainEqual({
			key: 'API_TOKEN',
			value: null,
			enabled: true,
			secret: true,
			secretValueSet: true,
			description: 'توکن خصوصی',
		});
		expect(response.variables).toContainEqual({
			key: 'baseUrl',
			value: 'https://api.example.com',
			enabled: true,
			secret: false,
			secretValueSet: false,
			description: null,
		});
	});
});
