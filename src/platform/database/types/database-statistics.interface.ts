import type { DatabaseProvider } from '@/platform/config/env.schema';

export interface DatabaseTableStatistics {
	readonly name: string;
	readonly itemCount: number;
	readonly sizeBytes: number;
}

/** Live facts about the open database, for diagnostics and capacity planning. */
export interface DatabaseStatistics {
	readonly provider: DatabaseProvider;
	readonly location: string;
	readonly transactional: boolean;
	readonly schemaVersion: number;
	readonly schemaMigrationCount: number;
	readonly tables: readonly DatabaseTableStatistics[];
}
