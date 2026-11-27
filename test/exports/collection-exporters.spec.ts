import { describe, expect, it } from 'vitest';

import type { ExportOptionsState } from '@/modules/exports/domain/types/export-options-state.interface';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { InsomniaCollectionExporter } from '@/modules/exports/infrastructure/exporters/insomnia-collection.exporter';
import { PostmanCollectionExporter } from '@/modules/exports/infrastructure/exporters/postman-collection.exporter';

import { createCurrentApiDocumentFixture } from '../fixtures/current-api-document.fixture';
import { readFixtureArray, readFixtureObject } from '../fixtures/openapi-document.fixture';

const baseOptions: ExportOptionsState = {
	includeResponseExamples: true,
	includeSchemas: true,
	includeEnvironment: true,
	includeSecretEnvironmentValues: false,
	grouping: 'none',
	baseUrl: 'https://api.example.com',
	environmentName: null,
	environmentVariables: [],
	selectedOperations: [],
};

describe('collection exporters', () => {
	it('exports Postman requests with params, auth, urlencoded body, and examples', () => {
		const artifact = new PostmanCollectionExporter().exportDocument(
			createCurrentApiDocumentFixture({ document: createCollectionExportFixture() }),
			baseOptions,
		);
		const collection = readFixtureObject(JSON.parse(artifact.content));
		const items = readFixtureArray(collection.item);
		const item = readFixtureObject(items[0]);
		const request = readFixtureObject(item.request);
		const url = readFixtureObject(request.url);
		const query = readFixtureArray(url.query);
		const variables = readFixtureArray(url.variable);
		const headers = readFixtureArray(request.header);
		const body = readFixtureObject(request.body);
		const encoded = readFixtureArray(body.urlencoded);
		const auth = readFixtureObject(request.auth);
		const responses = readFixtureArray(item.response);
		const response = readFixtureObject(responses[0]);
		const collectionVariables = readFixtureArray(collection.variable);

		expect(url.raw).toContain('/users/:id');
		expect(readFixtureObject(query[0]).key).toBe('lang');
		expect(readFixtureObject(query[0]).value).toBe('fa');
		expect(readFixtureObject(variables[0]).key).toBe('id');
		expect(readFixtureObject(headers[0]).key).toBe('X-Trace-Id');
		expect(body.mode).toBe('urlencoded');
		expect(readFixtureObject(encoded[0]).key).toBe('name');
		expect(readFixtureObject(encoded[0]).value).toBe('علی');
		expect(auth.type).toBe('bearer');
		expect(response.body).toContain('ok');
		expect(
			collectionVariables.some((value) => readFixtureObject(value).key === 'BearerAuthValue'),
		).toBe(true);
	});

	it('exports Insomnia requests with query params, auth, and multipart encoding', () => {
		const artifact = new InsomniaCollectionExporter().exportDocument(
			createCurrentApiDocumentFixture({ document: createMultipartExportFixture() }),
			baseOptions,
		);
		const exported = readFixtureObject(JSON.parse(artifact.content));
		const resources = readFixtureArray(exported.resources);
		const request = resources
			.map(readFixtureObject)
			.find((resource) => resource._type === 'request');
		if (request === undefined) throw new Error('Expected request resource.');
		const parameters = readFixtureArray(request.parameters);
		const authentication = readFixtureObject(request.authentication);
		const body = readFixtureObject(request.body);
		const params = readFixtureArray(body.params);
		const fileParam = readFixtureObject(params[0]);

		expect(readFixtureObject(parameters[0]).name).toBe('lang');
		expect(authentication.type).toBe('apikey');
		expect(authentication.key).toBe('X-Api-Key');
		expect(body.mimeType).toBe('multipart/form-data');
		expect(fileParam.name).toBe('avatar');
		expect(fileParam.type).toBe('file');
		expect(fileParam.contentType).toBe('image/png');
	});
});

function createCollectionExportFixture(): OpenApiJsonObject {
	return {
		openapi: '3.1.0',
		info: { title: 'Collection API', version: '1.0.0' },
		security: [{ BearerAuth: [] }],
		paths: {
			'/users/{id}': {
				parameters: [
					{
						name: 'id',
						in: 'path',
						required: true,
						schema: { type: 'string' },
						example: '42',
					},
				],
				post: {
					operationId: 'updateUser',
					parameters: [
						{
							name: 'lang',
							in: 'query',
							schema: { type: 'string' },
							example: 'fa',
						},
						{
							name: 'X-Trace-Id',
							in: 'header',
							schema: { type: 'string' },
							example: 'trace-1',
						},
					],
					requestBody: {
						content: {
							'application/x-www-form-urlencoded': {
								schema: {
									type: 'object',
									properties: { name: { type: 'string' } },
								},
								example: { name: 'علی' },
							},
						},
					},
					responses: {
						'200': {
							description: 'OK',
							content: {
								'application/json': { example: { status: 'ok' } },
							},
						},
					},
				},
			},
		},
		components: {
			securitySchemes: {
				BearerAuth: { type: 'http', scheme: 'bearer' },
			},
		},
	};
}

function createMultipartExportFixture(): OpenApiJsonObject {
	return {
		openapi: '3.1.0',
		info: { title: 'Multipart API', version: '1.0.0' },
		paths: {
			'/uploads': {
				post: {
					operationId: 'uploadAvatar',
					security: [{ ApiKeyAuth: [] }],
					parameters: [
						{ name: 'lang', in: 'query', schema: { type: 'string' }, example: 'fa' },
					],
					requestBody: {
						content: {
							'multipart/form-data': {
								schema: {
									type: 'object',
									properties: {
										avatar: { type: 'string', format: 'binary' },
									},
								},
								encoding: { avatar: { contentType: 'image/png' } },
							},
						},
					},
					responses: { '204': { description: 'No content' } },
				},
			},
		},
		components: {
			securitySchemes: {
				ApiKeyAuth: { type: 'apiKey', in: 'header', name: 'X-Api-Key' },
			},
		},
	};
}
