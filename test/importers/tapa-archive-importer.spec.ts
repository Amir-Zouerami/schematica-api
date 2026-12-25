import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { CollectionOpenApiGeneratorService } from '@/modules/imports/infrastructure/importers/collection/collection-openapi-generator.service';
import { TapaArchiveParserService } from '@/modules/imports/infrastructure/importers/tapa/tapa-archive-parser.service';

import { readFixtureArray, readFixtureObject } from '../fixtures/openapi-document.fixture';
import { tapaArchive } from '../fixtures/tapa-archive.fixture';

const parse = (archive: object = tapaArchive()) =>
	new TapaArchiveParserService().parse(JSON.stringify(archive));
const generate = (archive: object = tapaArchive()) =>
	new CollectionOpenApiGeneratorService().generate(parse(archive));

const operation = (path: string, method: string) =>
	readFixtureObject(readFixtureObject(readFixtureObject(generate().paths)[path])[method]);

describe('reading a TAPA archive', () => {
	it('turns folders into tags, nested ones joined into one', () => {
		expect(operation('/pets', 'get').tags).toEqual(['Pets']);
		expect(operation('/admin/pets', 'delete').tags).toEqual(['Pets / Admin']);
		expect(operation('/login', 'post').tags).toBeUndefined();
	});

	it('writes a QUERY request as an OpenAPI 3.2 operation, and 3.1 when there is none', () => {
		const document = generate();
		expect(document.openapi).toBe('3.2.0');
		expect(operation('/search', 'query').summary).toBe('Search with QUERY');

		const archive = tapaArchive();
		archive.requests = (archive.requests as { method: string }[]).filter(
			(request) => request.method !== 'QUERY',
		);
		expect(generate(archive).openapi).toBe('3.1.0');
	});

	it('declares the tags it uses, so the document does not trip over its own tags', () => {
		expect(generate().tags).toEqual([
			{ name: 'Pets', description: 'Looking after the animals.' },
			{ name: 'Pets / Admin' },
		]);
	});

	it('takes the media type a request declares, whatever the format says', () => {
		const archive = tapaArchive();
		const requests = archive.requests as Record<string, unknown>[];
		const create = requests.find((entry) => entry.id === 'r-create');
		if (create === undefined) throw new Error('fixture');
		create.headers = [
			{
				id: 'h',
				key: 'Content-Type',
				value: 'application/vnd.api+json; charset=utf-8',
				enabled: true,
			},
		];

		const content = readFixtureObject(
			readFixtureObject(
				readFixtureObject(
					readFixtureObject(readFixtureObject(generate(archive).paths)['/pets']).post,
				).requestBody,
			).content,
		);

		expect(Object.keys(content)).toEqual(['application/vnd.api+json']);
	});

	it('keeps what TAPA says about the collection, a folder, a request and a parameter', () => {
		const document = generate();
		expect(readFixtureObject(document.info).description).toBe('Everything the shop sells.');
		expect(document.tags).toContainEqual({
			name: 'Pets',
			description: 'Looking after the animals.',
		});
		expect(operation('/pets', 'get').description).toBe(
			'Every pet that is **available** or sold.',
		);
		const params = readFixtureArray(operation('/pets', 'get').parameters).map(
			readFixtureObject,
		);
		expect(params.find((p) => p.name === 'status')?.description).toBe('Filter by status');
		expect(params.find((p) => p.name === 'limit')?.description).toBeUndefined();
	});

	it('reads the base address as a server instead of part of every path', () => {
		const document = generate();
		expect(document.servers).toEqual([
			{ url: 'https://api.petshop.example/v2' },
			{ url: 'https://staging.petshop.example' },
			{ url: 'https://auth.petshop.example' },
		]);
		expect(Object.keys(readFixtureObject(document.paths))).toContain('/pets/{petId}');
	});

	it('reads query, path, header and cookie values, leaving out disabled and secret ones', () => {
		const list = readFixtureArray(operation('/pets', 'get').parameters).map(readFixtureObject);
		expect(list.filter((p) => p.in === 'query').map((p) => p.name)).toEqual([
			'limit',
			'status',
		]);
		expect(list.find((p) => p.name === 'X-Trace')).toMatchObject({
			in: 'header',
			example: 'abc',
		});
		expect(list.find((p) => p.name === 'Accept')).toBeUndefined();

		const get = readFixtureArray(operation('/pets/{petId}', 'get').parameters).map(
			readFixtureObject,
		);
		expect(get.find((p) => p.name === 'petId')).toMatchObject({ in: 'path', example: '42' });
		const secret = get.find((p) => p.name === 'X-Secret');
		expect(secret).toMatchObject({ in: 'header', 'x-schematica-value-omitted': true });
		// A value TAPA redacted on export is a value that is not there.
		expect(get.find((p) => p.name === 'X-Api-Key')).toMatchObject({
			'x-schematica-value-omitted': true,
		});
		expect(JSON.stringify(generate())).not.toContain('REDACTED');
		expect(JSON.stringify(generate())).not.toContain('hunter2');
	});

	it('reads each kind of body', () => {
		const content = (path: string, method: string, mediaType: string) =>
			readFixtureObject(
				readFixtureObject(readFixtureObject(operation(path, method).requestBody).content)[
					mediaType
				],
			);

		expect(content('/pets', 'post', 'application/json').example).toEqual({
			name: 'Rex',
			tags: ['good'],
		});
		expect(content('/login', 'post', 'application/x-www-form-urlencoded').example).toEqual({
			user: 'me',
			password: 'pw',
		});
		const upload = content('/photos', 'post', 'multipart/form-data');
		expect(readFixtureObject(readFixtureObject(upload.schema).properties).photo).toEqual({
			type: 'string',
			format: 'binary',
		});
		expect(content('/graphql', 'post', 'application/json').example).toEqual({
			query: '{ pets { id } }',
			variables: { first: 3 },
		});
	});

	it('reads the authentication a request inherits from its folder or collection', () => {
		expect(operation('/pets', 'get').security).toEqual([{ bearerAuth: [] }]);
		expect(operation('/admin/pets', 'delete').security).toEqual([{ basicAuth: [] }]);
		expect(operation('/login', 'post').security).toBeUndefined();
		const schemes = readFixtureObject(readFixtureObject(generate().components).securitySchemes);
		expect(Object.keys(schemes).sort()).toEqual(['basicAuth', 'bearerAuth']);
	});

	it('keeps saved examples under their status code', () => {
		const responses = readFixtureObject(operation('/pets/{petId}', 'get').responses);
		expect(Object.keys(responses).sort()).toEqual(['200', '404']);
		const found = readFixtureObject(
			readFixtureObject(readFixtureObject(responses['200']).content)['application/json'],
		);
		expect(readFixtureObject(readFixtureObject(found.examples).found).value).toEqual({
			id: 42,
			name: 'Rex',
		});
	});

	it('brings the environments and the collection variables, without secret values', () => {
		expect(parse().environments).toEqual([
			{
				name: 'Staging',
				variables: [
					{
						key: 'baseUrl',
						value: 'https://staging.petshop.example',
						enabled: true,
						secret: false,
						description: null,
					},
					{ key: 'apiKey', value: '', enabled: true, secret: true, description: null },
					{
						key: 'sessionToken',
						value: '',
						enabled: true,
						secret: true,
						description: null,
					},
				],
			},
			{
				name: 'Pet Shop variables',
				variables: [
					{
						key: 'baseUrl',
						value: 'https://api.petshop.example/v2',
						enabled: true,
						secret: false,
						description: null,
					},
					{ key: 'limit', value: '10', enabled: true, secret: false, description: null },
				],
			},
		]);
	});

	it('says what it could not bring, and nothing it did', () => {
		const codes = parse().warnings.map((warning) => warning.code);

		expect(codes).toContain('TAPA_METHOD_UNSUPPORTED');
		expect(codes).toContain('TAPA_DUPLICATE_OPERATION');
		expect(codes).toContain('TAPA_SCRIPTS_NOT_IMPORTED');
		expect(codes).toContain('TAPA_SHARED_HEADERS_NOT_IMPORTED');
		expect(codes).toContain('TAPA_MULTIPART_FILE_OMITTED');
		expect(codes).toContain('TAPA_VARIABLE_NAME_SKIPPED');
		const skipped = parse().warnings.find(
			(warning) => warning.code === 'TAPA_METHOD_UNSUPPORTED',
		);
		expect(skipped?.message).toContain('Open a tunnel');
	});

	it('refuses a file that is not a TAPA archive, and says how to get one', () => {
		expect(() => parse({ info: { name: 'Postman' }, item: [] })).toThrow(
			/does not look like a TAPA archive.*Export → TAPA archive/su,
		);
		expect(() => new TapaArchiveParserService().parse('not json')).toThrow(
			'TAPA archive content must be valid JSON.',
		);
	});

	it('names an archive from a newer TAPA as one that was not tested', () => {
		const warnings = parse({ ...tapaArchive(), version: '2.0' }).warnings.map((w) => w.code);
		expect(warnings).toContain('TAPA_VERSION_UNKNOWN');
	});

	it('puts several collections in one document, each under its own tags', () => {
		const archive = tapaArchive();
		const second = {
			...(archive.collections as object[])[0],
			id: 'c2',
			name: 'Shop',
			position: 1,
			variables: [],
		};
		const merged = {
			...archive,
			collections: [...(archive.collections as object[]), second],
			requests: [
				...(archive.requests as object[]),
				{
					...(archive.requests as object[])[0],
					id: 'r-other',
					collectionId: 'c2',
					url: '/orders',
					folderId: undefined,
				},
			],
		};

		const document = generate(merged);
		expect(
			readFixtureObject(readFixtureObject(readFixtureObject(document.paths)['/orders']).get)
				.tags,
		).toEqual(['Shop']);
		expect(document.info).toMatchObject({ title: 'Pet Shop, Shop' });
	});
});

/**
 * A file written by TAPA itself (a Postman collection imported into TAPA, then Export → TAPA
 * archive), so the importer is held to what TAPA really writes: form bodies in `formData`, an empty
 * auth type on a folder, `***REDACTED***` where a value was withheld.
 */
describe('reading an archive TAPA really wrote', () => {
	const real = JSON.parse(readFileSync('test/fixtures/real-tapa-export.json', 'utf8')) as object;
	const document = generate(real);
	const op = (path: string, method: string) =>
		readFixtureObject(readFixtureObject(readFixtureObject(document.paths)[path])[method]);

	it('finds every request, in its folder', () => {
		expect(Object.keys(readFixtureObject(document.paths)).sort()).toEqual([
			'/files',
			'/login',
			'/orders',
			'/orders/{id}',
		]);
		expect(op('/orders', 'post').tags).toEqual(['Orders']);
	});

	it('reads a form body from formData, leaving out the password TAPA withheld', () => {
		const form = readFixtureObject(
			readFixtureObject(readFixtureObject(op('/login', 'post').requestBody).content)[
				'application/x-www-form-urlencoded'
			],
		);
		expect(form.example).toEqual({ user: 'me', password: '' });
	});

	it('gives every request the bearer auth of the collection through a folder that sets none', () => {
		expect(op('/orders', 'post').security).toEqual([{ bearerAuth: [] }]);
		expect(op('/orders/{id}', 'get').security).toEqual([{ bearerAuth: [] }]);
	});

	it('reads the servers of the collection and of the environment, and the redacted token as a secret', () => {
		expect(document.servers).toEqual([
			{ url: 'https://api.shop.example/v1' },
			{ url: 'https://prod.shop.example' },
		]);
		const parsed = parse(real);
		const prod = parsed.environments?.find((environment) => environment.name === 'Prod');
		expect(prod?.variables).toContainEqual(
			expect.objectContaining({ key: 'apiToken', value: '', secret: true }),
		);
		expect(JSON.stringify(parsed)).not.toContain('REDACTED');
	});

	it('does not count a query twice when TAPA wrote it in the address and in its rows', () => {
		const get = readFixtureArray(op('/orders/{id}', 'get').parameters).map(readFixtureObject);
		expect(get.find((p) => p.name === 'expand')).toMatchObject({
			example: 'items',
			schema: { type: 'string' },
		});
	});

	it('keeps the example it was saved with', () => {
		const responses = readFixtureObject(op('/orders/{id}', 'get').responses);
		expect(Object.keys(responses)).toContain('200');
	});
});

describe('names in other scripts', () => {
	it('keeps a Persian collection, folder, request and path parameter whole', () => {
		const archive = {
			version: '1.0',
			collections: [{ id: 'c', name: 'فروشگاه', position: 0 }],
			folders: [{ id: 'f', collectionId: 'c', name: 'حیوانات', position: 0 }],
			requests: [
				{
					id: 'r',
					collectionId: 'c',
					folderId: 'f',
					name: 'دریافت حیوان',
					method: 'GET',
					url: '{{baseUrl}}/pets/:شناسه',
					pathParams: [{ key: 'شناسه', value: '۷', enabled: true }],
					position: 0,
				},
			],
		};
		const document = generate(archive);
		const get = readFixtureObject(
			readFixtureObject(readFixtureObject(document.paths)['/pets/{شناسه}']).get,
		);

		expect(get.summary).toBe('دریافت حیوان');
		expect(get.tags).toEqual(['حیوانات']);
		expect(readFixtureArray(get.parameters).map(readFixtureObject)[0]).toMatchObject({
			name: 'شناسه',
			in: 'path',
			example: '۷',
		});
	});
});
