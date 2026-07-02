import type { ReleaseArtifactKind } from '@/platform/config/env.schema';

export interface ReleaseDiagnostics {
	readonly name: string;
	readonly version: string;
	readonly artifactKind: ReleaseArtifactKind;
	readonly channel: string;
	readonly commitSha: string | null;
	readonly buildTime: string | null;
	readonly releaseRoot: string;
	readonly manifestPath: string;
	readonly manifestFound: boolean;
	readonly manifestValid: boolean;
	readonly publicAssetsDirectory: string;
	readonly stateDirectory: string;
	readonly uploadsDirectory: string;
	readonly logsDirectory: string;
	readonly warnings: readonly string[];
}
