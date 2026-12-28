import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { OutgoingMail } from '@/shared/application/types/mail-sender.interface';

import { defaultNamespaceId } from '@/shared/domain/default-namespace';

import {
	gitlabSignIn,
	type HttpApp,
	startHttpApp,
	testPassword,
} from '../fixtures/http-app.fixture';

const admin = { email: 'admin@example.com', token: '' };

async function signUp(app: HttpApp, email: string) {
	const reply = await app.call('POST', '/auth/register', '', {
		email,
		displayName: email,
		password: testPassword,
	});
	return String(reply.body['accessToken']);
}

/** An administrator, open registration and a project to invite people to. */
async function prepare(app: HttpApp) {
	admin.token = await signUp(app, admin.email);
	await app.call('PATCH', '/admin/sign-up-settings', admin.token, { password: true });
	const project = await app.call('POST', '/projects', admin.token, {
		namespaceId: defaultNamespaceId,
		name: 'Invitations',
	});
	return async (email: string) => {
		await app.call('POST', `/projects/${String(project.body['id'])}/invitations`, admin.token, {
			email,
			role: 'viewer',
		});
	};
}

const me = async (app: HttpApp, token: string) => (await app.call('GET', '/auth/me', token)).body;
const pending = async (app: HttpApp, token: string) =>
	(await app.call('GET', '/invitations/pending', token)).body['items'] as { id: string }[];
const linkToken = (mail: OutgoingMail | undefined) =>
	/\/verify-email#token=([\w-]+)/u.exec(mail?.text ?? '')?.[1] ?? '';

describe('confirming an address by email', () => {
	let app: HttpApp;
	let invite: (email: string) => Promise<void>;
	const mailbox: OutgoingMail[] = [];
	let broken = false;

	beforeAll(async () => {
		app = await startHttpApp(
			{ APP_PUBLIC_URL: 'https://docs.example.com' },
			{
				enabled: true,
				send: (mail) => {
					if (broken) return Promise.reject(new Error('mail server down'));
					mailbox.push(mail);
					return Promise.resolve();
				},
			},
		);
		invite = await prepare(app);
	});

	afterAll(() => app.close());

	const confirm = (token: string) =>
		app.call('POST', '/auth/email-verification/confirm', '', { token });

	it('trusts the first account and those an administrator or GitLab vouched for', async () => {
		const hired = await app.call('POST', '/admin/users', admin.token, {
			email: 'hired@example.com',
			displayName: 'Hired',
			password: testPassword,
			systemRole: 'member',
		});
		const gitlab = (await gitlabSignIn(app, 'colleague')).get('token') ?? '';

		expect((await me(app, admin.token))['emailVerified']).toBe(true);
		expect(hired.body['emailVerified']).toBe(true);
		expect((await me(app, gitlab))['emailVerified']).toBe(true);
		expect(mailbox).toHaveLength(0);
	});

	it('hides invitations until the person proves the address is theirs', async () => {
		await invite('invited@example.com');
		const token = await signUp(app, 'invited@example.com');
		const link = mailbox.at(-1);

		expect(link?.to).toBe('invited@example.com');
		expect(link?.text).toContain('https://docs.example.com/verify-email#token=');
		expect((await me(app, token))['emailVerified']).toBe(false);
		expect(await pending(app, token)).toEqual([]);

		expect((await confirm('not-a-real-token')).status).toBe(404);
		expect((await confirm(linkToken(link))).status).toBe(204);
		expect((await confirm(linkToken(link))).status).toBe(404);

		const [invitation] = await pending(app, token);
		const accepted = await app.call(
			'POST',
			`/invitations/${invitation?.id ?? ''}/accept`,
			token,
		);
		expect(accepted.status).toBe(201);
	});

	it('refuses an invitation accepted by guessing its id without confirming', async () => {
		await invite('guessed@example.com');
		const outsider = await signUp(app, 'guessed@example.com');
		const projects = (await app.call('GET', '/projects', admin.token)).body['items'] as {
			id: string;
			name: string;
		}[];
		const project = projects.find((entry) => entry.name === 'Invitations');
		const list = await app.call(
			'GET',
			`/projects/${project?.id ?? ''}/invitations`,
			admin.token,
		);
		const invitation = (list.body['items'] as { id: string; email: string }[]).find(
			(entry) => entry.email === 'guessed@example.com',
		);

		const accepted = await app.call(
			'POST',
			`/invitations/${invitation?.id ?? ''}/accept`,
			outsider,
		);

		expect(accepted.status).toBe(403);
	});

	it('sends a new link on request, which replaces the old one, only a few times', async () => {
		const token = await signUp(app, 'again@example.com');
		const first = linkToken(mailbox.at(-1));
		const resend = () => app.call('POST', '/auth/email-verification', token);

		expect((await resend()).status).toBe(204);
		const second = linkToken(mailbox.at(-1));
		expect(second).not.toBe(first);
		expect((await confirm(first)).status).toBe(404);
		await resend();
		await resend();
		expect((await resend()).status).toBe(429);
	});

	it('still creates the account when the mail cannot be sent', async () => {
		broken = true;
		const token = await signUp(app, 'unlucky@example.com');
		broken = false;

		expect((await me(app, token))['emailVerified']).toBe(false);
	});
});

describe('confirming an address without a mail server', () => {
	let app: HttpApp;
	let invite: (email: string) => Promise<void>;

	beforeAll(async () => {
		app = await startHttpApp();
		// This block shares the database of the one above.
		const signedIn = await app.call('POST', '/auth/login', '', {
			email: admin.email,
			password: testPassword,
		});
		admin.token = String(signedIn.body['accessToken']);
		const projects = (await app.call('GET', '/projects', admin.token)).body['items'] as {
			id: string;
			name: string;
		}[];
		const project = projects.find((entry) => entry.name === 'Invitations');
		invite = async (email) => {
			await app.call('POST', `/projects/${project?.id ?? ''}/invitations`, admin.token, {
				email,
				role: 'viewer',
			});
		};
	});

	afterAll(() => app.close());

	it('says so, and lets an administrator confirm it instead', async () => {
		await invite('local@example.com');
		const token = await signUp(app, 'local@example.com');
		const refused = await app.call('POST', '/auth/email-verification', token);
		expect(refused.status).toBe(422);
		expect(String(refused.body['message'])).toContain('administrator');

		const id = String((await me(app, token))['id']);
		const confirmed = await app.call('PATCH', `/admin/users/${id}`, admin.token, {
			emailVerified: true,
		});

		expect(confirmed.body['emailVerified']).toBe(true);
		expect(await pending(app, token)).toHaveLength(1);
	});
});
