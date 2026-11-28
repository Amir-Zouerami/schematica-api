import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
	gitlabSignIn,
	type HttpApp,
	startHttpApp,
	testPassword,
} from '../fixtures/http-app.fixture';

describe('who may create their own account', () => {
	let app: HttpApp;
	let admin = '';

	beforeAll(async () => {
		app = await startHttpApp();
	});

	afterAll(() => app.close());

	const register = (email: string) =>
		app.call('POST', '/auth/register', '', {
			email,
			displayName: email,
			password: testPassword,
		});
	const options = async () => (await app.call('GET', '/auth/sign-up-options', '')).body;
	const change = (token: string, settings: Record<string, boolean>) =>
		app.call('PATCH', '/admin/sign-up-settings', token, settings);

	it('does not let GitLab create the first account, which must be the administrator', async () => {
		expect(await options()).toEqual({ password: true, firstAccount: true });
		expect((await gitlabSignIn(app, 'early')).get('error')).toContain('first account');
	});

	it('lets the first person register as administrator, then closes registration', async () => {
		const first = await register('admin@example.com');
		expect(first.status).toBe(201);
		expect((first.body['user'] as { systemRole: string }).systemRole).toBe('admin');
		admin = String(first.body['accessToken']);

		expect(await options()).toEqual({ password: false, firstAccount: false });
		expect((await register('stranger@example.com')).status).toBe(403);
	});

	it('still lets an administrator create accounts while registration is closed', async () => {
		const created = await app.call('POST', '/admin/users', admin, {
			email: 'hired@example.com',
			displayName: 'Hired',
			password: testPassword,
			systemRole: 'member',
		});

		expect(created.status).toBe(201);
	});

	it('lets only administrators read and change the settings', async () => {
		const login = await app.call('POST', '/auth/login', '', {
			email: 'hired@example.com',
			password: testPassword,
		});
		const member = String(login.body['accessToken']);

		expect((await app.call('GET', '/admin/sign-up-settings', member)).status).toBe(403);
		expect((await change(member, { password: true })).status).toBe(403);
		expect((await app.call('GET', '/admin/sign-up-settings', admin)).body).toEqual({
			password: false,
			external: true,
		});
	});

	it('opens registration when an administrator allows it, one switch at a time', async () => {
		expect((await change(admin, { password: true })).body).toEqual({
			password: true,
			external: true,
		});
		expect((await register('welcome@example.com')).status).toBe(201);
		expect(await options()).toEqual({ password: true, firstAccount: false });
	});

	it('stops new GitLab accounts when told to, without locking out existing ones', async () => {
		const before = await gitlabSignIn(app, 'regular');
		expect(before.get('token')).not.toBeNull();

		expect((await change(admin, { external: false })).body).toEqual({
			password: true,
			external: false,
		});
		expect((await gitlabSignIn(app, 'newcomer')).get('error')).toContain('administrator');
		expect((await gitlabSignIn(app, 'regular')).get('token')).not.toBeNull();
	});

	it('records the change in the audit trail', async () => {
		const trail = await app.call('GET', '/admin/audit-events?pageSize=100', admin);

		expect(JSON.stringify(trail.body)).toContain('instance.sign_up_updated');
	});
});
