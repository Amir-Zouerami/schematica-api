import { Injectable } from '@nestjs/common';

import { EnvService } from '../config/env.service';
import { sqlJsonStoreSchemaVersion } from '../persistence/sql/sql-json-store.backend';

import { redactDatabaseUrl } from './database-url-redactor';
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
			connectionState: 'sql-json-store-active',
			configured: this.env.databaseUrl.trim().length > 0,
			urlConfigured: this.env.databaseUrl.trim().length > 0,
			redactedUrl: redactDatabaseUrl(this.env.databaseUrl),
			transactional: true,
			schemaVersion: sqlJsonStoreSchemaVersion,
			adapter: `${this.env.databaseProvider}-json-collection-store`,
			poolMax: this.env.databasePoolMax,
			connectionTimeoutMs: this.env.databaseConnectionTimeoutMs,
			idleTimeoutMs: this.env.databaseIdleTimeoutMs,
			sslMode: this.env.databaseSslMode,
			notes: [
				'Database provider and URL are parsed from environment configuration.',
				'Runtime repositories persist through SQL-backed JSON collection tables behind application repository ports.',
				'Collection writes use database transactions plus the application transaction boundary.',
			],
		};
	}
}
