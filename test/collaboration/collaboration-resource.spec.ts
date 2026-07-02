import { describe, expect, it } from 'vitest';

import { CollaborationResource } from '@/modules/collaboration/domain/collaboration-resource';

/** Collaboration resource keys must stay deterministic for Unicode OpenAPI paths and examples. */
describe('CollaborationResource', () => {
	it('builds stable keys for Persian paths, parameters, and response examples', () => {
		const resource = CollaborationResource.create({
			kind: 'api_response',
			path: '/کاربران/{شناسه}',
			method: 'get',
			statusCode: '404',
			mediaType: 'application/json',
			name: 'یافت-نشد',
			label: 'پاسخ یافت نشد',
		}).toState();

		expect(resource.method).toBe('GET');
		expect(resource.path).toBe('/کاربران/{شناسه}');
		expect(resource.name).toBe('یافت-نشد');
		expect(resource.key).toContain(encodeURIComponent('/کاربران/{شناسه}'));
		expect(resource.key).toContain(encodeURIComponent('یافت-نشد'));
	});
});
