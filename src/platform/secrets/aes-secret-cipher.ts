import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

import type { SecretCipher } from '@/shared/application/types/secret-cipher.interface';

const algorithm = 'aes-256-gcm';
const prefix = 'enc:v1:';

/** AES-256-GCM with a fresh nonce for every value, so equal secrets do not look equal. */
export class AesSecretCipher implements SecretCipher {
	constructor(private readonly key: Buffer) {
		if (key.length !== 32) throw new Error('The secrets encryption key must be 32 bytes.');
	}

	encrypt(plainText: string): string {
		const nonce = randomBytes(12);
		const cipher = createCipheriv(algorithm, this.key, nonce);
		const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
		const parts = [nonce, cipher.getAuthTag(), encrypted];
		return prefix + parts.map((part) => part.toString('base64')).join(':');
	}

	decrypt(stored: string): string {
		const [nonce, tag, encrypted] = stored.startsWith(prefix)
			? stored.slice(prefix.length).split(':')
			: [];
		if (nonce === undefined || tag === undefined || encrypted === undefined) {
			throw new Error('A stored secret is not in the expected format.');
		}
		const decipher = createDecipheriv(algorithm, this.key, Buffer.from(nonce, 'base64'));
		decipher.setAuthTag(Buffer.from(tag, 'base64'));
		return Buffer.concat([
			decipher.update(Buffer.from(encrypted, 'base64')),
			decipher.final(),
		]).toString('utf8');
	}
}
