import { describe, expect, it } from 'vitest';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { OpenApiOperationEditor } from '@/modules/api-operations/domain/openapi-operation-editor.service';
import { parseApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';

const document: OpenApiJsonObject = {
	openapi: '3.1.0',
	info: { title: 'Search', version: '1' },
	paths: {},
};

describe('QUERY operations', () => {
	const editor = new OpenApiOperationEditor();

	it('is accepted as a method', () => {
		expect(parseApiOperationMethod('QUERY')).toBe('query');
	});

	it('is created, listed and moved like any other operation', () => {
		const created = editor.create(document, {
			path: '/search',
			method: 'query',
			rawOperation: { summary: 'Search', responses: { '200': { description: 'OK' } } },
		});
		expect(editor.get(created, '/search', 'query')?.summary).toBe('Search');

		const moved = editor.move(created, '/search', 'query', '/find', 'post');
		expect(editor.get(moved, '/search', 'query')).toBeNull();
		expect(editor.get(moved, '/find', 'post')?.summary).toBe('Search');
	});
});
