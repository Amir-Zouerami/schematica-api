import { URL } from 'node:url';

import { redactDatabaseUrl } from '@/platform/database/database-url-redactor';

import type { EnvService } from '@/platform/config/env.service';
import type { ReleaseInfoService } from '@/platform/release/release-info.service';

import type {
	ProductionReadinessCheck,
	ProductionReadinessReport,
	ProductionReadinessSeverity,
} from './types/production-readiness-report.interface';

const maxRecommendedSessionTtlSeconds = 60 * 60 * 24 * 30;
const requiredRedactionTokens = ['authorization', 'password', 'token'] as const;

export interface ProductionReadinessOptions {
	readonly strict?: boolean;
}

export function buildProductionReadinessReport(
	env: EnvService,
	releaseInfo: ReleaseInfoService,
	options: ProductionReadinessOptions = {},
): ProductionReadinessReport {
	const checks: ProductionReadinessCheck[] = [];
	const release = releaseInfo.getDiagnostics();
	const appPublicUrl = parseUrl(env.appPublicUrl);

	if (env.nodeEnv !== 'production') {
		checks.push(
			errorCheck(
				'PRODUCTION_NODE_ENV_REQUIRED',
				`NODE_ENV is "${env.nodeEnv}", but production deployments must run with NODE_ENV=production.`,
				'Set NODE_ENV=production for packaged or deployed backends.',
			),
		);
	}

	if (env.authMode === 'development') {
		checks.push(
			errorCheck(
				'PRODUCTION_AUTH_MODE_UNSAFE',
				'AUTH_MODE=development accepts development identity shortcuts and is not safe for production.',
				'Set AUTH_MODE=local or a future production auth provider before exposing the backend.',
			),
		);
	}

	if (env.authAllowDevelopmentHeaders) {
		checks.push(
			errorCheck(
				'PRODUCTION_DEVELOPMENT_HEADERS_ENABLED',
				'AUTH_ALLOW_DEVELOPMENT_HEADERS=true allows caller-controlled development identities.',
				'Set AUTH_ALLOW_DEVELOPMENT_HEADERS=false for production.',
			),
		);
	}

	if (env.corsOrigins === true) {
		checks.push(
			errorCheck(
				'PRODUCTION_WILDCARD_CORS',
				'CORS_ORIGIN=* allows any browser origin to call the API.',
				'Set CORS_ORIGIN to the exact frontend origin or a comma-separated allowlist.',
			),
		);
	}

	if (appPublicUrl !== null && isLocalhostHost(appPublicUrl.hostname)) {
		checks.push(
			errorCheck(
				'PRODUCTION_LOCAL_PUBLIC_URL',
				`APP_PUBLIC_URL points to local host "${appPublicUrl.host}".`,
				'Set APP_PUBLIC_URL to the externally reachable HTTPS origin.',
			),
		);
	}

	if (appPublicUrl !== null && appPublicUrl.protocol !== 'https:') {
		checks.push(
			warningCheck(
				'PRODUCTION_PUBLIC_URL_NOT_HTTPS',
				`APP_PUBLIC_URL uses ${appPublicUrl.protocol.replace(':', '') || 'an unknown protocol'}.`,
				'Use an HTTPS public URL unless this deployment is intentionally behind a TLS-terminating private proxy.',
			),
		);
	}

	if (env.apiDocsEnabled) {
		checks.push(
			warningCheck(
				'PRODUCTION_API_DOCS_ENABLED',
				'API_DOCS_ENABLED=true exposes Swagger UI/JSON routes.',
				'Disable API docs in public production deployments or restrict access at the edge.',
			),
		);
	}

	if (env.logPretty) {
		checks.push(
			warningCheck(
				'PRODUCTION_PRETTY_LOGS_ENABLED',
				'LOG_PRETTY=true emits human-formatted logs that are less suitable for aggregation.',
				'Set LOG_PRETTY=false for production log pipelines.',
			),
		);
	}

	const redactionCoverage = env.logRedactPaths.map((path) => path.toLowerCase()).join(',');
	for (const token of requiredRedactionTokens) {
		if (!redactionCoverage.includes(token)) {
			checks.push(
				errorCheck(
					'PRODUCTION_LOG_REDACTION_INCOMPLETE',
					`LOG_REDACT_PATHS does not include a path covering "${token}" values.`,
					'Include authorization, password, and token-bearing paths in LOG_REDACT_PATHS.',
				),
			);
		}
	}

	if (env.authSessionTtlSeconds > maxRecommendedSessionTtlSeconds) {
		checks.push(
			warningCheck(
				'PRODUCTION_SESSION_TTL_LONG',
				`AUTH_SESSION_TTL_SECONDS=${String(env.authSessionTtlSeconds)} is longer than 30 days.`,
				'Use a shorter session TTL unless long-lived self-hosted sessions are an explicit product decision.',
			),
		);
	}

	if (env.validationPolicy === 'off') {
		checks.push(
			warningCheck(
				'PRODUCTION_VALIDATION_DISABLED',
				'VALIDATION_POLICY=off disables OpenAPI validation/lint feedback.',
				'Use VALIDATION_POLICY=warn for production unless validation is intentionally disabled.',
			),
		);
	}

	if (env.databaseProvider === 'sqlite') {
		checks.push(
			infoCheck(
				'PRODUCTION_SQLITE_SINGLE_NODE',
				`SQLite persistence is configured at ${redactDatabaseUrl(env.databaseUrl)}.`,
				'Use PostgreSQL for multi-instance deployments; SQLite is suitable for single-node self-hosting.',
			),
		);
	}

	if (env.databaseProvider === 'postgresql' && env.databaseSslMode === 'disable') {
		checks.push(
			warningCheck(
				'PRODUCTION_POSTGRES_SSL_DISABLED',
				'DATABASE_PROVIDER=postgresql is configured with DATABASE_SSL_MODE=disable.',
				'Use DATABASE_SSL_MODE=require for remote PostgreSQL unless the connection is fully private.',
			),
		);
	}

	if (release.commitSha === null) {
		checks.push(
			warningCheck(
				'PRODUCTION_RELEASE_COMMIT_MISSING',
				'Release diagnostics do not include a commit SHA.',
				'Set RELEASE_COMMIT_SHA or ship a release-manifest.json generated by release scripts.',
			),
		);
	}

	if (release.buildTime === null) {
		checks.push(
			warningCheck(
				'PRODUCTION_RELEASE_BUILD_TIME_MISSING',
				'Release diagnostics do not include a build time.',
				'Set RELEASE_BUILD_TIME or ship a release-manifest.json generated by release scripts.',
			),
		);
	}

	if (!release.manifestFound && env.releaseArtifactKind !== 'docker') {
		checks.push(
			warningCheck(
				'PRODUCTION_RELEASE_MANIFEST_MISSING',
				'Release manifest was not found beside the configured release root.',
				'Use the release scripts for packaged artifacts or set RELEASE_ROOT to the artifact directory.',
			),
		);
	}

	const errorCount = countBySeverity(checks, 'error');
	const warningCount = countBySeverity(checks, 'warning');
	const infoCount = countBySeverity(checks, 'info');
	const strict = options.strict === true;

	return {
		ok: errorCount === 0,
		strictOk: errorCount === 0 && (!strict || warningCount === 0),
		checkedAt: new Date().toISOString(),
		errorCount,
		warningCount,
		infoCount,
		checks,
	};
}

function parseUrl(value: string): URL | null {
	try {
		return new URL(value);
	} catch {
		return null;
	}
}

function isLocalhostHost(hostname: string): boolean {
	const normalized = hostname.toLowerCase();
	return normalized === 'localhost' || normalized === '127.0.0.1' || normalized === '::1';
}

function countBySeverity(
	checks: readonly ProductionReadinessCheck[],
	severity: ProductionReadinessSeverity,
): number {
	return checks.filter((check) => check.severity === severity).length;
}

function errorCheck(code: string, message: string, remediation: string): ProductionReadinessCheck {
	return { code, severity: 'error', message, remediation };
}

function warningCheck(
	code: string,
	message: string,
	remediation: string,
): ProductionReadinessCheck {
	return { code, severity: 'warning', message, remediation };
}

function infoCheck(code: string, message: string, remediation: string): ProductionReadinessCheck {
	return { code, severity: 'info', message, remediation };
}
