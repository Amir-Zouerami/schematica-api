import { describe, expect, it } from 'vitest';

import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { OpenApiDocsViewer } from '@/modules/api-docs/domain/openapi-docs-viewer.service';

function stateOf(document: OpenApiJsonObject): OpenApiDocumentState {
	return {
		title: 'T',
		version: '1',
		openapiVersion: '3.0',
		pathCount: 1,
		operationCount: 1,
		schemaCount: 0,
		document,
	};
}

const pet = { type: 'object', properties: { name: { type: 'string' } } };

/** Real specs keep request bodies, responses and parameters under `components` and point at them. */
describe('OpenApiDocsViewer component references', () => {
	const document: OpenApiJsonObject = {
		openapi: '3.0.3',
		info: { title: 'T', version: '1' },
		paths: {
			'/pet': {
				post: {
					parameters: [{ $ref: '#/components/parameters/Trace' }],
					requestBody: { $ref: '#/components/requestBodies/Pet' },
					responses: {
						'200': { $ref: '#/components/responses/Ok' },
						'400': { description: 'inline' },
					},
				},
			},
		},
		components: {
			schemas: { Pet: pet },
			parameters: { Trace: { name: 'x-trace', in: 'header', description: 'Trace id' } },
			requestBodies: {
				Pet: {
					required: true,
					description: 'A pet',
					content: {
						'application/json': { schema: { $ref: '#/components/schemas/Pet' } },
					},
				},
			},
			responses: {
				Ok: {
					description: 'All good',
					content: {
						'application/xml': { schema: { $ref: '#/components/schemas/Pet' } },
					},
				},
			},
		},
	};
	const operation = new OpenApiDocsViewer().getOperation(stateOf(document), '/pet', 'post');

	it('shows the media types and requirement of a referenced request body', () => {
		expect(operation.requestBody).toMatchObject({
			required: true,
			description: 'A pet',
			mediaTypes: ['application/json'],
		});
	});

	it('shows a referenced response next to inline ones', () => {
		expect(
			operation.responses.map((response) => [response.statusCode, response.description]),
		).toEqual([
			['200', 'All good'],
			['400', 'inline'],
		]);
		expect(operation.responses[0]?.mediaTypes).toEqual(['application/xml']);
	});

	it('shows a referenced parameter by name and location', () => {
		expect(operation.parameters).toMatchObject([
			{ name: 'x-trace', location: 'header', description: 'Trace id' },
		]);
	});

	it('keeps the original reference in the raw operation so editors still see what was written', () => {
		expect(operation.rawOperation.requestBody).toEqual({
			$ref: '#/components/requestBodies/Pet',
		});
	});

	it('survives a reference that points at itself or at nothing', () => {
		const broken: OpenApiJsonObject = {
			openapi: '3.0.3',
			info: { title: 'T', version: '1' },
			paths: {
				'/x': {
					get: {
						requestBody: { $ref: '#/components/requestBodies/Loop' },
						responses: { '200': { $ref: '#/components/responses/Missing' } },
					},
				},
			},
			components: { requestBodies: { Loop: { $ref: '#/components/requestBodies/Loop' } } },
		};

		const result = new OpenApiDocsViewer().getOperation(stateOf(broken), '/x', 'get');

		expect(result.requestBody?.mediaTypes).toEqual([]);
		expect(result.responses[0]?.statusCode).toBe('200');
	});
});
