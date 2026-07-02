import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

import { describe, expect, it } from 'vitest';

import { ReleaseInfoService } from '@/platform/release/release-info.service';

import type { EnvService } from '@/platform/config/env.service';
import type { ReleaseArtifactKind } from '@/platform/config/env.schema';

interface ReleaseInfoEnvFixture {
	readonly appName: string;
	readonly appVersion: string;
	readonly releaseArtifactKind: ReleaseArtifactKind;
	readonly releaseChannel: string;
	readonly releaseCommitSha: string;
	readonly releaseBuildTime: string;
	readonly releaseRoot: string;
	readonly publicAssetsDir: string;
	readonly localStateDir: string;
	readonly uploadsDir: string;
	readonly logsDir: string;
}

const defaultEnvFixture: ReleaseInfoEnvFixture = {
	appName: 'Schematica',
	appVersion: '3.0.0-alpha.1',
	releaseArtifactKind: 'source',
	releaseChannel: 'local',
	releaseCommitSha: '',
	releaseBuildTime: '',
	releaseRoot: '',
	publicAssetsDir: './public',
	localStateDir: './data/state',
	uploadsDir: './data/uploads',
	logsDir: './data/logs',
};

describe('ReleaseInfoService', () => {
	it('falls back to runtime configuration when no release manifest exists', () => {
		const service = new ReleaseInfoService(createEnvFixture({ releaseRoot: createTempDir() }));
		const diagnostics = service.getDiagnostics();

		expect(diagnostics.manifestFound).toBe(false);
		expect(diagnostics.manifestValid).toBe(false);
		expect(diagnostics.name).toBe('Schematica');
		expect(diagnostics.artifactKind).toBe('source');
		expect(diagnostics.commitSha).toBeNull();
		expect(diagnostics.warnings).toEqual([]);
	});

	it('uses the generated manifest as artifact metadata when it is available', () => {
		const releaseRoot = createTempDir();
		writeFileSync(
			join(releaseRoot, 'release-manifest.json'),
			`${JSON.stringify({
				name: 'schematica-api',
				version: '3.0.0-alpha.1',
				artifactKind: 'binary',
				buildTime: '2026-06-26T12:00:00.000Z',
				commitSha: 'abcdef123456',
				publicAssetsDirectory: './public',
				stateDirectory: './data/state',
				uploadsDirectory: './data/uploads',
				logsDirectory: './data/logs',
			})}\n`,
		);

		const service = new ReleaseInfoService(createEnvFixture({ releaseRoot }));
		const diagnostics = service.getDiagnostics();

		expect(diagnostics.manifestFound).toBe(true);
		expect(diagnostics.manifestValid).toBe(true);
		expect(diagnostics.name).toBe('schematica-api');
		expect(diagnostics.artifactKind).toBe('binary');
		expect(diagnostics.commitSha).toBe('abcdef123456');
		expect(diagnostics.buildTime).toBe('2026-06-26T12:00:00.000Z');
		expect(diagnostics.warnings).toEqual([]);
	});

	it('reports invalid manifests without throwing diagnostics offline', () => {
		const releaseRoot = createTempDir();
		writeFileSync(join(releaseRoot, 'release-manifest.json'), '{"artifactKind":"bad"}\n');

		const service = new ReleaseInfoService(createEnvFixture({ releaseRoot }));
		const diagnostics = service.getDiagnostics();

		expect(diagnostics.manifestFound).toBe(true);
		expect(diagnostics.manifestValid).toBe(false);
		expect(diagnostics.artifactKind).toBe('source');
		expect(diagnostics.warnings).toEqual([
			'Release manifest exists but does not match the expected schema.',
		]);
	});
});

function createEnvFixture(overrides: Partial<ReleaseInfoEnvFixture> = {}): EnvService {
	const fixture = {
		...defaultEnvFixture,
		...overrides,
	} satisfies ReleaseInfoEnvFixture;

	return fixture as EnvService;
}

function createTempDir(): string {
	const directory = mkdtempSync(join(tmpdir(), 'schematica-release-'));
	process.on('exit', () => rmSync(directory, { recursive: true, force: true }));
	return directory;
}
