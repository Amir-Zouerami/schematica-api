import { describe, expect, it } from 'vitest';

import { OpenApiMetadataEditor } from '@/modules/api-metadata/domain/openapi-metadata-editor.service';
import { ApplicationError } from '@/shared/application/application-error';

import {
	createOpenApiDocumentFixture,
	readFixtureObject,
} from '../fixtures/openapi-document.fixture';

/** Metadata editor tests cover document-level OpenAPI data that drives generated docs and auth setup. */
describe('OpenApiMetadataEditor', () => {
	it('updates Persian info text and security schemes without dropping existing paths or schemas', () => {
		const editor = new OpenApiMetadataEditor();
		let document = editor.updateInfo(createOpenApiDocumentFixture(), {
			title: 'مستندات API',
			version: '2.0.0',
			description: 'توضیح فارسی برای مستندات',
		});
		document = editor.upsertSecurityScheme(document, {
			name: 'BearerAuth',
			rawScheme: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
		});
		document = editor.replaceGlobalSecurity(document, [{ BearerAuth: [] }]);

		const metadata = editor.readMetadata(document);
		const paths = readFixtureObject(document.paths);
		const components = readFixtureObject(document.components);
		const schemas = readFixtureObject(components.schemas);

		expect(metadata.info.title).toBe('مستندات API');
		expect(metadata.info.description).toBe('توضیح فارسی برای مستندات');
		expect(metadata.securitySchemes).toHaveLength(1);
		expect(metadata.globalSecurity).toEqual([{ BearerAuth: [] }]);
		expect(paths['/users/{id}']).not.toBeUndefined();
		expect(schemas.User).not.toBeUndefined();
	});

	it('upserts and deletes root servers without replacing sibling servers', () => {
		const editor = new OpenApiMetadataEditor();
		let document = editor.replaceServers(createOpenApiDocumentFixture(), [
			{ url: 'https://api.example.com/v1', description: 'production' },
		]);
		document = editor.upsertServer(document, {
			url: 'https://staging.example.com/v1',
			description: 'سرور تست',
			variables: { region: { default: 'eu' } },
			rawServer: { url: 'ignored', 'x-owner': 'backend' },
		});
		document = editor.upsertServer(document, {
			url: 'https://api.example.com/v1',
			description: 'سرور اصلی',
		});

		const metadata = editor.readMetadata(document);

		expect(metadata.servers.map((server) => server.url)).toEqual([
			'https://api.example.com/v1',
			'https://staging.example.com/v1',
		]);
		expect(metadata.servers[0]?.description).toBe('سرور اصلی');
		expect(metadata.servers[1]?.variables).toEqual({ region: { default: 'eu' } });
		expect(metadata.servers[1]?.rawServer['x-owner']).toBe('backend');

		const withoutProduction = editor.deleteServer(document, 'https://api.example.com/v1');

		expect(editor.readMetadata(withoutProduction).servers.map((server) => server.url)).toEqual([
			'https://staging.example.com/v1',
		]);
	});

	it('upserts tags and security schemes with Persian text and raw extensions', () => {
		const editor = new OpenApiMetadataEditor();
		let document = editor.upsertTag(createOpenApiDocumentFixture(), {
			name: 'کاربران',
			description: 'عملیات مربوط به کاربران',
			externalDocs: { description: 'راهنمای کاربران', url: 'https://docs.example.com/users' },
			rawTag: { name: 'ignored', 'x-owner': 'backend' },
		});
		document = editor.upsertSecurityScheme(document, {
			name: 'BearerAuth',
			description: 'توکن دسترسی',
			rawScheme: { type: 'http', scheme: 'bearer', 'x-persian-note': 'حفظ شود' },
		});

		const metadata = editor.readMetadata(document);

		expect(metadata.tags).toEqual([
			{
				name: 'کاربران',
				description: 'عملیات مربوط به کاربران',
				externalDocs: {
					description: 'راهنمای کاربران',
					url: 'https://docs.example.com/users',
				},
				rawTag: {
					name: 'کاربران',
					description: 'عملیات مربوط به کاربران',
					externalDocs: {
						description: 'راهنمای کاربران',
						url: 'https://docs.example.com/users',
					},
					'x-owner': 'backend',
				},
			},
		]);
		expect(metadata.securitySchemes[0]?.description).toBe('توکن دسترسی');
		expect(metadata.securitySchemes[0]?.rawScheme['x-persian-note']).toBe('حفظ شود');
	});

	it('upserts and deletes root security requirements without replacing sibling requirements', () => {
		const editor = new OpenApiMetadataEditor();
		let document = editor.replaceGlobalSecurity(createOpenApiDocumentFixture(), [
			{ ApiKeyAuth: [] },
		]);
		document = editor.upsertGlobalSecurityRequirement(document, {
			rawRequirement: { OAuth2: ['read:users'], 'x-persian-note': 'دسترسی خواندن' },
		});
		document = editor.upsertGlobalSecurityRequirement(document, {
			index: 0,
			rawRequirement: { BearerAuth: [] },
		});

		const metadata = editor.readMetadata(document);

		expect(metadata.globalSecurity).toEqual([
			{ BearerAuth: [] },
			{ OAuth2: ['read:users'], 'x-persian-note': 'دسترسی خواندن' },
		]);
		expect(metadata.globalSecurityRequirements.map((requirement) => requirement.index)).toEqual(
			[0, 1],
		);
		expect(metadata.globalSecurityRequirements[1]?.schemeNames).toEqual(['OAuth2']);
		expect(metadata.globalSecurityRequirements[1]?.rawRequirement['x-persian-note']).toBe(
			'دسترسی خواندن',
		);

		document = editor.deleteGlobalSecurityRequirement(document, 0);

		expect(editor.readMetadata(document).globalSecurity).toEqual([
			{ OAuth2: ['read:users'], 'x-persian-note': 'دسترسی خواندن' },
		]);
	});

	it('blocks referenced security-scheme deletion unless reference cleanup is explicit', () => {
		const editor = new OpenApiMetadataEditor();
		let document = editor.upsertSecurityScheme(createOpenApiDocumentFixture(), {
			name: 'BearerAuth',
			rawScheme: { type: 'http', scheme: 'bearer' },
		});
		document = editor.replaceGlobalSecurity(document, [{ BearerAuth: [] }]);
		document = editor.upsertTag(document, { name: 'Users' });
		document = editor.deleteTag(document, 'Users', false);
		document = editor.replaceGlobalSecurity(document, [{ BearerAuth: [] }]);

		expect(() => editor.deleteSecurityScheme(document, 'BearerAuth', false)).toThrow(
			ApplicationError,
		);

		const cleaned = editor.deleteSecurityScheme(document, 'BearerAuth', true);
		const metadata = editor.readMetadata(cleaned);

		expect(metadata.securitySchemes).toEqual([]);
		expect(metadata.globalSecurity).toEqual([]);
	});
});
