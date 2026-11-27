import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const keyFileName = 'secrets.key';

export interface EncryptionKeySettings {
	/** 64 hexadecimal characters, or empty to keep a generated key in the state directory. */
	readonly secretsEncryptionKey: string;
	readonly localStateDir: string;
}

/**
 * The configured key, or else one generated once and kept beside the instance's state. Losing it
 * makes stored secrets unreadable, so it belongs in backups.
 */
export function loadEncryptionKey(settings: EncryptionKeySettings): Buffer {
	const configured = settings.secretsEncryptionKey.trim();
	if (configured !== '') {
		if (!/^[0-9a-f]{64}$/iu.test(configured)) {
			throw new Error('SECRETS_ENCRYPTION_KEY must be 64 hexadecimal characters.');
		}
		return Buffer.from(configured, 'hex');
	}

	const directory = resolve(process.cwd(), settings.localStateDir);
	const path = join(directory, keyFileName);
	if (!existsSync(path)) {
		mkdirSync(directory, { recursive: true });
		try {
			// `wx` fails if another process created the key first, which is then the one to use.
			writeFileSync(path, randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 });
		} catch (error) {
			if (!existsSync(path)) throw error;
		}
	}
	return Buffer.from(readFileSync(path, 'utf8').trim(), 'hex');
}
