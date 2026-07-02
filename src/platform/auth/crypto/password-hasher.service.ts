import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

import { Injectable } from '@nestjs/common';

const scrypt = promisify(scryptCallback);
const keyLength = 64;

export interface PasswordHashResult {
	readonly hash: string;
	readonly salt: string;
}

/**
 * Password hashing boundary based on Node's scrypt implementation. The hash format is intentionally
 * simple for the alpha local-auth adapter and can be migrated later without changing controllers.
 */
@Injectable()
export class PasswordHasherService {
	async hashPassword(password: string): Promise<PasswordHashResult> {
		const salt = randomBytes(16).toString('base64url');
		const hash = await this.derive(password, salt);
		return { hash, salt };
	}

	async verifyPassword(password: string, salt: string, expectedHash: string): Promise<boolean> {
		const actualHash = await this.derive(password, salt);
		const actual = Buffer.from(actualHash, 'base64url');
		const expected = Buffer.from(expectedHash, 'base64url');
		if (actual.length !== expected.length) return false;
		return timingSafeEqual(actual, expected);
	}

	private async derive(password: string, salt: string): Promise<string> {
		const result = await scrypt(password, salt, keyLength);
		return Buffer.from(result as Buffer).toString('base64url');
	}
}
