import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { type HttpApp, startHttpApp, testPassword } from '../fixtures/http-app.fixture';

describe('guessing passwords', () => {
	let app: HttpApp;
	let admin = '';

	beforeAll(async () => {
		app = await startHttpApp();
		const first = await register('admin@example.com');
		admin = String(first.body['accessToken']);
		await app.call('PATCH', '/admin/sign-up-settings', admin, { password: true });
		await register('victim@example.com');
		await register('other@example.com');
	});

	afterAll(() => app.close());

	const register = (email: string) =>
		app.call('POST', '/auth/register', '', {
			email,
			displayName: email,
			password: testPassword,
		});
	const login = (email: string, password = testPassword, headers = {}) =>
		app.call('POST', '/auth/login', '', { email, password }, headers);

	it('never counts signing in correctly', async () => {
		for (let attempt = 0; attempt < 12; attempt += 1) {
			expect((await login('other@example.com')).status).toBe(201);
		}
	});

	it('stops after five wrong passwords, even for the right one, even at once', async () => {
		const guesses = await Promise.all(
			Array.from({ length: 12 }, () => login('victim@example.com', 'a-wrong-guess')),
		);
		const statuses = guesses.map((reply) => reply.status);

		expect(statuses.filter((status) => status === 401)).toHaveLength(5);
		expect(statuses.filter((status) => status === 429)).toHaveLength(7);
		const refused = await login('victim@example.com');
		expect(refused.status).toBe(429);
		expect(Number(refused.headers.get('retry-after'))).toBeGreaterThan(0);
		expect(String(refused.body['message'])).toContain('Try again in');
	});

	it('is not fooled by a made-up forwarding header', async () => {
		const spoofed = await login('victim@example.com', testPassword, {
			'x-forwarded-for': '203.0.113.9',
		});

		expect(spoofed.status).toBe(429);
	});

	it('leaves other accounts alone', async () => {
		expect((await login('other@example.com')).status).toBe(201);
	});

	it('limits changing a password with a guessed current one', async () => {
		const token = String((await login('other@example.com')).body['accessToken']);
		const change = () =>
			app.call('PATCH', '/auth/password', token, {
				currentPassword: 'a-wrong-guess',
				newPassword: 'a-brand-new-password',
			});
		const statuses = [];
		for (let attempt = 0; attempt < 6; attempt += 1) statuses.push((await change()).status);

		expect(statuses).toEqual([400, 400, 400, 400, 400, 429]);
	});

	it('limits how many accounts one address can register in an hour', async () => {
		const statuses = [];
		for (let index = 0; index < 9; index += 1) {
			statuses.push((await register(`bulk${String(index)}@example.com`)).status);
		}

		// Three were made before this test, and ten are allowed.
		expect(statuses.filter((status) => status === 201)).toHaveLength(7);
		expect(statuses.at(-1)).toBe(429);
	});
});

describe('behind a trusted reverse proxy', () => {
	let app: HttpApp;

	beforeAll(async () => {
		app = await startHttpApp({ TRUST_PROXY: '1' });
		const created = await app.call(
			'POST',
			'/auth/register',
			'',
			{ email: 'proxied@example.com', displayName: 'Proxied', password: testPassword },
			{ 'x-forwarded-for': '192.0.2.7' },
		);
		expect(created.status).toBe(201);
	});

	afterAll(() => app.close());

	it('tells the people behind it apart', async () => {
		const from = (address: string, password: string) =>
			app.call(
				'POST',
				'/auth/login',
				'',
				{ email: 'proxied@example.com', password },
				{ 'x-forwarded-for': address },
			);
		for (let attempt = 0; attempt < 5; attempt += 1) await from('203.0.113.1', 'a-wrong-guess');

		expect((await from('203.0.113.1', testPassword)).status).toBe(429);
		expect((await from('198.51.100.2', testPassword)).status).toBe(201);
	});
});
