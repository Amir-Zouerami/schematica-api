import type { NestExpressApplication } from '@nestjs/platform-express';
import type { AddressInfo } from 'node:net';

import { Test } from '@nestjs/testing';
import { vi } from 'vitest';

import type { ExternalIdentityProvider } from '@/platform/auth/external/external-identity-provider';
import type { ApplicationLogger } from '@/platform/logger/types/application-logger.interface';
import type { MailSender } from '@/shared/application/types/mail-sender.interface';

import { AppModule } from '@/app.module';
import { EXTERNAL_IDENTITY_PROVIDER } from '@/platform/auth/external/external-identity-provider';
import { EnvService } from '@/platform/config/env.service';
import { FrontendAssetsService } from '@/platform/frontend/frontend-assets.service';
import { registerFrontendAssets } from '@/platform/frontend/register-frontend-assets';
import { configureHttpApplication } from '@/platform/http/configure-http-application';
import { APPLICATION_LOGGER } from '@/platform/logger/application-logger.token';
import { MAIL_SENDER } from '@/shared/application/tokens/mail-sender.token';

export interface Reply {
	readonly status: number;
	readonly body: Record<string, unknown>;
	readonly etag: string;
	readonly headers: Headers;
}

export interface HttpApp {
	call(
		method: string,
		path: string,
		token: string,
		body?: unknown,
		headers?: Record<string, string>,
	): Promise<Reply>;
	download(path: string, token: string): Promise<{ contentType: string; content: Buffer }>;
	/** One of the application's providers, for checking what was stored. */
	resolve<T>(token: symbol): T;
	close(): Promise<void>;
}

export const testPassword = 'a-long-password';

/** A GitLab that confirms whoever the code names. */
const gitlab: ExternalIdentityProvider = {
	name: 'gitlab',
	enabled: true,
	authorizationUrl: (state) => `https://gitlab.example/authorize?state=${state}`,
	fetchProfile: async (code) => ({
		subject: code,
		email: `${code}@example.com`,
		displayName: `GitLab ${code}`,
	}),
};

/** The whole application listening on a free port, over the isolated test database. */
export async function startHttpApp(
	environment: Readonly<Record<string, string>> = {},
	mail?: MailSender,
): Promise<HttpApp> {
	for (const [name, value] of Object.entries(environment)) vi.stubEnv(name, value);
	vi.stubEnv('AUTH_MODE', 'local');
	vi.stubEnv('AUTH_ALLOW_DEVELOPMENT_HEADERS', 'false');
	vi.stubEnv('LOG_LEVEL', 'silent');
	const builder = Test.createTestingModule({ imports: [AppModule] })
		.overrideProvider(EXTERNAL_IDENTITY_PROVIDER)
		.useValue(gitlab);
	if (mail !== undefined) builder.overrideProvider(MAIL_SENDER).useValue(mail);
	const moduleRef = await builder.compile();
	const app = moduleRef.createNestApplication<NestExpressApplication>();
	configureHttpApplication(app, app.get(EnvService));
	registerFrontendAssets(
		app,
		app.get(EnvService),
		app.get(FrontendAssetsService),
		app.get<ApplicationLogger>(APPLICATION_LOGGER, { strict: false }),
	);
	await app.listen(0, '127.0.0.1');
	const baseUrl = `http://127.0.0.1:${String((app.getHttpServer().address() as AddressInfo).port)}`;

	return {
		resolve: (token) => app.get(token, { strict: false }),
		async download(path, token) {
			const response = await fetch(baseUrl + path, {
				headers: { authorization: `Bearer ${token}` },
			});
			return {
				contentType: response.headers.get('content-type') ?? '',
				content: Buffer.from(await response.arrayBuffer()),
			};
		},
		async call(method, path, token, body, headers = {}) {
			const response = await fetch(baseUrl + path, {
				method,
				headers: {
					'content-type': 'application/json',
					...(token === '' ? {} : { authorization: `Bearer ${token}` }),
					...headers,
				},
				redirect: 'manual',
				...(body === undefined ? {} : { body: JSON.stringify(body) }),
			});
			const text = await response.text();
			const json = response.headers.get('content-type')?.includes('json') === true;
			return {
				status: response.status,
				body: (json ? JSON.parse(text) : {}) as Record<string, unknown>,
				etag: response.headers.get('etag') ?? '',
				headers: response.headers,
			};
		},
		async close() {
			await app.close();
			vi.unstubAllEnvs();
		},
	};
}

/** Signs in through the GitLab stand-in and returns what the browser would be sent back. */
export async function gitlabSignIn(app: HttpApp, code: string): Promise<URLSearchParams> {
	const start = await app.call('GET', '/auth/gitlab', '');
	const cookie = start.headers.get('set-cookie')?.split(';')[0] ?? '';
	const state = new URL(start.headers.get('location') ?? '').searchParams.get('state') ?? '';
	const reply = await app.call(
		'GET',
		`/auth/gitlab/callback?code=${code}&state=${state}`,
		'',
		undefined,
		{ cookie },
	);
	return new URLSearchParams(reply.headers.get('location')?.split('#')[1]);
}
