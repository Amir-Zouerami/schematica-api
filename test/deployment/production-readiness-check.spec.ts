import { afterEach, describe, expect, it } from 'vitest';

import { EnvService } from '@/platform/config/env.service';
import { buildProductionReadinessReport } from '@/platform/deployment/production-readiness-check';
import { ReleaseInfoService } from '@/platform/release/release-info.service';

const originalEnvironment = { ...process.env };

describe('production readiness check', () => {
	afterEach(() => {
		process.env = { ...originalEnvironment };
	});

	it('fails unsafe production settings', () => {
		process.env = {
			...originalEnvironment,
			NODE_ENV: 'production',
			APP_PUBLIC_URL: 'http://localhost:3000',
			AUTH_MODE: 'development',
			AUTH_ALLOW_DEVELOPMENT_HEADERS: 'true',
			CORS_ORIGIN: '*',
		};

		const env = new EnvService();
		const report = buildProductionReadinessReport(env, new ReleaseInfoService(env));

		expect(report.ok).toBe(false);
		expect(report.checks.map((check) => check.code)).toEqual(
			expect.arrayContaining([
				'PRODUCTION_AUTH_MODE_UNSAFE',
				'PRODUCTION_DEVELOPMENT_HEADERS_ENABLED',
				'PRODUCTION_WILDCARD_CORS',
				'PRODUCTION_LOCAL_PUBLIC_URL',
			]),
		);
	});

	it('passes a safe production baseline with non-blocking operational warnings', () => {
		process.env = {
			...originalEnvironment,
			NODE_ENV: 'production',
			APP_PUBLIC_URL: 'https://schematica.example.test',
			AUTH_MODE: 'local',
			AUTH_ALLOW_DEVELOPMENT_HEADERS: 'false',
			CORS_ORIGIN: 'https://schematica.example.test',
			API_DOCS_ENABLED: 'false',
			LOG_PRETTY: 'false',
			RELEASE_COMMIT_SHA: 'test-commit',
			RELEASE_BUILD_TIME: '2026-07-02T00:00:00.000Z',
		};

		const env = new EnvService();
		const report = buildProductionReadinessReport(env, new ReleaseInfoService(env));

		expect(report.ok).toBe(true);
		expect(report.errorCount).toBe(0);
	});
});
