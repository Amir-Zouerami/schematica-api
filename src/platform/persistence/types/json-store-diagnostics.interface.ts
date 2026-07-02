import type { JsonStoreProvider } from './json-store-provider.type';

export interface JsonStoreDiagnostics {
	readonly provider: JsonStoreProvider;
	readonly rootDir: string;
	readonly initialized: boolean;
	readonly transactional: boolean;
	readonly schemaVersion: number | null;
	readonly schemaInitializedAt: string | null;
	readonly schemaUpdatedAt: string | null;
	readonly schemaMigrationCount: number | null;
	readonly collections: readonly {
		readonly name: string;
		readonly itemCount: number;
		readonly sizeBytes: number;
		readonly updatedAt: string | null;
	}[];
}
