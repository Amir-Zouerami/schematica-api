import { describe, expect, it } from 'vitest';

import { OpenApiComponentExampleEditor } from '@/modules/api-components/domain/openapi-component-example-editor.service';
import { OpenApiComponentSchemaEditor } from '@/modules/api-components/domain/openapi-component-schema-editor.service';

import { createOpenApiDocumentFixture } from '../fixtures/openapi-document.fixture';

/** Component schema editor tests make sure reusable schemas are edited without dropping existing schemas. */
describe('OpenApiComponentSchemaEditor', () => {
	it('upserts schemas while preserving existing component schemas', () => {
		const editor = new OpenApiComponentSchemaEditor();
		const document = editor.upsertSchema(createOpenApiDocumentFixture(), {
			name: 'ErrorResponse',
			type: 'object',
			description: 'Shared error payload',
			properties: {
				code: { type: 'string' },
				message: { type: 'string' },
			},
			requiredPropertyNames: ['code'],
		});

		const schemas = editor.listSchemas(document);

		expect(schemas.map((schema) => schema.name).sort()).toEqual(['ErrorResponse', 'User']);
		expect(editor.getSchema(document, 'ErrorResponse')).toMatchObject({
			name: 'ErrorResponse',
			type: 'object',
			propertyNames: ['code', 'message'],
			requiredPropertyNames: ['code'],
		});
	});

	it('deletes one schema without deleting the components object when sibling schemas exist', () => {
		const editor = new OpenApiComponentSchemaEditor();
		let document = editor.upsertSchema(createOpenApiDocumentFixture(), {
			name: 'Problem',
			rawSchema: { type: 'object', properties: { title: { type: 'string' } } },
		});
		document = editor.deleteSchema(document, 'Problem');

		expect(editor.getSchema(document, 'Problem')).toBeNull();
		expect(editor.getSchema(document, 'User')).not.toBeNull();
	});

	it('edits component schema properties without dropping Persian schema text or siblings', () => {
		const editor = new OpenApiComponentSchemaEditor();
		let document = editor.upsertSchema(createOpenApiDocumentFixture(), {
			name: 'Profile',
			rawSchema: {
				type: 'object',
				description: 'پروفایل کاربر',
				properties: {
					id: { type: 'string' },
				},
				required: ['id'],
			},
		});

		document = editor.upsertProperty(document, {
			schemaName: 'Profile',
			propertyName: 'displayName',
			rawSchema: { type: 'string', description: 'نام نمایشی' },
			required: true,
		});
		document = editor.deleteProperty(document, 'Profile', 'id');

		const schema = editor.getSchema(document, 'Profile');

		expect(schema?.description).toBe('پروفایل کاربر');
		expect(schema?.propertyNames).toEqual(['displayName']);
		expect(schema?.requiredPropertyNames).toEqual(['displayName']);
		expect(schema?.properties).toEqual([
			expect.objectContaining({
				name: 'displayName',
				description: 'نام نمایشی',
				required: true,
			}),
		]);
	});
});

/** Component example tests protect reusable examples independently from schemas. */
describe('OpenApiComponentExampleEditor', () => {
	it('upserts reusable examples with Persian text and raw extensions', () => {
		const editor = new OpenApiComponentExampleEditor();
		let document = editor.upsertExample(createOpenApiDocumentFixture(), {
			name: 'CreatedUser',
			rawExample: {
				summary: 'نمونه کاربر ساخته شده',
				value: { id: 'usr_1', name: 'سارا' },
				'x-origin': 'fixture',
			},
		});
		document = editor.upsertExample(document, {
			name: 'DeletedUser',
			value: { id: 'usr_2', deleted: true },
		});
		document = editor.deleteExample(document, 'DeletedUser');

		const examples = editor.listExamples(document);
		const example = editor.getExample(document, 'CreatedUser');

		expect(examples.map((item) => item.name)).toEqual(['CreatedUser']);
		expect(example?.summary).toBe('نمونه کاربر ساخته شده');
		expect(example?.value).toEqual({ id: 'usr_1', name: 'سارا' });
		expect(example?.rawExample['x-origin']).toBe('fixture');
	});
});
