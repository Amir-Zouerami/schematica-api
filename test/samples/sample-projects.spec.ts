import type { AddressInfo, Server } from 'node:net';

import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { AppModule } from '@/app.module';
import { AddSamplesToEmptyAccountsUseCase } from '@/modules/samples/application/use-cases/add-samples-to-empty-accounts.use-case';

const sessionSchema = z.object({ accessToken: z.string() });
const projectsSchema = z.object({
	items: z.array(z.object({ id: z.string(), etag: z.string(), name: z.string() })),
});
const docsSchema = z.object({ operationCount: z.number() });

describe('sample projects', () => {
	let app: INestApplication<Server>;
	let dataDirectory: string;
	let baseUrl: string;

	beforeAll(async () => {
		dataDirectory = await mkdtemp(join(tmpdir(), 'schematica-samples-'));
		vi.stubEnv('DATABASE_PROVIDER', 'sqlite');
		vi.stubEnv('DATABASE_URL', `file:${join(dataDirectory, 'test.sqlite')}`);
		vi.stubEnv('AUTH_MODE', 'local');
		vi.stubEnv('LOG_LEVEL', 'silent');
		vi.stubEnv('VALIDATION_POLICY', 'strict');

		const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
		app = moduleRef.createNestApplication<INestApplication<Server>>();
		await app.listen(0, '127.0.0.1');
		baseUrl = `http://127.0.0.1:${String((app.getHttpServer().address() as AddressInfo).port)}`;
	});

	afterAll(async () => {
		await app.close();
		await rm(dataDirectory, { recursive: true, force: true });
		vi.unstubAllEnvs();
	});

	async function register(email: string): Promise<string> {
		const response = await fetch(`${baseUrl}/auth/register`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ email, displayName: email, password: 'long-password-1' }),
		});
		const token = sessionSchema.parse(await response.json()).accessToken;
		administrator ??= await openRegistration(token);
		return token;
	}

	let administrator: string | undefined;

	/** Registration closes after the first account, and these tests need several. */
	async function openRegistration(token: string): Promise<string> {
		await fetch(`${baseUrl}/admin/sign-up-settings`, {
			method: 'PATCH',
			headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
			body: JSON.stringify({ password: true }),
		});
		return token;
	}

	async function read(path: string, token: string): Promise<unknown> {
		const response = await fetch(baseUrl + path, {
			headers: { authorization: `Bearer ${token}` },
		});
		return response.json();
	}

	async function projectsOf(token: string) {
		return projectsSchema.parse(await read('/projects', token)).items;
	}

	it('gives every new account its own readable copy of each sample', async () => {
		const first = await register('first@example.com');
		const second = await register('second@example.com');

		const firstProjects = await projectsOf(first);
		const secondProjects = await projectsOf(second);

		expect(firstProjects.map((project) => project.name).sort()).toEqual([
			'Scalar Galaxy (sample)',
			'Swagger Petstore (sample)',
		]);
		expect(secondProjects).toHaveLength(2);
		expect(secondProjects.map((project) => project.id)).not.toContain(firstProjects[0]?.id);

		const operationCounts = await Promise.all(
			firstProjects.map(
				async (project) =>
					docsSchema.parse(await read(`/projects/${project.id}/docs`, first))
						.operationCount,
			),
		);
		expect(operationCounts.sort((left, right) => left - right)).toEqual([10, 19]);
	});

	it('backfills only the accounts that have no project', async () => {
		const token = await register('third@example.com');
		for (const project of await projectsOf(token)) {
			await fetch(`${baseUrl}/projects/${project.id}`, {
				method: 'DELETE',
				headers: { authorization: `Bearer ${token}`, 'if-match': project.etag },
			});
		}

		const result = await app.get(AddSamplesToEmptyAccountsUseCase).execute();

		expect(result).toEqual({ accounts: 1 });
		expect(await projectsOf(token)).toHaveLength(2);
	});

	it('gives no samples while an administrator has closed the default namespace', async () => {
		const admin = administrator ?? '';
		const listed = z
			.object({
				items: z.array(
					z.object({ id: z.string(), etag: z.string(), isDefault: z.boolean() }),
				),
			})
			.parse(await read('/admin/namespaces', admin));
		const fallback = listed.items.find((namespace) => namespace.isDefault);
		await fetch(`${baseUrl}/admin/namespaces/${fallback?.id}`, {
			method: 'PATCH',
			headers: {
				'content-type': 'application/json',
				authorization: `Bearer ${admin}`,
				'if-match': fallback?.etag ?? '',
			},
			body: JSON.stringify({ openCreation: false }),
		});

		const token = await register('fourth@example.com');

		expect(await projectsOf(token)).toEqual([]);
	});
});
