import { describe, expect, it } from 'vitest';

import { CollectionOpenApiGeneratorService } from '@/modules/imports/infrastructure/importers/collection/collection-openapi-generator.service';
import { PostmanCollectionParserService } from '@/modules/imports/infrastructure/importers/postman/postman-collection-parser.service';

import { readFixtureArray, readFixtureObject } from '../fixtures/openapi-document.fixture';

/** Collection importer tests protect against flattening examples or leaking collection secrets. */
describe('Postman collection import normalization', () => {
	it('keeps multiple response examples under one OpenAPI status code and media type', () => {
		const parser = new PostmanCollectionParserService();
		const generator = new CollectionOpenApiGeneratorService();
		const collection = {
			info: { name: 'Users Collection' },
			item: [
				{
					name: 'Get user',
					request: {
						method: 'GET',
						url: 'https://api.example.com/users/1?include=roles&include=teams',
					},
					response: [
						{ name: 'missing-user', code: 404, body: '{"code":"USER_NOT_FOUND"}' },
						{ name: 'deleted-user', code: 404, body: '{"code":"USER_DELETED"}' },
					],
				},
			],
		};

		const parsed = parser.parse(JSON.stringify(collection));
		const generated = generator.generate(parsed);
		const getOperation = readFixtureObject(
			readFixtureObject(readFixtureObject(generated.paths)['/users/1']).get,
		);
		const parameters = readFixtureArray(getOperation.parameters).map(readFixtureObject);
		const response404 = readFixtureObject(readFixtureObject(getOperation.responses)['404']);
		const mediaType = readFixtureObject(
			readFixtureObject(response404.content)['application/json'],
		);
		const examples = readFixtureObject(mediaType.examples);

		expect(parameters).toContainEqual(
			expect.objectContaining({
				name: 'include',
				example: ['roles', 'teams'],
				schema: { type: 'array', items: { type: 'string' } },
			}),
		);
		expect(Object.keys(examples).sort()).toEqual(['deleted-user', 'missing-user']);
		expect(readFixtureObject(examples['missing-user']).value).toEqual({
			code: 'USER_NOT_FOUND',
		});
		expect(readFixtureObject(examples['deleted-user']).value).toEqual({ code: 'USER_DELETED' });
	});

	it('normalizes path variables and skips disabled Postman query/header rows', () => {
		const parser = new PostmanCollectionParserService();
		const generator = new CollectionOpenApiGeneratorService();
		const collection = {
			info: { name: 'Variables Collection' },
			item: [
				{
					name: 'Get user',
					request: {
						method: 'GET',
						url: {
							raw: '{{baseUrl}}/users/{{userId}}?active=true&unused=no',
							query: [
								{ key: 'active', value: 'true' },
								{ key: 'unused', value: 'no', disabled: true },
							],
							variable: [{ key: 'userId', value: '42' }],
						},
						header: [
							{ key: 'X-Trace', value: 'trace-1' },
							{ key: 'X-Skip', value: 'skip', disabled: true },
						],
					},
				},
			],
		};

		const generated = generator.generate(parser.parse(JSON.stringify(collection)));
		const getOperation = readFixtureObject(
			readFixtureObject(readFixtureObject(generated.paths)['/users/{userId}']).get,
		);
		const parameters = readFixtureArray(getOperation.parameters).map(readFixtureObject);

		expect(parameters).toContainEqual(
			expect.objectContaining({ name: 'userId', in: 'path', required: true, example: '42' }),
		);
		expect(parameters).toContainEqual(
			expect.objectContaining({ name: 'active', in: 'query', example: 'true' }),
		);
		expect(parameters).toContainEqual(
			expect.objectContaining({ name: 'X-Trace', in: 'header', example: 'trace-1' }),
		);
		expect(parameters.some((parameter) => parameter.name === 'unused')).toBe(false);
		expect(parameters.some((parameter) => parameter.name === 'X-Skip')).toBe(false);
	});

	it('imports Postman auth as OpenAPI security schemes without leaking values', () => {
		const parser = new PostmanCollectionParserService();
		const generator = new CollectionOpenApiGeneratorService();
		const collection = {
			info: { name: 'Auth Collection' },
			auth: {
				type: 'apikey',
				apikey: [
					{ key: 'key', value: 'X-API-Key' },
					{ key: 'value', value: 'secret' },
					{ key: 'in', value: 'header' },
				],
			},
			item: [
				{
					name: 'Private request',
					request: {
						method: 'GET',
						url: 'https://api.example.com/private',
					},
				},
			],
		};

		const parsed = parser.parse(JSON.stringify(collection));
		const generated = generator.generate(parsed);
		const operation = readFixtureObject(
			readFixtureObject(readFixtureObject(generated.paths)['/private']).get,
		);
		const components = readFixtureObject(generated.components);
		const securitySchemes = readFixtureObject(components.securitySchemes);

		expect(securitySchemes.apiKeyAuth).toEqual({
			type: 'apiKey',
			name: 'X-API-Key',
			in: 'header',
		});
		expect(operation.security).toEqual([{ apiKeyAuth: [] }]);
		expect(JSON.stringify(generated)).not.toContain('secret');
		expect(parsed.warnings.map((warning) => warning.code)).toContain(
			'POSTMAN_AUTH_VALUES_OMITTED',
		);
	});

	it('imports Postman urlencoded and multipart bodies without leaking local file paths', () => {
		const parser = new PostmanCollectionParserService();
		const generator = new CollectionOpenApiGeneratorService();
		const collection = {
			info: { name: 'Bodies Collection' },
			item: [
				{
					name: 'Create profile',
					request: {
						method: 'POST',
						url: 'https://api.example.com/profile',
						body: {
							mode: 'formdata',
							formdata: [
								{
									key: 'avatar',
									type: 'file',
									src: '/tmp/avatar.png',
									contentType: 'image/png',
								},
								{ key: 'name', type: 'text', value: 'امیر' },
							],
						},
					},
				},
				{
					name: 'Login',
					request: {
						method: 'POST',
						url: 'https://api.example.com/login',
						body: {
							mode: 'urlencoded',
							urlencoded: [
								{ key: 'نام', value: 'امیر' },
								{ key: 'role', value: 'admin' },
								{ key: 'role', value: 'owner' },
							],
						},
					},
				},
			],
		};

		const parsed = parser.parse(JSON.stringify(collection));
		const generated = generator.generate(parsed);
		const profileOperation = readFixtureObject(
			readFixtureObject(readFixtureObject(generated.paths)['/profile']).post,
		);
		const profileMediaType = readFixtureObject(
			readFixtureObject(readFixtureObject(profileOperation.requestBody).content)[
				'multipart/form-data'
			],
		);
		const profileSchema = readFixtureObject(profileMediaType.schema);
		const profileProperties = readFixtureObject(profileSchema.properties);
		const loginOperation = readFixtureObject(
			readFixtureObject(readFixtureObject(generated.paths)['/login']).post,
		);
		const loginMediaType = readFixtureObject(
			readFixtureObject(readFixtureObject(loginOperation.requestBody).content)[
				'application/x-www-form-urlencoded'
			],
		);

		expect(profileProperties.avatar).toEqual({ type: 'string', format: 'binary' });
		expect(profileMediaType.encoding).toEqual({ avatar: { contentType: 'image/png' } });
		expect(profileMediaType.example).toEqual({ avatar: '', name: 'امیر' });
		expect(JSON.stringify(generated)).not.toContain('/tmp/avatar.png');
		expect(loginMediaType.example).toEqual({ نام: 'امیر', role: ['admin', 'owner'] });
		expect(parsed.warnings.map((warning) => warning.code)).toContain(
			'POSTMAN_MULTIPART_FILE_OMITTED',
		);
	});

	it('leaves out a value TAPA withheld, in a Postman collection it exported', () => {
		const collection = {
			info: { name: 'From TAPA' },
			item: [
				{
					name: 'Secret header',
					request: {
						method: 'GET',
						url: 'https://api.example.com/x',
						header: [{ key: 'X-Api-Key', value: '***REDACTED***' }],
					},
				},
			],
		};
		const generated = new CollectionOpenApiGeneratorService().generate(
			new PostmanCollectionParserService().parse(JSON.stringify(collection)),
		);
		const operation = readFixtureObject(
			readFixtureObject(readFixtureObject(generated.paths)['/x']).get,
		);
		expect(readFixtureArray(operation.parameters).map(readFixtureObject)[0]).toMatchObject({
			name: 'X-Api-Key',
			'x-schematica-value-omitted': true,
		});
		expect(JSON.stringify(generated)).not.toContain('REDACTED');
	});

	it('skips a request OpenAPI cannot describe and a second request to the same operation, and says so', () => {
		const collection = {
			info: { name: 'Odd' },
			item: [
				{
					name: 'Tunnel',
					request: { method: 'CONNECT', url: 'https://api.example.com/s' },
				},
				{ name: 'One', request: { method: 'GET', url: 'https://api.example.com/p' } },
				{ name: 'Two', request: { method: 'GET', url: 'https://api.example.com/p' } },
			],
		};
		const parsed = new PostmanCollectionParserService().parse(JSON.stringify(collection));

		expect(parsed.operations.map((operation) => operation.name)).toEqual(['One']);
		expect(parsed.warnings.map((warning) => warning.code)).toEqual([
			'POSTMAN_METHOD_UNSUPPORTED',
			'POSTMAN_DUPLICATE_OPERATION',
		]);
	});
});
