import type { Request } from 'express';

import { afterEach, describe, expect, it, vi } from 'vitest';

import type { LocalAuthService } from '@/platform/auth/local-auth.service';

import { RequestAuthenticatorService } from '@/platform/auth/request-authenticator.service';
import { EnvService } from '@/platform/config/env.service';

/** The platform edge decides who a caller is, so its defaults must never invent an identity. */
describe('RequestAuthenticatorService', () => {
	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it('leaves a request without credentials anonymous by default', async () => {
		const authenticator = createAuthenticator({});

		await expect(authenticator.authenticate(request({}))).resolves.toBeUndefined();
	});

	it('ignores identity headers unless development auth is explicitly enabled', async () => {
		const authenticator = createAuthenticator({ AUTH_ALLOW_DEVELOPMENT_HEADERS: 'true' });

		await expect(
			authenticator.authenticate(
				request({ 'x-schematica-user-id': '00000000-0000-4000-8000-000000000009' }),
			),
		).resolves.toBeUndefined();
	});

	it('provides a development actor only with both development settings', async () => {
		const authenticator = createAuthenticator({
			AUTH_MODE: 'development',
			AUTH_ALLOW_DEVELOPMENT_HEADERS: 'true',
		});

		await expect(authenticator.authenticate(request({}))).resolves.toMatchObject({
			source: 'development-header',
		});
	});

	it('never replaces a rejected bearer token with a development actor', async () => {
		const authenticator = createAuthenticator({
			AUTH_MODE: 'development',
			AUTH_ALLOW_DEVELOPMENT_HEADERS: 'true',
		});

		await expect(
			authenticator.authenticate(request({ authorization: 'Bearer expired-token' })),
		).resolves.toBeUndefined();
	});
});

function createAuthenticator(
	variables: Readonly<Record<string, string>>,
): RequestAuthenticatorService {
	vi.stubEnv('AUTH_MODE', undefined);
	vi.stubEnv('AUTH_ALLOW_DEVELOPMENT_HEADERS', undefined);
	for (const [name, value] of Object.entries(variables)) vi.stubEnv(name, value);

	const localAuth: Pick<LocalAuthService, 'resolveBearerToken'> = {
		resolveBearerToken: () => Promise.resolve(null),
	};
	return new RequestAuthenticatorService(new EnvService(), localAuth as LocalAuthService);
}

function request(headers: Readonly<Record<string, string>>): Request {
	const stub: Pick<Request, 'header'> = {
		header: ((name: string) => headers[name.toLowerCase()]) as Request['header'],
	};
	return stub as Request;
}
