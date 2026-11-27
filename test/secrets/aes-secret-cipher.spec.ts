import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { AesSecretCipher } from '@/platform/secrets/aes-secret-cipher';
import { loadEncryptionKey } from '@/platform/secrets/load-encryption-key';

describe('AesSecretCipher', () => {
	const cipher = new AesSecretCipher(Buffer.alloc(32, 1));

	it('round-trips text, hiding it and never producing the same output twice', () => {
		const secret = 'رمز: hunter2 :with:colons';
		const first = cipher.encrypt(secret);
		expect(first).not.toContain('hunter2');
		expect(cipher.encrypt(secret)).not.toBe(first);
		expect(cipher.decrypt(first)).toBe(secret);
		expect(cipher.decrypt(cipher.encrypt(''))).toBe('');
	});

	it('refuses altered values and other keys', () => {
		const stored = cipher.encrypt('value');
		const altered = `${stored.slice(0, -4)}AAA=`;
		expect(() => cipher.decrypt(altered)).toThrow();
		expect(() => new AesSecretCipher(Buffer.alloc(32, 2)).decrypt(stored)).toThrow();
		expect(() => cipher.decrypt('plain text')).toThrow('expected format');
	});
});

describe('loadEncryptionKey', () => {
	it('generates a private key file once and reuses it', async () => {
		const directory = await mkdtemp(join(tmpdir(), 'schematica-key-'));
		const settings = { secretsEncryptionKey: '', localStateDir: directory };
		const first = loadEncryptionKey(settings);
		expect(loadEncryptionKey(settings)).toEqual(first);
		expect((await stat(join(directory, 'secrets.key'))).mode & 0o777).toBe(0o600);
		await rm(directory, { recursive: true, force: true });
	});

	it('prefers a configured key and rejects a malformed one', () => {
		const settings = { secretsEncryptionKey: 'ab'.repeat(32), localStateDir: '/nowhere' };
		expect(loadEncryptionKey(settings)).toEqual(Buffer.from('ab'.repeat(32), 'hex'));
		expect(() => loadEncryptionKey({ ...settings, secretsEncryptionKey: 'short' })).toThrow();
	});
});
