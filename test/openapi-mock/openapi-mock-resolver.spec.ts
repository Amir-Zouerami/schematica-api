import { describe, expect, it } from 'vitest';

import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { OpenApiMockResolver } from '@/modules/api-mock/domain/openapi-mock-resolver.service';

function createPersianMockFixture(): OpenApiDocumentState {
	const document: OpenApiJsonObject = {
		openapi: '3.1.0',
		info: { title: 'API فارسی', version: '1.0.0' },
		paths: {
			'/جستجو/{شناسه}': {
				get: {
					operationId: 'searchPersianUsers',
					summary: 'جستجوی کاربران',
					parameters: [
						{ name: 'شناسه', in: 'path', required: true, schema: { type: 'string' } },
						{ name: 'نام', in: 'query', schema: { type: 'string' } },
					],
					responses: {
						'200': {
							description: 'پاسخ موفق',
							content: {
								'application/json': {
									examples: {
										موفق: { value: { نام: 'امیر', شناسه: '۱۲۳' } },
									},
								},
							},
						},
					},
				},
			},
		},
	};

	return {
		title: 'API فارسی',
		version: '1.0.0',
		openapiVersion: '3.1.0',
		pathCount: 1,
		operationCount: 1,
		schemaCount: 0,
		document,
	};
}

describe('OpenApiMockResolver', () => {
	it('matches Persian paths and returns named Persian examples while preserving query params', () => {
		const resolver = new OpenApiMockResolver();
		const fixture = createPersianMockFixture();

		const routes = resolver.listRoutes(fixture);
		const response = resolver.resolve(fixture, 'GET', '/جستجو/۱۲۳', {
			نام: 'امیر',
			tag: ['الف', 'ب'],
			__schematicaExample: 'موفق',
		});

		expect(routes[0]?.pathTemplate).toBe('/جستجو/{شناسه}');
		expect(routes[0]?.availableExamples[0]?.name).toBe('موفق');
		expect(response.matched).toBe(true);
		expect(response.statusCode).toBe(200);
		expect(response.body).toEqual({ نام: 'امیر', شناسه: '۱۲۳' });
	});
});
