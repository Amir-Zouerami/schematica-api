import { describe, expect, it } from 'vitest';

import { OpenApiResponseEditor } from '@/modules/api-responses/domain/openapi-response-editor.service';

import {
	createOpenApiDocumentFixture,
	readFixtureObject,
} from '../fixtures/openapi-document.fixture';

/** Response editor tests guard the corrected model: one response status can own many named examples. */
describe('OpenApiResponseEditor', () => {
	it('stores multiple named examples under one status code without duplicating responses', () => {
		const editor = new OpenApiResponseEditor();
		let document = editor.createResponse(createOpenApiDocumentFixture(), '/users/{id}', 'get', {
			statusCode: '500',
			description: 'Server failure',
		});

		document = editor.upsertExample(document, '/users/{id}', 'get', '500', {
			mediaType: 'application/json',
			name: 'database-down',
			value: { code: 'DATABASE_DOWN' },
		});
		document = editor.upsertExample(document, '/users/{id}', 'get', '500', {
			mediaType: 'application/json',
			name: 'timeout',
			value: { code: 'TIMEOUT' },
		});

		const response = editor.getResponse(document, '/users/{id}', 'get', '500');
		const operation = readFixtureObject(
			readFixtureObject(readFixtureObject(document.paths)['/users/{id}']).get,
		);
		const responses = readFixtureObject(operation.responses);
		const response500 = readFixtureObject(responses['500']);
		const mediaType = readFixtureObject(
			readFixtureObject(response500.content)['application/json'],
		);
		const examples = readFixtureObject(mediaType.examples);

		expect(response?.exampleCount).toBe(2);
		expect(Object.keys(responses).sort()).toEqual(['200', '500']);
		expect(Object.keys(examples).sort()).toEqual(['database-down', 'timeout']);
	});

	it('deletes one example without deleting sibling examples or the response', () => {
		const editor = new OpenApiResponseEditor();
		let document = editor.createResponse(createOpenApiDocumentFixture(), '/users/{id}', 'get', {
			statusCode: '400',
			description: 'Bad request',
		});
		document = editor.upsertExample(document, '/users/{id}', 'get', '400', {
			mediaType: 'application/json',
			name: 'invalid-id',
			value: { code: 'INVALID_ID' },
		});
		document = editor.upsertExample(document, '/users/{id}', 'get', '400', {
			mediaType: 'application/json',
			name: 'missing-filter',
			value: { code: 'MISSING_FILTER' },
		});

		document = editor.deleteExample(
			document,
			'/users/{id}',
			'get',
			'400',
			'application/json',
			'invalid-id',
		);

		const response = editor.getResponse(document, '/users/{id}', 'get', '400');
		const operation = readFixtureObject(
			readFixtureObject(readFixtureObject(document.paths)['/users/{id}']).get,
		);
		const response400 = readFixtureObject(readFixtureObject(operation.responses)['400']);
		const examples = readFixtureObject(
			readFixtureObject(readFixtureObject(response400.content)['application/json']).examples,
		);

		expect(response?.exampleCount).toBe(1);
		expect(Object.keys(examples)).toEqual(['missing-filter']);
	});
});
/** Response content media-type tests protect schema editing without collapsing examples. */
describe('OpenApiResponseEditor response content', () => {
	it('upserts response content schema without deleting sibling examples or Persian response text', () => {
		const editor = new OpenApiResponseEditor();
		let document = editor.createResponse(createOpenApiDocumentFixture(), '/users/{id}', 'get', {
			statusCode: '422',
			description: 'خطای اعتبارسنجی',
		});
		document = editor.upsertExample(document, '/users/{id}', 'get', '422', {
			mediaType: 'application/json',
			name: 'invalid-name',
			value: { code: 'INVALID_NAME' },
		});
		document = editor.upsertContent(document, '/users/{id}', 'get', '422', {
			mediaType: 'application/problem+json',
			schema: { type: 'object', properties: { title: { type: 'string' } } },
			example: { title: 'نامعتبر' },
		});

		const response = editor.getResponse(document, '/users/{id}', 'get', '422');
		const content = response?.content.find(
			(item) => item.mediaType === 'application/problem+json',
		);
		const rawResponse = response?.rawResponse ?? {};
		const rawContent = readFixtureObject(readFixtureObject(rawResponse).content);
		const jsonContent = readFixtureObject(rawContent['application/json']);

		expect(response?.description).toBe('خطای اعتبارسنجی');
		expect(response?.mediaTypes).toEqual(['application/json', 'application/problem+json']);
		expect(content?.schema).toEqual({
			type: 'object',
			properties: { title: { type: 'string' } },
		});
		expect(content?.inlineExample).toEqual({ title: 'نامعتبر' });
		expect(readFixtureObject(jsonContent.examples)['invalid-name']).toBeDefined();
	});

	it('deletes only the selected response content media type', () => {
		const editor = new OpenApiResponseEditor();
		let document = editor.createResponse(createOpenApiDocumentFixture(), '/users/{id}', 'get', {
			statusCode: '409',
			description: 'Conflict',
		});
		document = editor.upsertContent(document, '/users/{id}', 'get', '409', {
			mediaType: 'application/json',
			schema: { type: 'object' },
		});
		document = editor.upsertContent(document, '/users/{id}', 'get', '409', {
			mediaType: 'text/plain',
			example: 'Conflict',
		});
		document = editor.deleteContent(document, '/users/{id}', 'get', '409', 'text/plain');

		const response = editor.getResponse(document, '/users/{id}', 'get', '409');

		expect(response?.mediaTypes).toEqual(['application/json']);
		expect(response?.content[0]?.schema).toEqual({ type: 'object' });
	});
});

/** Response object-map tests protect headers and links as first-class editable response children. */
describe('OpenApiResponseEditor response headers and links', () => {
	it('upserts response headers and links without deleting content or Persian text', () => {
		const editor = new OpenApiResponseEditor();
		let document = editor.createResponse(createOpenApiDocumentFixture(), '/users/{id}', 'get', {
			statusCode: '201',
			description: 'ایجاد شد',
		});
		document = editor.upsertContent(document, '/users/{id}', 'get', '201', {
			mediaType: 'application/json',
			schema: { type: 'object' },
		});
		document = editor.upsertResponseObject(document, '/users/{id}', 'get', '201', {
			kind: 'headers',
			name: 'X-Request-Id',
			rawObject: {
				description: 'شناسه درخواست',
				schema: { type: 'string' },
				'x-display-name': 'درخواست',
			},
		});
		document = editor.upsertResponseObject(document, '/users/{id}', 'get', '201', {
			kind: 'links',
			name: 'getCreatedUser',
			rawObject: {
				operationId: 'getUser',
				parameters: { id: '$response.body#/id' },
				description: 'کاربر ایجاد شده',
			},
		});

		const response = editor.getResponse(document, '/users/{id}', 'get', '201');
		const header = editor.getResponseObject(
			document,
			'/users/{id}',
			'get',
			'201',
			'headers',
			'X-Request-Id',
		);
		const links = editor.listResponseObjects(document, '/users/{id}', 'get', '201', 'links');

		expect(response?.description).toBe('ایجاد شد');
		expect(response?.headerNames).toEqual(['X-Request-Id']);
		expect(response?.linkNames).toEqual(['getCreatedUser']);
		expect(response?.mediaTypes).toEqual(['application/json']);
		expect(header?.rawObject).toEqual({
			description: 'شناسه درخواست',
			schema: { type: 'string' },
			'x-display-name': 'درخواست',
		});
		expect(links[0]?.rawObject).toEqual({
			operationId: 'getUser',
			parameters: { id: '$response.body#/id' },
			description: 'کاربر ایجاد شده',
		});
	});

	it('deletes one response header without deleting sibling headers or links', () => {
		const editor = new OpenApiResponseEditor();
		let document = editor.createResponse(createOpenApiDocumentFixture(), '/users/{id}', 'get', {
			statusCode: '429',
			description: 'Rate limited',
		});
		document = editor.upsertResponseObject(document, '/users/{id}', 'get', '429', {
			kind: 'headers',
			name: 'Retry-After',
			rawObject: { schema: { type: 'integer' } },
		});
		document = editor.upsertResponseObject(document, '/users/{id}', 'get', '429', {
			kind: 'headers',
			name: 'X-RateLimit-Remaining',
			rawObject: { schema: { type: 'integer' } },
		});
		document = editor.upsertResponseObject(document, '/users/{id}', 'get', '429', {
			kind: 'links',
			name: 'retryDocs',
			rawObject: { operationId: 'getRateLimitDocs' },
		});

		document = editor.deleteResponseObject(
			document,
			'/users/{id}',
			'get',
			'429',
			'headers',
			'Retry-After',
		);

		const response = editor.getResponse(document, '/users/{id}', 'get', '429');

		expect(response?.headerNames).toEqual(['X-RateLimit-Remaining']);
		expect(response?.linkNames).toEqual(['retryDocs']);
		expect(
			editor.getResponseObject(
				document,
				'/users/{id}',
				'get',
				'429',
				'headers',
				'Retry-After',
			),
		).toBeNull();
	});
});
