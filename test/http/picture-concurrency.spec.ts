import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import type { ObjectStorage } from '@/platform/storage/object-storage.port';

import { OBJECT_STORAGE } from '@/platform/storage/object-storage.port';
import { parseStorageObjectKey } from '@/platform/storage/types/storage-object-key.type';

import { type HttpApp, startHttpApp, testPassword } from '../fixtures/http-app.fixture';

const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const gif = Buffer.from('GIF89a-and-some-more');

describe('two uploads of one profile picture', () => {
	let app: HttpApp;
	let token = '';
	let userId = '';

	beforeAll(async () => {
		app = await startHttpApp();
		const first = await app.call('POST', '/auth/register', '', {
			email: 'admin@example.com',
			displayName: 'Admin',
			password: testPassword,
		});
		token = String(first.body['accessToken']);
		userId = (first.body['user'] as { id: string }).id;
	});

	afterAll(() => app.close());

	const upload = (data: Buffer) =>
		app.call('PUT', '/auth/me/picture', token, { data: data.toString('base64') });

	it('answers "not found" when the stored file is gone, as after a partial restore', async () => {
		await upload(png);
		await app
			.resolve<ObjectStorage>(OBJECT_STORAGE)
			.deleteObject(parseStorageObjectKey(`pictures/${userId}`));

		expect((await app.call('GET', `/users/${userId}/picture`, token)).status).toBe(404);
	});

	it('never serve one image as the type of the other', async () => {
		const storage = app.resolve<ObjectStorage>(OBJECT_STORAGE);
		const put = storage.putObject.bind(storage);
		let other: Promise<unknown> = Promise.resolve();
		vi.spyOn(storage, 'putObject').mockImplementationOnce(async (input) => {
			const stored = await put(input);
			other = upload(gif);
			await new Promise((resolve) => setTimeout(resolve, 100));
			return stored;
		});

		await upload(png);
		await other;

		const picture = await app.download(`/users/${userId}/picture`, token);
		expect(picture.contentType).toBe(
			picture.content.subarray(0, 3).toString() === 'GIF' ? 'image/gif' : 'image/png',
		);
	});
});
