import { describe, expect, it } from 'vitest';

import { OpenApiRequestEditor } from '@/modules/api-requests/domain/openapi-request-editor.service';

import {
	createOpenApiDocumentFixture,
	readFixtureArray,
	readFixtureObject,
} from '../fixtures/openapi-document.fixture';

/** Request editor tests protect path parameter invariants and requestBody lossless mutation behavior. */
describe('OpenApiRequestEditor', () => {
	it('replaces an existing parameter by name and location instead of creating duplicates', () => {
		const editor = new OpenApiRequestEditor();
		let document = editor.upsertParameter(
			createOpenApiDocumentFixture(),
			'/users/{id}',
			'get',
			{
				name: 'include',
				location: 'query',
				description: 'Initial include parameter',
				schema: { type: 'string' },
			},
		);
		document = editor.upsertParameter(document, '/users/{id}', 'get', {
			name: 'include',
			location: 'query',
			description: 'Updated include parameter',
			schema: { type: 'array', items: { type: 'string' } },
		});

		const request = editor.getRequest(document, '/users/{id}', 'get');
		const includeParameters = request.parameters.filter(
			(parameter) => parameter.name === 'include' && parameter.location === 'query',
		);

		expect(includeParameters).toHaveLength(1);
		expect(includeParameters[0]?.description).toBe('Updated include parameter');
		expect(includeParameters[0]?.schema).toEqual({ type: 'array', items: { type: 'string' } });
	});

	it('forces path parameters to required when raw OpenAPI input omits required', () => {
		const editor = new OpenApiRequestEditor();
		const document = editor.upsertParameter(
			createOpenApiDocumentFixture(),
			'/users/{id}',
			'get',
			{
				name: 'tenantId',
				location: 'path',
				rawParameter: {
					name: 'will-be-overwritten',
					in: 'query',
					schema: { type: 'string' },
				},
			},
		);

		const operation = readFixtureObject(
			readFixtureObject(readFixtureObject(document.paths)['/users/{id}']).get,
		);
		const parameters = readFixtureArray(operation.parameters).map(readFixtureObject);

		expect(parameters).toContainEqual(
			expect.objectContaining({ name: 'tenantId', in: 'path', required: true }),
		);
	});

	it('removes requestBody without changing responses or operation identity', () => {
		const editor = new OpenApiRequestEditor();
		const document = editor.deleteRequestBody(createOpenApiDocumentFixture(), '/users', 'post');
		const operation = readFixtureObject(
			readFixtureObject(readFixtureObject(document.paths)['/users']).post,
		);

		expect(operation.requestBody).toBeUndefined();
		expect(operation.operationId).toBe('createUser');
		expect(readFixtureObject(operation.responses)['201']).toEqual({
			description: 'User created',
		});
	});
});
/** Request body content media-type tests protect granular schema/example editing for payload forms. */
describe('OpenApiRequestEditor request body content', () => {
	it('upserts request body content without deleting sibling media types or Persian description', () => {
		const editor = new OpenApiRequestEditor();
		let document = createOpenApiDocumentFixture();
		document = editor.upsertRequestBody(document, '/users', 'post', {
			required: true,
			description: 'بدنه ایجاد کاربر',
			mediaType: 'application/json',
			schema: { $ref: '#/components/schemas/UserCreate' },
		});
		document = editor.upsertRequestBodyContent(document, '/users', 'post', {
			mediaType: 'application/xml',
			schema: { type: 'string' },
			example: '<user>امیر</user>',
		});

		const request = editor.getRequest(document, '/users', 'post');
		const xmlContent = request.requestBody?.content.find(
			(content) => content.mediaType === 'application/xml',
		);

		expect(request.requestBody?.description).toBe('بدنه ایجاد کاربر');
		expect(request.requestBody?.contentMediaTypes).toEqual([
			'application/json',
			'application/xml',
		]);
		expect(xmlContent?.schema).toEqual({ type: 'string' });
		expect(xmlContent?.inlineExample).toBe('<user>امیر</user>');

		const operation = readFixtureObject(
			readFixtureObject(readFixtureObject(document.paths)['/users']).post,
		);
		const requestBody = readFixtureObject(operation.requestBody);
		const content = readFixtureObject(requestBody.content);
		expect(readFixtureObject(content['application/json']).schema).toEqual({
			$ref: '#/components/schemas/UserCreate',
		});
	});

	it('deletes only the selected request body media type', () => {
		const editor = new OpenApiRequestEditor();
		let document = editor.upsertRequestBody(createOpenApiDocumentFixture(), '/users', 'post', {
			mediaType: 'application/json',
			schema: { type: 'object' },
		});
		document = editor.upsertRequestBodyContent(document, '/users', 'post', {
			mediaType: 'text/plain',
			example: 'plain payload',
		});
		document = editor.deleteRequestBodyContent(document, '/users', 'post', 'text/plain');

		const request = editor.getRequest(document, '/users', 'post');
		expect(request.requestBody?.contentMediaTypes).toEqual(['application/json']);
		expect(request.requestBody?.content[0]?.schema).toEqual({ type: 'object' });
	});
});
/** Request example tests protect named requestBody examples from collapsing into inline examples. */
describe('OpenApiRequestEditor request body examples', () => {
	it('upserts and deletes named request examples while preserving Persian text and raw fields', () => {
		const editor = new OpenApiRequestEditor();
		let document = editor.upsertRequestBody(createOpenApiDocumentFixture(), '/users', 'post', {
			mediaType: 'application/json',
			schema: { type: 'object' },
		});

		document = editor.upsertRequestBodyExample(document, '/users', 'post', {
			mediaType: 'application/json',
			name: 'persian-user',
			rawExample: {
				summary: 'درخواست ساخت کاربر',
				value: { name: 'امیر' },
				'x-source': 'manual',
			},
		});
		document = editor.upsertRequestBodyExample(document, '/users', 'post', {
			mediaType: 'application/json',
			name: 'english-user',
			value: { name: 'Alice' },
		});
		document = editor.deleteRequestBodyExample(
			document,
			'/users',
			'post',
			'application/json',
			'english-user',
		);

		const request = editor.getRequest(document, '/users', 'post');
		const example = editor.getRequestBodyExample(
			document,
			'/users',
			'post',
			'application/json',
			'persian-user',
		);

		expect(request.requestBody?.content[0]?.namedExampleCount).toBe(1);
		expect(example?.summary).toBe('درخواست ساخت کاربر');
		expect(example?.value).toEqual({ name: 'امیر' });
		expect(example?.rawExample['x-source']).toBe('manual');
	});
});
/** Request encoding tests protect form/multipart Encoding Objects from content-level rewrites. */
describe('OpenApiRequestEditor request body encodings', () => {
	it('upserts and deletes request body encodings while preserving media type schema and examples', () => {
		const editor = new OpenApiRequestEditor();
		let document = editor.upsertRequestBody(createOpenApiDocumentFixture(), '/users', 'post', {
			mediaType: 'multipart/form-data',
			schema: {
				type: 'object',
				properties: {
					avatar: { type: 'string', format: 'binary' },
					meta: { type: 'string' },
				},
			},
			example: { meta: 'کاربر جدید' },
		});

		document = editor.upsertRequestBodyEncoding(document, '/users', 'post', {
			mediaType: 'multipart/form-data',
			propertyName: 'avatar',
			rawEncoding: {
				contentType: 'image/png',
				headers: {
					'X-File-Name': {
						description: 'نام فایل',
						schema: { type: 'string' },
					},
				},
				'x-persian-note': 'تصویر پروفایل',
			},
		});
		document = editor.upsertRequestBodyEncoding(document, '/users', 'post', {
			mediaType: 'multipart/form-data',
			propertyName: 'meta',
			rawEncoding: { contentType: 'application/json' },
		});
		document = editor.deleteRequestBodyEncoding(
			document,
			'/users',
			'post',
			'multipart/form-data',
			'meta',
		);

		const request = editor.getRequest(document, '/users', 'post');
		const content = request.requestBody?.content.find(
			(entry) => entry.mediaType === 'multipart/form-data',
		);
		const encoding = editor.getRequestBodyEncoding(
			document,
			'/users',
			'post',
			'multipart/form-data',
			'avatar',
		);

		expect(content?.encodingNames).toEqual(['avatar']);
		expect(content?.schema).toEqual({
			type: 'object',
			properties: {
				avatar: { type: 'string', format: 'binary' },
				meta: { type: 'string' },
			},
		});
		expect(content?.inlineExample).toEqual({ meta: 'کاربر جدید' });
		expect(encoding?.contentType).toBe('image/png');
		expect(encoding?.headerNames).toEqual(['X-File-Name']);
		expect(encoding?.rawEncoding['x-persian-note']).toBe('تصویر پروفایل');
	});
});
/** Parameter example/content tests protect nested Parameter Object edits from whole-parameter rewrites. */
describe('OpenApiRequestEditor parameter examples and content', () => {
	it('upserts and deletes parameter examples while preserving schema and Persian raw fields', () => {
		const editor = new OpenApiRequestEditor();
		let document = editor.upsertParameter(
			createOpenApiDocumentFixture(),
			'/users/{id}',
			'get',
			{
				name: 'filter',
				location: 'query',
				description: 'فیلتر کاربر',
				schema: { type: 'string' },
			},
		);

		document = editor.upsertParameterExample(document, '/users/{id}', 'get', {
			parameterName: 'filter',
			location: 'query',
			name: 'persian-filter',
			rawExample: {
				summary: 'فیلتر فعال',
				value: 'فعال',
				'x-source': 'manual',
			},
		});
		document = editor.upsertParameterExample(document, '/users/{id}', 'get', {
			parameterName: 'filter',
			location: 'query',
			name: 'english-filter',
			value: 'active',
		});
		document = editor.deleteParameterExample(
			document,
			'/users/{id}',
			'get',
			'filter',
			'query',
			'english-filter',
		);

		const request = editor.getRequest(document, '/users/{id}', 'get');
		const parameter = request.parameters.find(
			(entry) => entry.name === 'filter' && entry.location === 'query',
		);
		const example = editor.getParameterExample(
			document,
			'/users/{id}',
			'get',
			'filter',
			'query',
			'persian-filter',
		);

		expect(parameter?.schema).toEqual({ type: 'string' });
		expect(parameter?.description).toBe('فیلتر کاربر');
		expect(parameter?.exampleNames).toEqual(['persian-filter']);
		expect(example?.summary).toBe('فیلتر فعال');
		expect(example?.value).toBe('فعال');
		expect(example?.rawExample['x-source']).toBe('manual');
	});

	it('upserts and deletes parameter content media types while preserving sibling metadata', () => {
		const editor = new OpenApiRequestEditor();
		let document = editor.upsertParameter(
			createOpenApiDocumentFixture(),
			'/users/{id}',
			'get',
			{
				name: 'filter',
				location: 'query',
				rawParameter: {
					name: 'filter',
					in: 'query',
					description: 'فیلتر پیچیده',
					'x-ui-label': 'جستجو',
				},
			},
		);

		document = editor.upsertParameterContent(document, '/users/{id}', 'get', {
			parameterName: 'filter',
			location: 'query',
			mediaType: 'application/json',
			rawMediaType: {
				schema: {
					type: 'object',
					properties: { status: { type: 'string' } },
				},
				example: { status: 'فعال' },
				'x-persian-note': 'فیلتر JSON',
			},
		});
		document = editor.upsertParameterContent(document, '/users/{id}', 'get', {
			parameterName: 'filter',
			location: 'query',
			mediaType: 'text/plain',
			example: 'active',
		});
		document = editor.deleteParameterContent(
			document,
			'/users/{id}',
			'get',
			'filter',
			'query',
			'text/plain',
		);

		const request = editor.getRequest(document, '/users/{id}', 'get');
		const parameter = request.parameters.find(
			(entry) => entry.name === 'filter' && entry.location === 'query',
		);
		const content = editor.getParameterContent(
			document,
			'/users/{id}',
			'get',
			'filter',
			'query',
			'application/json',
		);

		expect(parameter?.description).toBe('فیلتر پیچیده');
		expect(parameter?.rawParameter['x-ui-label']).toBe('جستجو');
		expect(parameter?.contentMediaTypes).toEqual(['application/json']);
		expect(content?.schema).toEqual({
			type: 'object',
			properties: { status: { type: 'string' } },
		});
		expect(content?.inlineExample).toEqual({ status: 'فعال' });
		expect(content?.rawMediaType['x-persian-note']).toBe('فیلتر JSON');
	});
});
