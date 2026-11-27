import { describe, expect, it } from 'vitest';

import { buildSelectedOperationWarnings } from '@/modules/exports/application/support/export-selected-operation-warnings';

import { createOpenApi31RoundTripFixture } from '../fixtures/openapi-document.fixture';

/** Selected-operation exports must surface stale frontend selections instead of silently dropping them. */
describe('buildSelectedOperationWarnings', () => {
	it('reports selected operations missing from the source OpenAPI document', () => {
		const warnings = buildSelectedOperationWarnings({
			document: createOpenApi31RoundTripFixture(),
			selectedOperations: [
				{ path: '/users/{userId}/profile', method: 'POST' },
				{ path: '/users/{userId}/profile', method: 'delete' },
				{ path: '/missing', method: 'get' },
			],
		});

		expect(warnings).toEqual([
			{
				code: 'EXPORT_SELECTED_OPERATION_NOT_FOUND',
				message:
					'Selected operation DELETE /users/{userId}/profile was not found in the source OpenAPI document.',
				path: 'selectedOperations.delete /users/{userId}/profile',
			},
			{
				code: 'EXPORT_SELECTED_OPERATION_NOT_FOUND',
				message:
					'Selected operation GET /missing was not found in the source OpenAPI document.',
				path: 'selectedOperations.get /missing',
			},
		]);
	});

	it('does not warn when selected operations exist case-insensitively by method', () => {
		const warnings = buildSelectedOperationWarnings({
			document: createOpenApi31RoundTripFixture(),
			selectedOperations: [{ path: '/users/{userId}/profile', method: 'PoSt' }],
		});

		expect(warnings).toEqual([]);
	});
});
