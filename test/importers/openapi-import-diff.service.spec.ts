import { describe, expect, it } from 'vitest';

import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { OpenApiImportDiffService } from '@/modules/imports/domain/services/openapi-import-diff.service';

/** Import diff tests protect the preview contract from hiding non-schema OpenAPI changes. */
describe('OpenApiImportDiffService', () => {
	it('reports reusable component and webhook changes, not only paths and schemas', () => {
		const service = new OpenApiImportDiffService();
		const current = documentState({
			openapi: '3.1.0',
			info: { title: 'Fixture API', version: '1.0.0' },
			paths: {},
			components: {
				securitySchemes: {
					BearerAuth: { type: 'http', scheme: 'bearer' },
					LegacyKey: { type: 'apiKey', in: 'header', name: 'X-Legacy' },
				},
				responses: {
					Error: { description: 'خطای قدیمی' },
				},
			},
			webhooks: {
				legacyWebhook: { post: { responses: { '200': { description: 'ok' } } } },
			},
		});
		const incoming = documentState({
			openapi: '3.1.0',
			info: { title: 'Fixture API', version: '1.0.0' },
			paths: {},
			components: {
				securitySchemes: {
					BearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
				},
				responses: {
					Error: { description: 'خطای جدید' },
				},
			},
			webhooks: {
				orderCreated: { post: { responses: { '200': { description: 'ok' } } } },
			},
		});

		const diff = service.diff(current, incoming, 7);

		expect(diff.components).toContainEqual({
			kind: 'securitySchemes',
			name: 'BearerAuth',
			changeType: 'changed',
		});
		expect(diff.components).toContainEqual({
			kind: 'securitySchemes',
			name: 'LegacyKey',
			changeType: 'removed',
		});
		expect(diff.components).toContainEqual({
			kind: 'responses',
			name: 'Error',
			changeType: 'changed',
		});
		expect(diff.webhooks).toContainEqual({ name: 'legacyWebhook', changeType: 'removed' });
		expect(diff.webhooks).toContainEqual({ name: 'orderCreated', changeType: 'added' });
		expect(diff.summary.componentChanges.changed).toBe(2);
		expect(diff.summary.componentChanges.removed).toBe(1);
		expect(diff.summary.webhookChanges.added).toBe(1);
		expect(diff.summary.webhookChanges.removed).toBe(1);
	});
});

function documentState(document: OpenApiJsonObject): OpenApiDocumentState {
	return {
		title: 'Fixture API',
		version: '1.0.0',
		openapiVersion: '3.1',
		pathCount: 0,
		operationCount: 0,
		schemaCount: 0,
		document,
	};
}
