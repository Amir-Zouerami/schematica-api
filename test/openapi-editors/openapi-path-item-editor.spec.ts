import { describe, expect, it } from 'vitest';

import { OpenApiPathItemEditor } from '@/modules/api-paths/domain/openapi-path-item-editor.service';
import { ApplicationError } from '@/shared/application/application-error';

import {
	createOpenApiDocumentFixture,
	readFixtureObject,
} from '../fixtures/openapi-document.fixture';

/** Minimal path-item coverage for shared path metadata editor behavior. */
describe('OpenApiPathItemEditor', () => {
	it('updates shared path metadata without losing operations and guards destructive path deletion', () => {
		const editor = new OpenApiPathItemEditor();
		const document = createOpenApiDocumentFixture();
		const updated = editor.update(document, '/users/{id}', {
			description: 'شناسه کاربر در همه عملیات این مسیر استفاده می‌شود',
			parameters: [
				{ name: 'userId', in: 'path', required: true, schema: { type: 'string' } },
			],
		});
		const paths = readFixtureObject(updated.paths);
		const pathItem = readFixtureObject(paths['/users/{id}']);

		expect(pathItem.description).toBe('شناسه کاربر در همه عملیات این مسیر استفاده می‌شود');
		expect(pathItem.parameters).toEqual([
			{ name: 'userId', in: 'path', required: true, schema: { type: 'string' } },
		]);
		expect(readFixtureObject(pathItem.get).operationId).toBe('getUser');
		expect(() => editor.delete(updated, '/users/{id}', false)).toThrow(ApplicationError);
	});
});
