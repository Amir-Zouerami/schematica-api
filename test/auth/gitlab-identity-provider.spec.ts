import type { AddressInfo } from 'node:net';

import { createServer, type Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { EnvService } from '@/platform/config/env.service';

import { GitLabIdentityProvider } from '@/platform/auth/external/gitlab-identity-provider';

/**
 * A GitLab under a relative path, answering `/oauth/token` and `/api/v4/user` the way its own API
 * does. The code given at sign-in picks who it says the person is.
 */
const people: Record<string, Record<string, unknown> | string> = {
	sara: {
		id: 7,
		username: 'sara',
		name: 'سارا کاظمی',
		email: 'sara@example.com',
		confirmed_at: '2026-01-02T03:04:05.000Z',
	},
	unconfirmed: { id: 8, username: 'new', email: 'ceo@example.com', confirmed_at: null },
	long: { id: 9, username: 'long', name: 'x'.repeat(255), email: 'long@example.com' },
	garbled: '<html>Be right back</html>',
};

describe('signing in with GitLab', () => {
	let server: Server;
	let provider: GitLabIdentityProvider;
	const tokenRequests: URLSearchParams[] = [];

	beforeAll(async () => {
		server = createServer((request, response) => {
			let body = '';
			request.on('data', (chunk: Buffer) => (body += chunk.toString()));
			request.on('end', () => {
				if (request.url === '/gitlab/oauth/token') {
					const sent = new URLSearchParams(body);
					tokenRequests.push(sent);
					response.setHeader('content-type', 'application/json');
					response.end(JSON.stringify({ access_token: sent.get('code') }));
					return;
				}
				const who = request.headers.authorization?.replace('Bearer ', '') ?? '';
				const person = request.url === '/gitlab/api/v4/user' ? people[who] : undefined;
				response.statusCode = person === undefined ? 401 : 200;
				response.setHeader('content-type', 'application/json');
				response.end(typeof person === 'string' ? person : JSON.stringify(person ?? {}));
			});
		});
		await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
		const env: Pick<
			EnvService,
			'gitlabBaseUrl' | 'gitlabCallbackUrl' | 'gitlabClientId' | 'gitlabClientSecret'
		> = {
			gitlabBaseUrl: `http://127.0.0.1:${String((server.address() as AddressInfo).port)}/gitlab`,
			gitlabCallbackUrl: 'https://docs.example.com/api/v3/auth/gitlab/callback',
			gitlabClientId: 'app-id',
			gitlabClientSecret: 'app-secret',
		};
		provider = new GitLabIdentityProvider(env as EnvService);
	});

	afterAll(() => {
		server.close();
	});

	it('exchanges the code and reads who signed in', async () => {
		await expect(provider.fetchProfile('sara')).resolves.toEqual({
			subject: '7',
			email: 'sara@example.com',
			displayName: 'سارا کاظمی',
		});
		expect(Object.fromEntries(tokenRequests[0] ?? [])).toEqual({
			client_id: 'app-id',
			client_secret: 'app-secret',
			code: 'sara',
			grant_type: 'authorization_code',
			redirect_uri: 'https://docs.example.com/api/v3/auth/gitlab/callback',
		});
	});

	// The account would count as confirmed here, and receive invitations sent to that address.
	it('refuses an address GitLab itself has not confirmed', async () => {
		await expect(provider.fetchProfile('unconfirmed')).rejects.toMatchObject({
			code: 'UNAUTHORIZED',
			message: 'Confirm your email address in GitLab, then sign in again.',
		});
	});

	it('shortens a name longer than an account can hold', async () => {
		const { displayName } = await provider.fetchProfile('long');
		expect(displayName).toBe('x'.repeat(120));
	});

	it.each(['garbled', 'nobody'])('says so when GitLab answers badly (%s)', async (code) => {
		await expect(provider.fetchProfile(code)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
	});
});
