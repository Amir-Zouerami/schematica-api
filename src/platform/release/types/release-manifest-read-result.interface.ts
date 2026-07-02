import type { ReleaseManifest } from './release-manifest.interface';

export interface ReleaseManifestReadResult {
	readonly found: boolean;
	readonly valid: boolean;
	readonly manifest: ReleaseManifest | null;
	readonly warning: string | null;
}
