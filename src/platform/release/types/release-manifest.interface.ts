import type { ReleaseArtifactKind } from '@/platform/config/env.schema';

/**
 * Build-time manifest written beside release artifacts. It is intentionally small and stable so
 * diagnostics can explain exactly what was shipped without coupling runtime code to CI internals.
 */
export interface ReleaseManifest {
	readonly name: string;
	readonly version: string;
	readonly artifactKind: ReleaseArtifactKind;
	readonly buildTime: string;
	readonly commitSha: string | null;
	readonly publicAssetsDirectory: string;
	readonly stateDirectory: string;
	readonly uploadsDirectory: string;
	readonly logsDirectory: string;
}
