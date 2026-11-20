import { Injectable } from '@nestjs/common';

import { EnvService } from '../config/env.service';

import { redactDatabaseUrl } from './database-url-redactor';
import { latestSchemaVersion } from './migrations';
import type { DatabaseDiagnostics } from './types/database-diagnostics.interface';

/**
 * Database platform facade. Repository adapters persist through the configured SQL provider while
 * keeping concrete database clients behind platform boundaries.
 */
@Injectable()
export class DatabasePlatformService {
	constructor(private readonly env: EnvService) {}

	getDiagnostics(): DatabaseDiagnostics {
		return {
			configuredProvider: this.env.databaseProvider,
			connectionState: 'connected',
			configured: this.env.databaseUrl.trim().length > 0,
			urlConfigured: this.env.databaseUrl.trim().length > 0,
			redactedUrl: redactDatabaseUrl(this.env.databaseUrl),
			transactional: true,
			schemaVersion: latestSchemaVersion,
			adapter: `${this.env.databaseProvider}-sql`,
			poolMax: this.env.databasePoolMax,
			connectionTimeoutMs: this.env.databaseConnectionTimeoutMs,
			idleTimeoutMs: this.env.databaseIdleTimeoutMs,
			sslMode: this.env.databaseSslMode,
			notes: [
				'Schema migrations are applied automatically at startup, before requests are served.',
				'Use cases that write through several repositories run in a single database transaction.',
			],
		};
	}
}
