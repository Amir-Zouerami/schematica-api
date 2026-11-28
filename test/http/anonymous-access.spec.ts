import type { AddressInfo, Server } from 'node:net';

import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { AppModule } from '@/app.module';

/** The only routes a caller may reach without a credential. Adding one is a deliberate decision. */
const publicRoutes = [
	'GET /health',
	// Browser redirects, left out of the generated document.
	'GET /auth/gitlab',
	'GET /auth/gitlab/callback',
	'GET /system/info',
	'POST /auth/login',
	'POST /auth/logout',
	'POST /auth/register',
	'GET /auth/sign-up-options',
];

const httpMethods = ['get', 'post', 'put', 'patch', 'delete'] as const;
const placeholderId = '00000000-0000-4000-8000-0000000000ff';

describe('anonymous access', () => {
	let app: INestApplication<Server>;
	let dataDirectory: string;
	let baseUrl: string;

	beforeAll(async () => {
		dataDirectory = await mkdtemp(join(tmpdir(), 'schematica-anonymous-'));
		vi.stubEnv('DATABASE_PROVIDER', 'sqlite');
		vi.stubEnv('DATABASE_URL', `file:${join(dataDirectory, 'test.sqlite')}`);
		vi.stubEnv('AUTH_MODE', 'local');
		vi.stubEnv('AUTH_ALLOW_DEVELOPMENT_HEADERS', 'false');
		vi.stubEnv('LOG_LEVEL', 'silent');

		const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
		app = moduleRef.createNestApplication<INestApplication<Server>>();
		app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
		await app.listen(0, '127.0.0.1');
		baseUrl = `http://127.0.0.1:${String((app.getHttpServer().address() as AddressInfo).port)}`;
	});

	afterAll(async () => {
		await app.close();
		await rm(dataDirectory, { recursive: true, force: true });
		vi.unstubAllEnvs();
	});

	it('rejects every other route before looking at its input', async () => {
		const document = SwaggerModule.createDocument(app, new DocumentBuilder().build());
		const routes = Object.entries(document.paths).flatMap(([path, item]) =>
			httpMethods
				.filter((method) => item[method] !== undefined)
				.map((method) => `${method.toUpperCase()} ${path}`),
		);
		// Catch-all mock routes are not part of the generated document.
		routes.push('GET /projects/{projectId}/mock', 'POST /projects/{projectId}/mock/anything');

		const reachable: string[] = [];
		for (const route of routes) {
			if (publicRoutes.includes(route)) continue;
			const [method = '', path = ''] = route.split(' ');
			const response = await fetch(baseUrl + path.replace(/\{[^}]+\}/gu, placeholderId), {
				method,
				headers: { 'content-type': 'application/json' },
				...(method === 'GET' ? {} : { body: '{}' }),
			});
			if (response.status !== 401) reachable.push(`${String(response.status)} ${route}`);
		}

		expect(routes.length).toBeGreaterThan(150);
		expect(reachable).toEqual([]);
	});

	it('keeps health and system information public', async () => {
		for (const path of ['/health', '/system/info']) {
			await expect(fetch(baseUrl + path)).resolves.toMatchObject({ status: 200 });
		}
	});
});
