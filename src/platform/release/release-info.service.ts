import { join, resolve } from 'node:path';

import { Injectable } from '@nestjs/common';

import { EnvService } from '../config/env.service';

import { readReleaseManifest } from './support/release-manifest-reader';

import type { ReleaseDiagnostics } from './types/release-diagnostics.interface';
import type { ReleaseManifest } from './types/release-manifest.interface';
import type { ReleaseManifestReadResult } from './types/release-manifest-read-result.interface';

const releaseManifestFileName = 'release-manifest.json';

/**
 * Exposes immutable build and distribution metadata at the platform boundary. Runtime configuration
 * can still override deployment labels, but the generated release manifest remains the authoritative
 * record for artifact shape when a packaged source, binary, or Docker image provides one.
 */
@Injectable()
export class ReleaseInfoService {
	constructor(private readonly env: EnvService) {}

	getDiagnostics(): ReleaseDiagnostics {
		const releaseRoot = this.resolveReleaseRoot();
		const manifestPath = join(releaseRoot, releaseManifestFileName);
		const manifestResult = readReleaseManifest(manifestPath);
		const manifest = manifestResult.manifest;
		const warnings = this.buildWarnings(manifestResult, manifest);

		return {
			name: manifest?.name ?? this.env.appName,
			version: manifest?.version ?? this.env.appVersion,
			artifactKind: manifest?.artifactKind ?? this.env.releaseArtifactKind,
			channel: this.env.releaseChannel,
			commitSha:
				this.resolveOptionalSetting(this.env.releaseCommitSha) ??
				manifest?.commitSha ??
				null,
			buildTime:
				this.resolveOptionalSetting(this.env.releaseBuildTime) ??
				manifest?.buildTime ??
				null,
			releaseRoot,
			manifestPath,
			manifestFound: manifestResult.found,
			manifestValid: manifestResult.valid,
			publicAssetsDirectory: manifest?.publicAssetsDirectory ?? this.env.publicAssetsDir,
			stateDirectory: manifest?.stateDirectory ?? this.env.localStateDir,
			uploadsDirectory: manifest?.uploadsDirectory ?? this.env.uploadsDir,
			logsDirectory: manifest?.logsDirectory ?? this.env.logsDir,
			warnings,
		};
	}

	private resolveReleaseRoot(): string {
		const configuredRoot = this.resolveOptionalSetting(this.env.releaseRoot);
		return configuredRoot === null ? process.cwd() : resolve(process.cwd(), configuredRoot);
	}

	private buildWarnings(
		manifestResult: ReleaseManifestReadResult,
		manifest: ReleaseManifest | null,
	): readonly string[] {
		const warnings: string[] = [];

		if (manifestResult.warning !== null) {
			warnings.push(manifestResult.warning);
		}

		if (manifest !== null && manifest.version !== this.env.appVersion) {
			warnings.push('Release manifest version differs from APP_VERSION configuration.');
		}

		return warnings;
	}

	private resolveOptionalSetting(value: string): string | null {
		const normalized = value.trim();
		return normalized.length === 0 ? null : normalized;
	}
}
