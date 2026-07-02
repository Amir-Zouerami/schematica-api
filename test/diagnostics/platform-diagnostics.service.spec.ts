import { describe, expect, it } from 'vitest';

import { PlatformDiagnosticsService } from '@/platform/diagnostics/platform-diagnostics.service';

import type { LocalAuthService } from '@/platform/auth/local-auth.service';
import type { EnvService } from '@/platform/config/env.service';
import type { ValidationPolicy } from '@/platform/config/env.schema';
import type { DatabasePlatformService } from '@/platform/database/database-platform.service';
import type { FrontendAssetsService } from '@/platform/frontend/frontend-assets.service';
import type { PersistenceDiagnosticsReader } from '@/platform/persistence/persistence-diagnostics.port';
import type { ReleaseInfoService } from '@/platform/release/release-info.service';
import type { RuntimeInfoService } from '@/platform/runtime/runtime-info.service';
import type { StorageDiagnosticsReader } from '@/platform/storage/storage-diagnostics.port';

/** Platform diagnostics compose adapter health without exposing adapter classes to feature modules. */
describe('PlatformDiagnosticsService', () => {
	it('aggregates runtime, persistence, storage, auth, and release diagnostics', async () => {
		const service = new PlatformDiagnosticsService(
			createEnvFixture(),
			createAuthFixture(),
			createRuntimeFixture(),
			createReleaseFixture(),
			createFrontendFixture(),
			createDatabaseFixture(),
			createPersistenceFixture(),
			createStorageFixture(),
		);

		const diagnostics = await service.getDiagnostics();

		expect(diagnostics.application).toEqual({
			name: 'Schematica',
			version: '3.0.0-alpha.1',
			nodeEnv: 'development',
			publicUrl: 'http://localhost:3000',
		});
		expect(diagnostics.api).toEqual({
			routePrefix: 'api/v3',
			docsEnabled: true,
			docsPath: 'api/v3/docs',
			docsJsonPath: 'api/v3/docs-json',
		});
		expect(diagnostics.auth.userCount).toBe(2);
		expect(diagnostics.database.connectionState).toBe('sql-json-store-active');
		expect(diagnostics.persistence.provider).toBe('sqlite');
		expect(diagnostics.storage.provider).toBe('local-filesystem');
		expect(diagnostics.release.manifestValid).toBe(true);
		expect(diagnostics.frontend.indexFileExists).toBe(false);
		expect(diagnostics.validation.policy).toBe('warn');
		expect(diagnostics.logging.redactionPathCount).toBe(2);
	});
});

function createEnvFixture(): EnvService {
	return {
		appName: 'Schematica',
		appVersion: '3.0.0-alpha.1',
		nodeEnv: 'development',
		appPublicUrl: 'http://localhost:3000',
		apiRoutePrefix: 'api/v3',
		apiDocsEnabled: true,
		apiDocsRoutePath: 'api/v3/docs',
		apiDocsJsonRoutePath: 'api/v3/docs-json',
		validationPolicy: 'warn' satisfies ValidationPolicy,
		logLevel: 'info',
		logPretty: true,
		logsDir: './data/logs',
		logRedactPaths: ['headers.authorization', 'password'],
	} as unknown as EnvService;
}

function createAuthFixture(): LocalAuthService {
	return {
		getDiagnostics: async () => ({
			mode: 'development',
			allowDevelopmentHeaders: true,
			sessionTtlSeconds: 1209600,
			userCount: 2,
			adminUserCount: 1,
			activeSessionCount: 1,
			inactiveSessionCount: 0,
			activeApiTokenCount: 1,
			inactiveApiTokenCount: 0,
		}),
	} as unknown as LocalAuthService;
}

function createRuntimeFixture(): RuntimeInfoService {
	return {
		getDiagnostics: () => ({
			javascriptRuntime: 'node',
			nodeVersion: 'v26.0.0',
			platform: 'linux',
			architecture: 'x64',
			processId: 1,
			startedAt: '2026-01-01T00:00:00.000Z',
			uptimeSeconds: 10,
			workingDirectory: '/app',
			memory: {
				rssBytes: 1,
				heapTotalBytes: 2,
				heapUsedBytes: 3,
				externalBytes: 4,
			},
		}),
	} as unknown as RuntimeInfoService;
}

function createReleaseFixture(): ReleaseInfoService {
	return {
		getDiagnostics: () => ({
			name: 'schematica-api',
			version: '3.0.0-alpha.1',
			artifactKind: 'source',
			channel: 'local',
			commitSha: 'abc123',
			buildTime: '2026-01-01T00:00:00.000Z',
			releaseRoot: '/app',
			manifestPath: '/app/release-manifest.json',
			manifestFound: true,
			manifestValid: true,
			publicAssetsDirectory: './public',
			stateDirectory: './data/state',
			uploadsDirectory: './data/uploads',
			logsDirectory: './data/logs',
			warnings: [],
		}),
	} as unknown as ReleaseInfoService;
}

function createFrontendFixture(): FrontendAssetsService {
	return {
		getDiagnostics: () => ({
			enabled: true,
			spaFallbackEnabled: true,
			assetsDirectory: '/app/public',
			indexFile: '/app/public/index.html',
			indexFileExists: false,
			cacheSeconds: 31536000,
			skippedRoutePrefixes: ['/api/v3', '/socket.io'],
		}),
	} as unknown as FrontendAssetsService;
}

function createDatabaseFixture(): DatabasePlatformService {
	return {
		getDiagnostics: () => ({
			configuredProvider: 'sqlite',
			connectionState: 'sql-json-store-active',
			configured: true,
			urlConfigured: true,
			redactedUrl: 'file:./data/schematica.sqlite',
			transactional: true,
			schemaVersion: 1,
			adapter: 'sqlite-json-collection-store',
			poolMax: 10,
			connectionTimeoutMs: 5000,
			idleTimeoutMs: 10000,
			sslMode: 'disable',
			notes: [],
		}),
	} as unknown as DatabasePlatformService;
}

function createPersistenceFixture(): PersistenceDiagnosticsReader {
	return {
		getDiagnostics: async () => ({
			provider: 'sqlite',
			rootDir: 'file:./data/schematica.sqlite',
			initialized: true,
			transactional: true,
			schemaVersion: 1,
			schemaInitializedAt: '2026-01-01T00:00:00.000Z',
			schemaUpdatedAt: '2026-01-01T00:00:00.000Z',
			schemaMigrationCount: 0,
			collections: [],
		}),
	};
}

function createStorageFixture(): StorageDiagnosticsReader {
	return {
		getDiagnostics: () => ({
			provider: 'local-filesystem',
			rootDir: '/app/data/uploads',
			publicAssetsDir: './public',
			uploadsDir: './data/uploads',
			logsDir: './data/logs',
			initialized: true,
		}),
	};
}
