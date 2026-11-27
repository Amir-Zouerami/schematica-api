import { existsSync, readFileSync } from 'node:fs';

import type { ReleaseManifestReadResult } from '../types/release-manifest-read-result.interface';
import type { ReleaseManifest } from '../types/release-manifest.interface';

/**
 * Reads and validates the small release manifest without throwing. Diagnostics must stay available
 * even when an operator copied an incomplete artifact or edited the manifest by hand.
 */
export function readReleaseManifest(manifestPath: string): ReleaseManifestReadResult {
	if (!existsSync(manifestPath)) {
		return {
			found: false,
			valid: false,
			manifest: null,
			warning: null,
		};
	}

	try {
		const parsed = JSON.parse(readFileSync(manifestPath, 'utf8')) as unknown;
		const manifest = parseManifest(parsed);

		if (manifest === null) {
			return {
				found: true,
				valid: false,
				manifest: null,
				warning: 'Release manifest exists but does not match the expected schema.',
			};
		}

		return {
			found: true,
			valid: true,
			manifest,
			warning: null,
		};
	} catch (error: unknown) {
		return {
			found: true,
			valid: false,
			manifest: null,
			warning: `Release manifest could not be read: ${describeUnknownError(error)}.`,
		};
	}
}

function parseManifest(value: unknown): ReleaseManifest | null {
	if (!isRecord(value)) {
		return null;
	}

	const name = readRequiredString(value, 'name');
	const version = readRequiredString(value, 'version');
	const artifactKind = readReleaseArtifactKind(value, 'artifactKind');
	const buildTime = readRequiredString(value, 'buildTime');
	const commitSha = readNullableString(value, 'commitSha');
	const publicAssetsDirectory = readRequiredString(value, 'publicAssetsDirectory');
	const stateDirectory = readRequiredString(value, 'stateDirectory');
	const uploadsDirectory = readRequiredString(value, 'uploadsDirectory');
	const logsDirectory = readRequiredString(value, 'logsDirectory');

	if (
		name === null ||
		version === null ||
		artifactKind === null ||
		buildTime === null ||
		commitSha === undefined ||
		publicAssetsDirectory === null ||
		stateDirectory === null ||
		uploadsDirectory === null ||
		logsDirectory === null
	) {
		return null;
	}

	return {
		name,
		version,
		artifactKind,
		buildTime,
		commitSha,
		publicAssetsDirectory,
		stateDirectory,
		uploadsDirectory,
		logsDirectory,
	};
}

function readRequiredString(record: Record<string, unknown>, key: string): string | null {
	const value = record[key];

	if (typeof value !== 'string') {
		return null;
	}

	const normalized = value.trim();
	return normalized.length === 0 ? null : normalized;
}

function readNullableString(
	record: Record<string, unknown>,
	key: string,
): string | null | undefined {
	const value = record[key];

	if (value === null) {
		return null;
	}

	if (typeof value !== 'string') {
		return undefined;
	}

	const normalized = value.trim();
	return normalized.length === 0 ? null : normalized;
}

function readReleaseArtifactKind(
	record: Record<string, unknown>,
	key: string,
): ReleaseManifest['artifactKind'] | null {
	const value = record[key];

	if (value === 'source' || value === 'binary' || value === 'docker') {
		return value;
	}

	return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function describeUnknownError(error: unknown): string {
	return error instanceof Error ? error.message : 'unknown error';
}
