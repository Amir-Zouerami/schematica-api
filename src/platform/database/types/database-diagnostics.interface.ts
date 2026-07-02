import type { DatabaseProvider, DatabaseSslMode } from '@/platform/config/env.schema';

export type DatabaseConnectionState = 'sql-json-store-active';
export type DatabaseAdapter = `${DatabaseProvider}-json-collection-store`;

/**
 * Runtime database metadata exposed through diagnostics. Database clients stay behind platform
 * boundaries while feature repositories continue to depend on application ports.
 */
export interface DatabaseDiagnostics {
	readonly configuredProvider: DatabaseProvider;
	readonly connectionState: DatabaseConnectionState;
	readonly configured: boolean;
	readonly urlConfigured: boolean;
	readonly redactedUrl: string | null;
	readonly transactional: boolean;
	readonly schemaVersion: number;
	readonly adapter: DatabaseAdapter;
	readonly poolMax: number;
	readonly connectionTimeoutMs: number;
	readonly idleTimeoutMs: number;
	readonly sslMode: DatabaseSslMode;
	readonly notes: readonly string[];
}
