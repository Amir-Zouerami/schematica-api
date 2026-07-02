import { createHash, randomBytes } from 'node:crypto';

import { Injectable } from '@nestjs/common';

export interface IssuedSessionToken {
	readonly token: string;
	readonly tokenHash: string;
}

/** Issues opaque bearer tokens and stores only a SHA-256 hash at rest. */
@Injectable()
export class SessionTokenService {
	issue(): IssuedSessionToken {
		const token = randomBytes(32).toString('base64url');
		return { token, tokenHash: this.hash(token) };
	}

	hash(token: string): string {
		return createHash('sha256').update(token).digest('base64url');
	}
}
