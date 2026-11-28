import { Injectable } from '@nestjs/common';

import {
	type AuthMode,
	type DatabaseProvider,
	type DatabaseSslMode,
	envSchema,
	type EnvSchema,
	type ReleaseArtifactKind,
	type RuntimeLogLevel,
	type ValidationPolicy,
} from './env.schema';

/**
 * Typed facade over environment variables. Application code should depend on this service instead
 * of reading process.env directly, which keeps runtime behavior testable and auditable.
 */
@Injectable()
export class EnvService {
	private readonly values: EnvSchema;

	constructor() {
		const parsed = envSchema.safeParse(process.env);

		if (!parsed.success) {
			const message = parsed.error.issues
				.map((issue) => `${issue.path.join('.')}: ${issue.message}`)
				.join('; ');
			throw new Error(`Invalid environment configuration: ${message}`);
		}

		this.values = parsed.data;
	}

	get nodeEnv(): EnvSchema['NODE_ENV'] {
		return this.values.NODE_ENV;
	}

	get isProduction(): boolean {
		return this.nodeEnv === 'production';
	}

	get isDevelopment(): boolean {
		return this.nodeEnv === 'development';
	}

	get port(): number {
		return this.values.PORT;
	}

	get host(): string {
		return this.values.HOST;
	}

	get appName(): string {
		return this.values.APP_NAME;
	}

	get appVersion(): string {
		return this.values.APP_VERSION;
	}

	get appPublicUrl(): string {
		return this.values.APP_PUBLIC_URL;
	}

	get apiPrefix(): string {
		return this.values.APP_API_PREFIX;
	}

	get apiVersion(): string {
		return this.values.APP_API_VERSION;
	}

	get apiRoutePrefix(): string {
		return `${this.apiPrefix}/${this.apiVersion}`;
	}

	get apiDocsEnabled(): boolean {
		return this.values.API_DOCS_ENABLED;
	}

	get apiDocsPath(): string {
		return this.values.API_DOCS_PATH;
	}

	get apiDocsJsonPath(): string {
		return this.values.API_DOCS_JSON_PATH;
	}

	get apiDocsRoutePath(): string {
		return `${this.apiRoutePrefix}/${this.apiDocsPath}`;
	}

	get apiDocsJsonRoutePath(): string {
		return `${this.apiRoutePrefix}/${this.apiDocsJsonPath}`;
	}

	get authMode(): AuthMode {
		return this.values.AUTH_MODE;
	}

	get authAllowDevelopmentHeaders(): boolean {
		return this.values.AUTH_ALLOW_DEVELOPMENT_HEADERS;
	}

	get authSessionTtlSeconds(): number {
		return this.values.AUTH_SESSION_TTL_SECONDS;
	}

	get trustedProxyCount(): number {
		return this.values.TRUST_PROXY;
	}

	get smtpHost(): string {
		return this.values.SMTP_HOST;
	}

	get smtpPort(): number {
		return this.values.SMTP_PORT;
	}

	get smtpSecure(): boolean {
		return this.values.SMTP_SECURE;
	}

	get smtpUser(): string {
		return this.values.SMTP_USER;
	}

	get smtpPassword(): string {
		return this.values.SMTP_PASSWORD;
	}

	get mailFrom(): string {
		return this.values.MAIL_FROM;
	}

	get corsOrigins(): true | string[] {
		if (this.values.CORS_ORIGIN === '*') {
			return true;
		}

		return this.values.CORS_ORIGIN.split(',')
			.map((origin) => origin.trim())
			.filter((origin) => origin.length > 0);
	}

	get databaseProvider(): DatabaseProvider {
		return this.values.DATABASE_PROVIDER;
	}

	get databaseUrl(): string {
		return this.values.DATABASE_URL;
	}

	get databasePoolMax(): number {
		return this.values.DATABASE_POOL_MAX;
	}

	get databaseConnectionTimeoutMs(): number {
		return this.values.DATABASE_CONNECTION_TIMEOUT_MS;
	}

	get databaseIdleTimeoutMs(): number {
		return this.values.DATABASE_IDLE_TIMEOUT_MS;
	}

	get databaseSslMode(): DatabaseSslMode {
		return this.values.DATABASE_SSL_MODE;
	}

	get publicAssetsDir(): string {
		return this.values.PUBLIC_ASSETS_DIR;
	}

	get frontendAssetsEnabled(): boolean {
		return this.values.FRONTEND_ASSETS_ENABLED;
	}

	get frontendSpaFallbackEnabled(): boolean {
		return this.values.FRONTEND_SPA_FALLBACK_ENABLED;
	}

	get frontendIndexFile(): string {
		return this.values.FRONTEND_INDEX_FILE;
	}

	get frontendAssetCacheSeconds(): number {
		return this.values.FRONTEND_ASSET_CACHE_SECONDS;
	}

	get releaseArtifactKind(): ReleaseArtifactKind {
		return this.values.RELEASE_ARTIFACT_KIND;
	}

	get releaseChannel(): string {
		return this.values.RELEASE_CHANNEL;
	}

	get releaseCommitSha(): string {
		return this.values.RELEASE_COMMIT_SHA;
	}

	get releaseBuildTime(): string {
		return this.values.RELEASE_BUILD_TIME;
	}

	get releaseRoot(): string {
		return this.values.RELEASE_ROOT;
	}

	get uploadsDir(): string {
		return this.values.UPLOADS_DIR;
	}

	get logsDir(): string {
		return this.values.LOGS_DIR;
	}

	get gitlabBaseUrl(): string {
		return this.values.GITLAB_BASE_URL;
	}

	get gitlabClientId(): string {
		return this.values.GITLAB_CLIENT_ID;
	}

	get gitlabClientSecret(): string {
		return this.values.GITLAB_CLIENT_SECRET;
	}

	/** Must match the redirect URI registered with GitLab. */
	get gitlabCallbackUrl(): string {
		if (this.values.GITLAB_CALLBACK_URL !== '') return this.values.GITLAB_CALLBACK_URL;
		const base = this.appPublicUrl.replace(/\/$/u, '');
		return `${base}/${this.apiRoutePrefix}/auth/gitlab/callback`;
	}

	get gitlabSuccessUrl(): string {
		return this.values.GITLAB_SUCCESS_URL;
	}

	get secretsEncryptionKey(): string {
		return this.values.SECRETS_ENCRYPTION_KEY;
	}

	get localStateDir(): string {
		return this.values.LOCAL_STATE_DIR;
	}

	get backupsDir(): string {
		return this.values.BACKUPS_DIR;
	}

	get logLevel(): RuntimeLogLevel {
		return this.values.LOG_LEVEL;
	}

	get logPretty(): boolean {
		return this.values.LOG_PRETTY;
	}

	get logRedactPaths(): readonly string[] {
		return this.values.LOG_REDACT_PATHS;
	}

	get websocketEnabled(): boolean {
		return this.values.WEBSOCKET_ENABLED;
	}

	get websocketPath(): string {
		return this.values.WEBSOCKET_PATH;
	}

	get collaborationPresenceTtlSeconds(): number {
		return this.values.COLLABORATION_PRESENCE_TTL_SECONDS;
	}

	get collaborationLockTtlSeconds(): number {
		return this.values.COLLABORATION_LOCK_TTL_SECONDS;
	}

	get validationPolicy(): ValidationPolicy {
		return this.values.VALIDATION_POLICY;
	}
}
