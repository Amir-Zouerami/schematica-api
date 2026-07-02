export interface StorageDiagnostics {
	readonly provider: 'local-filesystem';
	readonly rootDir: string;
	readonly publicAssetsDir: string;
	readonly uploadsDir: string;
	readonly logsDir: string;
	readonly initialized: boolean;
}
