import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { type HttpApp, startHttpApp } from '../fixtures/http-app.fixture';

describe('returning from GitLab', () => {
	let app: HttpApp;

	beforeAll(async () => {
		app = await startHttpApp();
	});

	afterAll(() => app.close());

	/** What the browser is sent on to, after GitLab redirects it back with `query`. */
	async function returnWith(query: string, state?: string) {
		const start = await app.call('GET', '/auth/gitlab', '');
		const cookie = start.headers.get('set-cookie')?.split(';')[0] ?? '';
		const issued = new URL(start.headers.get('location') ?? '').searchParams.get('state') ?? '';
		const reply = await app.call(
			'GET',
			`/auth/gitlab/callback?${query}&state=${state ?? issued}`,
			'',
			undefined,
			{ cookie },
		);
		return new URLSearchParams(reply.headers.get('location')?.split('#')[1]).get('error');
	}

	// RFC 6749 §4.1.2.1: a refusal comes back as `error`, with no code.
	it('says the person cancelled when they refused access', async () => {
		expect(await returnWith('error=access_denied')).toBe('GitLab sign-in was cancelled.');
	});

	it('says GitLab did not finish for any other refusal', async () => {
		expect(await returnWith('error=invalid_scope')).toBe(
			'GitLab did not complete the sign-in.',
		);
	});

	it('still calls a mismatched state an expired attempt', async () => {
		expect(await returnWith('error=access_denied', 'forged')).toBe(
			'The sign-in attempt expired. Please try again.',
		);
	});
});
