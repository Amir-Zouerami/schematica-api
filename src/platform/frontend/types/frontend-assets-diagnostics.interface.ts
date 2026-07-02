export interface FrontendAssetsDiagnostics {
	readonly enabled: boolean;
	readonly spaFallbackEnabled: boolean;
	readonly assetsDirectory: string;
	readonly indexFile: string;
	readonly indexFileExists: boolean;
	readonly cacheSeconds: number;
	readonly skippedRoutePrefixes: readonly string[];
}
