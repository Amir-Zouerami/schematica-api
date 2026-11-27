import { describe, expect, it } from 'vitest';

import { OpenApiWebhookEditor } from '@/modules/api-webhooks/domain/openapi-webhook-editor.service';
import { ApplicationError } from '@/shared/application/application-error';

import {
	createOpenApiDocumentFixture,
	readFixtureObject,
} from '../fixtures/openapi-document.fixture';

/** Minimal OpenAPI 3.1 webhook editor coverage for top-level webhook Path Item Objects. */
describe('OpenApiWebhookEditor', () => {
	it('updates webhook metadata without losing child operations and guards destructive deletion', () => {
		const editor = new OpenApiWebhookEditor();
		const document = createOpenApiDocumentFixture();
		const withWebhook = editor.update(document, 'newPet', {
			summary: 'رویداد حیوان جدید',
			description: 'وبهوک ثبت حیوان جدید',
			parameters: [{ name: 'traceId', in: 'header', schema: { type: 'string' } }],
			servers: [{ url: 'https://hooks.example.com', 'x-note': 'فارسی' }],
		});
		const updated = editor.update(withWebhook, 'newPet', {
			description: 'توضیح به‌روزشده',
		});
		const webhooks = readFixtureObject(updated.webhooks);
		const webhook = readFixtureObject(webhooks.newPet);

		expect(webhook.summary).toBe('رویداد حیوان جدید');
		expect(webhook.description).toBe('توضیح به‌روزشده');
		expect(webhook.parameters).toEqual([
			{ name: 'traceId', in: 'header', schema: { type: 'string' } },
		]);
		expect(webhook.servers).toEqual([{ url: 'https://hooks.example.com', 'x-note': 'فارسی' }]);

		const withOperation = {
			...updated,
			webhooks: {
				...webhooks,
				newPet: {
					...webhook,
					post: { responses: { '200': { description: 'accepted' } } },
				},
			},
		};
		expect(editor.list(withOperation)[0]?.operationMethods).toEqual(['post']);
		expect(() => editor.delete(withOperation, 'newPet', false)).toThrow(ApplicationError);

		const deleted = editor.delete(withOperation, 'newPet', true);
		expect(deleted.webhooks).toBeUndefined();
	});
});
