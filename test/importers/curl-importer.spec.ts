import { describe, expect, it } from 'vitest';

import { CurlCommandParserService } from '@/modules/imports/infrastructure/importers/curl/curl-command-parser.service';
import { CurlOpenApiGeneratorService } from '@/modules/imports/infrastructure/importers/curl/curl-openapi-generator.service';

import { readFixtureArray, readFixtureObject } from '../fixtures/openapi-document.fixture';

/**
 * cURL import is intentionally tested below the HTTP layer because the parser/generator must remain
 * backend-owned and independent from the frontend WASM parser that caused the original Unicode bug.
 */
describe('CurlOpenApiGeneratorService', () => {
	it('preserves Persian query parameters, encoded source values, and repeated query parameters', () => {
		const parser = new CurlCommandParserService();
		const generator = new CurlOpenApiGeneratorService();

		const command = parser.parse(
			"curl 'https://example.com/search?نام=%D8%A7%D9%85%DB%8C%D8%B1&tag=a&tag=b' -H 'Accept: application/json'",
		);
		const generated = generator.generate(command).document;
		const paths = readFixtureObject(generated.paths);
		const pathItem = readFixtureObject(paths['/search']);
		const operation = readFixtureObject(pathItem.get);
		const parameters =
			operation.parameters === undefined
				? []
				: readFixtureArray(operation.parameters).map(readFixtureObject);

		expect(parameters).toContainEqual(
			expect.objectContaining({
				name: 'نام',
				in: 'query',
				example: 'امیر',
				'x-schematica-raw-example': '%D8%A7%D9%85%DB%8C%D8%B1',
			}),
		);
		expect(parameters).toContainEqual(
			expect.objectContaining({
				name: 'tag',
				in: 'query',
				example: ['a', 'b'],
				schema: { type: 'array', items: { type: 'string' } },
			}),
		);
	});

	it('defaults data-bearing requests to POST and infers JSON request bodies', () => {
		const parser = new CurlCommandParserService();
		const generator = new CurlOpenApiGeneratorService();

		const command = parser.parse(
			'curl https://example.com/users -H \'Content-Type: application/json\' --data-raw \'{"name":"Amir"}\'',
		);
		const generated = generator.generate(command).document;
		const operation = readFixtureObject(
			readFixtureObject(readFixtureObject(generated.paths)['/users']).post,
		);
		const requestBody = readFixtureObject(operation.requestBody);
		const content = readFixtureObject(requestBody.content);
		const jsonMediaType = readFixtureObject(content['application/json']);

		expect(jsonMediaType.example).toEqual({ name: 'Amir' });
		expect(jsonMediaType.schema).toEqual({
			type: 'object',
			properties: { name: { type: 'string' } },
			additionalProperties: false,
		});
	});

	it('converts form-urlencoded request bodies into object schemas without losing Persian values', () => {
		const parser = new CurlCommandParserService();
		const generator = new CurlOpenApiGeneratorService();

		const command = parser.parse(
			"curl https://example.com/login --data-urlencode 'نام=امیر' --data-urlencode 'role=admin' --data-urlencode 'role=owner'",
		);
		const generated = generator.generate(command).document;
		const operation = readFixtureObject(
			readFixtureObject(readFixtureObject(generated.paths)['/login']).post,
		);
		const mediaType = readFixtureObject(
			readFixtureObject(readFixtureObject(operation.requestBody).content)[
				'application/x-www-form-urlencoded'
			],
		);

		expect(mediaType.example).toEqual({ نام: 'امیر', role: ['admin', 'owner'] });
		expect(mediaType.schema).toEqual({
			type: 'object',
			properties: {
				نام: { type: 'string' },
				role: { type: 'array', items: { type: 'string' } },
			},
			additionalProperties: false,
		});
	});

	it('supports cURL GET query mode without creating a request body', () => {
		const parser = new CurlCommandParserService();
		const generator = new CurlOpenApiGeneratorService();

		const command = parser.parse(
			"curl -G https://example.com/search --data-urlencode 'q=تست' --data-urlencode 'status=فعال'",
		);
		const generated = generator.generate(command).document;
		const operation = readFixtureObject(
			readFixtureObject(readFixtureObject(generated.paths)['/search']).get,
		);
		const parameters =
			operation.parameters === undefined
				? []
				: readFixtureArray(operation.parameters).map(readFixtureObject);

		expect(operation.requestBody).toBeUndefined();
		expect(parameters).toContainEqual(expect.objectContaining({ name: 'q', example: 'تست' }));
		expect(parameters).toContainEqual(
			expect.objectContaining({ name: 'status', example: 'فعال' }),
		);
	});

	it('turns auth into OpenAPI security schemes without leaking credentials as header examples', () => {
		const parser = new CurlCommandParserService();
		const generator = new CurlOpenApiGeneratorService();

		const command = parser.parse(
			"curl https://example.com/me -H 'Authorization: Bearer secret-token' -u 'amir:password'",
		);
		const generated = generator.generate(command);
		const document = generated.document;
		const operation = readFixtureObject(
			readFixtureObject(readFixtureObject(document.paths)['/me']).get,
		);
		const parameters =
			operation.parameters === undefined
				? []
				: readFixtureArray(operation.parameters).map(readFixtureObject);
		const securitySchemes = readFixtureObject(
			readFixtureObject(document.components).securitySchemes,
		);

		expect(parameters.some((parameter) => parameter.name === 'Authorization')).toBe(false);
		expect(securitySchemes.basicAuth).toEqual({ type: 'http', scheme: 'basic' });
		expect(securitySchemes.bearerAuth).toEqual({ type: 'http', scheme: 'bearer' });
		expect(operation.security).toEqual([{ basicAuth: [] }, { bearerAuth: [] }]);
		expect(generated.warnings.map((warning) => warning.code)).toEqual(
			expect.arrayContaining(['CURL_AUTH_CREDENTIALS_OMITTED', 'CURL_AUTH_HEADER_OMITTED']),
		);
	});

	it('supports --json, --url-query, and cookie parameters without leaking cookie values', () => {
		const parser = new CurlCommandParserService();
		const generator = new CurlOpenApiGeneratorService();

		const command = parser.parse(
			"curl -X PATCH --url 'https://example.com/search?tag=a' --url-query 'tag=b' --url-query 'نام=امیر' --json '{\"active\":true}' --cookie 'sid=secret; locale=fa'",
		);
		const generated = generator.generate(command);
		const operation = readFixtureObject(
			readFixtureObject(readFixtureObject(generated.document.paths)['/search']).patch,
		);
		const parameters =
			operation.parameters === undefined
				? []
				: readFixtureArray(operation.parameters).map(readFixtureObject);
		const requestBody = readFixtureObject(operation.requestBody);
		const jsonMediaType = readFixtureObject(
			readFixtureObject(requestBody.content)['application/json'],
		);
		const response200 = readFixtureObject(readFixtureObject(operation.responses)['200']);

		expect(parameters).toContainEqual(
			expect.objectContaining({
				name: 'tag',
				in: 'query',
				example: ['a', 'b'],
			}),
		);
		expect(parameters).toContainEqual(
			expect.objectContaining({ name: 'نام', in: 'query', example: 'امیر' }),
		);
		expect(parameters).toContainEqual(
			expect.objectContaining({
				name: 'sid',
				in: 'cookie',
				'x-schematica-value-omitted': true,
			}),
		);
		expect(parameters).toContainEqual(
			expect.objectContaining({
				name: 'locale',
				in: 'cookie',
				'x-schematica-value-omitted': true,
			}),
		);
		expect(parameters.some((parameter) => parameter.name === 'Cookie')).toBe(false);
		expect(jsonMediaType.example).toEqual({ active: true });
		expect(response200.content).toEqual({
			'application/json': { schema: { type: 'object', additionalProperties: true } },
		});
		expect(generated.warnings.map((warning) => warning.code)).toContain(
			'CURL_COOKIE_VALUES_OMITTED',
		);
	});

	it('preserves multipart file semantics and per-part content types as encoding objects', () => {
		const parser = new CurlCommandParserService();
		const generator = new CurlOpenApiGeneratorService();

		const command = parser.parse(
			'curl https://example.com/profile -F \'avatar=@/tmp/avatar.png;type=image/png\' -F \'metadata={"name":"امیر"};type=application/json\'',
		);
		const generated = generator.generate(command);
		const operation = readFixtureObject(
			readFixtureObject(readFixtureObject(generated.document.paths)['/profile']).post,
		);
		const mediaType = readFixtureObject(
			readFixtureObject(readFixtureObject(operation.requestBody).content)[
				'multipart/form-data'
			],
		);
		const schema = readFixtureObject(mediaType.schema);
		const properties = readFixtureObject(schema.properties);

		expect(properties.avatar).toEqual({ type: 'string', format: 'binary' });
		expect(properties.metadata).toEqual({ type: 'string' });
		expect(mediaType.encoding).toEqual({
			avatar: { contentType: 'image/png' },
			metadata: { contentType: 'application/json' },
		});
		expect(mediaType.example).toEqual({ avatar: '', metadata: '{"name":"امیر"}' });
		expect(generated.warnings.map((warning) => warning.code)).toContain(
			'CURL_MULTIPART_FILE_OMITTED',
		);
	});
});
