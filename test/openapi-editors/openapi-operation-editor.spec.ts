import { describe, expect, it } from 'vitest';

import { OpenApiOperationEditor } from '@/modules/api-operations/domain/openapi-operation-editor.service';
import { ApplicationError } from '@/shared/application/application-error';

import {
	createOpenApiDocumentFixture,
	readFixtureObject,
} from '../fixtures/openapi-document.fixture';

/** Operation editor tests guard endpoint rename/copy semantics used by dense editor forms. */
describe('OpenApiOperationEditor', () => {
	it('moves an operation without losing raw operation fields or target path-item parameters', () => {
		const editor = new OpenApiOperationEditor();
		const fixture = createOpenApiDocumentFixture();
		const withTarget = {
			...readFixtureObject(fixture.paths),
			'/accounts/{id}': {
				parameters: [
					{
						name: 'tenant',
						in: 'header',
						schema: { type: 'string' },
					},
				],
			},
		};
		const document = { ...fixture, paths: withTarget };

		const moved = editor.move(document, '/users/{id}', 'get', '/accounts/{id}', 'patch');
		const paths = readFixtureObject(moved.paths);
		const targetPathItem = readFixtureObject(paths['/accounts/{id}']);
		const operation = readFixtureObject(targetPathItem.patch);

		expect(paths['/users/{id}']).toBeUndefined();
		expect(targetPathItem.parameters).toEqual([
			{
				name: 'tenant',
				in: 'header',
				schema: { type: 'string' },
			},
		]);
		expect(operation.operationId).toBe('getUser');
		expect(readFixtureObject(operation.responses)['200']).toBeDefined();
	});

	it('duplicates an operation while preserving source and allowing safe metadata overrides', () => {
		const editor = new OpenApiOperationEditor();
		const duplicated = editor.duplicate(
			createOpenApiDocumentFixture(),
			'/users/{id}',
			'get',
			'/accounts/{id}',
			'get',
			{ operationId: 'getAccount', summary: 'دریافت حساب' },
		);
		const paths = readFixtureObject(duplicated.paths);
		const sourcePathItem = readFixtureObject(paths['/users/{id}']);
		const targetPathItem = readFixtureObject(paths['/accounts/{id}']);
		const sourceOperation = readFixtureObject(sourcePathItem.get);
		const targetOperation = readFixtureObject(targetPathItem.get);

		expect(sourceOperation.operationId).toBe('getUser');
		expect(targetOperation.operationId).toBe('getAccount');
		expect(targetOperation.summary).toBe('دریافت حساب');
		expect(readFixtureObject(targetOperation.responses)['200']).toBeDefined();
		expect(readFixtureObject(targetOperation.responses)).toEqual(
			readFixtureObject(sourceOperation.responses),
		);
	});

	it('updates operation security, deprecation, and external docs without raw replacement', () => {
		const editor = new OpenApiOperationEditor();
		const updated = editor.update(createOpenApiDocumentFixture(), '/users/{id}', 'get', {
			deprecated: true,
			externalDocs: { description: 'راهنما', url: 'https://docs.example.com/users' },
			security: [{ BearerAuth: [] }],
		});
		const operation = editor.get(updated, '/users/{id}', 'get');

		expect(operation?.deprecated).toBe(true);
		expect(operation?.externalDocs).toEqual({
			description: 'راهنما',
			url: 'https://docs.example.com/users',
		});
		expect(operation?.security).toEqual([{ BearerAuth: [] }]);
		expect(operation?.operationId).toBe('getUser');
	});

	it('updates operation tags and servers while preserving raw fields', () => {
		const editor = new OpenApiOperationEditor();
		const document = createOpenApiDocumentFixture();
		const paths = readFixtureObject(document.paths);
		const pathItem = readFixtureObject(paths['/users/{id}']);
		const rawOperation = readFixtureObject(pathItem.get);
		Object.assign(rawOperation, { 'x-legacy-note': 'حفظ این مقدار مهم است' });

		const updated = editor.update(document, '/users/{id}', 'get', {
			tags: ['کاربران', 'Users'],
			servers: [{ url: 'https://api.example.com/users', description: 'سرور کاربران' }],
		});
		const operation = editor.get(updated, '/users/{id}', 'get');

		expect(operation?.tags).toEqual(['کاربران', 'Users']);
		expect(operation?.servers).toEqual([
			{ url: 'https://api.example.com/users', description: 'سرور کاربران' },
		]);
		expect(operation?.rawOperation['x-legacy-note']).toBe('حفظ این مقدار مهم است');
	});

	it('upserts and deletes operation servers without replacing sibling servers', () => {
		const editor = new OpenApiOperationEditor();
		let document = editor.update(createOpenApiDocumentFixture(), '/users/{id}', 'get', {
			servers: [{ url: 'https://api.example.com/v1', description: 'production' }],
		});
		document = editor.upsertServer(document, '/users/{id}', 'get', {
			url: 'https://staging.example.com/v1',
			description: 'سرور تست',
			variables: { region: { default: 'eu' } },
			rawServer: { url: 'ignored', 'x-owner': 'backend' },
		});
		document = editor.upsertServer(document, '/users/{id}', 'get', {
			url: 'https://api.example.com/v1',
			description: 'سرور اصلی',
		});

		const servers = editor.listServers(document, '/users/{id}', 'get');
		const staging = editor.getServer(
			document,
			'/users/{id}',
			'get',
			'https://staging.example.com/v1',
		);
		const operation = editor.get(document, '/users/{id}', 'get');

		expect(servers.map((server) => server.url)).toEqual([
			'https://api.example.com/v1',
			'https://staging.example.com/v1',
		]);
		expect(servers[0]?.description).toBe('سرور اصلی');
		expect(staging?.variables).toEqual({ region: { default: 'eu' } });
		expect(staging?.rawServer['x-owner']).toBe('backend');
		expect(operation?.servers?.map((server) => server.url)).toEqual([
			'https://api.example.com/v1',
			'https://staging.example.com/v1',
		]);

		document = editor.deleteServer(
			document,
			'/users/{id}',
			'get',
			'https://api.example.com/v1',
		);

		expect(
			editor.listServers(document, '/users/{id}', 'get').map((server) => server.url),
		).toEqual(['https://staging.example.com/v1']);
	});

	it('upserts and deletes operation security requirements without replacing siblings', () => {
		const editor = new OpenApiOperationEditor();
		let document = editor.update(createOpenApiDocumentFixture(), '/users/{id}', 'get', {
			security: [{ ApiKeyAuth: [] }],
		});
		document = editor.upsertSecurityRequirement(document, '/users/{id}', 'get', {
			rawRequirement: { OAuth2: ['read:users'], 'x-persian-note': 'دسترسی خواندن' },
		});
		document = editor.upsertSecurityRequirement(document, '/users/{id}', 'get', {
			index: 0,
			rawRequirement: { BearerAuth: [] },
		});

		const requirements = editor.listSecurityRequirements(document, '/users/{id}', 'get');
		const operation = editor.get(document, '/users/{id}', 'get');

		expect(requirements.map((requirement) => requirement.index)).toEqual([0, 1]);
		expect(requirements[1]?.schemeNames).toEqual(['OAuth2']);
		expect(requirements[1]?.rawRequirement['x-persian-note']).toBe('دسترسی خواندن');
		expect(operation?.security).toEqual([
			{ BearerAuth: [] },
			{ OAuth2: ['read:users'], 'x-persian-note': 'دسترسی خواندن' },
		]);

		document = editor.deleteSecurityRequirement(document, '/users/{id}', 'get', 0);

		expect(
			editor.getSecurityRequirement(document, '/users/{id}', 'get', 0)?.rawRequirement,
		).toEqual({
			OAuth2: ['read:users'],
			'x-persian-note': 'دسترسی خواندن',
		});
	});

	it('upserts and deletes operation callbacks with runtime-expression names', () => {
		const editor = new OpenApiOperationEditor();
		const callbackName = '{$request.body#/callbackUrl}';
		let document = editor.upsertCallback(createOpenApiDocumentFixture(), '/users', 'post', {
			name: callbackName,
			rawCallback: {
				'{$request.body#/eventPath}': {
					post: {
						description: 'ارسال وضعیت به کلاینت',
						responses: {
							'200': { description: 'callback accepted' },
						},
					},
				},
				'x-persian-note': 'وبهوک سفارش',
			},
		});
		document = editor.upsertCallback(document, '/users', 'post', {
			name: 'plainCallback',
			rawCallback: {
				'/events': {
					post: {
						responses: { '204': { description: 'No content' } },
					},
				},
			},
		});

		const callbacks = editor.listCallbacks(document, '/users', 'post');
		const runtimeCallback = editor.getCallback(document, '/users', 'post', callbackName);
		const operation = editor.get(document, '/users', 'post');

		expect(callbacks.map((callback) => callback.name)).toEqual([callbackName, 'plainCallback']);
		expect(runtimeCallback?.rawCallback['x-persian-note']).toBe('وبهوک سفارش');
		expect(operation?.callbackNames).toEqual([callbackName, 'plainCallback']);

		document = editor.deleteCallback(document, '/users', 'post', callbackName);

		expect(editor.getCallback(document, '/users', 'post', callbackName)).toBeNull();
		expect(editor.get(document, '/users', 'post')?.callbackNames).toEqual(['plainCallback']);
	});

	it('rejects moves over an existing operation', () => {
		const editor = new OpenApiOperationEditor();

		expect(() =>
			editor.move(createOpenApiDocumentFixture(), '/users/{id}', 'get', '/users', 'post'),
		).toThrow(ApplicationError);
	});

	it('rejects duplicates over an existing operation', () => {
		const editor = new OpenApiOperationEditor();

		expect(() =>
			editor.duplicate(
				createOpenApiDocumentFixture(),
				'/users/{id}',
				'get',
				'/users',
				'post',
			),
		).toThrow(ApplicationError);
	});
});
