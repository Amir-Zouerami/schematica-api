import { z } from 'zod';

const nodeEnvValues = ['development', 'test', 'production'] as const;
const databaseProviderValues = ['sqlite', 'postgresql'] as const;
const databaseSslModeValues = ['disable', 'require', 'allow-unauthorized'] as const;
const authModeValues = ['development', 'local'] as const;
const validationPolicyValues = ['off', 'warn', 'strict'] as const;
const releaseArtifactKindValues = ['source', 'binary', 'docker'] as const;
const logLevelValues = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

const booleanFromEnv = z.preprocess((value) => {
	if (typeof value === 'boolean') return value;
	if (typeof value !== 'string') return value;
	const normalized = value.trim().toLowerCase();
	if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
	if (['false', '0', 'no', 'off'].includes(normalized)) return false;
	return value;
}, z.boolean());

const commaSeparatedListFromEnv = z.preprocess(
	(value) => {
		if (Array.isArray(value)) return value;
		if (typeof value !== 'string') return value;

		return value
			.split(',')
			.map((item) => item.trim())
			.filter((item) => item.length > 0);
	},
	z.array(z.string().min(1)),
);

/**
 * Runtime configuration contract. This schema is the only place where raw environment values are
 * converted into typed application settings, so downstream modules never need to parse process.env.
 */
export const envSchema = z.object({
	NODE_ENV: z.enum(nodeEnvValues).default('development'),
	PORT: z.coerce.number().int().positive().default(3000),
	HOST: z.string().min(1).default('0.0.0.0'),

	APP_NAME: z.string().min(1).default('Schematica'),
	APP_VERSION: z.string().min(1).default('3.0.0-alpha.1'),
	APP_PUBLIC_URL: z.string().url().default('http://localhost:3000'),
	APP_API_PREFIX: z.string().min(1).default('api'),
	APP_API_VERSION: z.string().min(1).default('v3'),
	API_DOCS_ENABLED: booleanFromEnv.default(true),
	API_DOCS_PATH: z.string().min(1).default('docs'),
	API_DOCS_JSON_PATH: z.string().min(1).default('docs-json'),

	CORS_ORIGIN: z.string().min(1).default('*'),
	/** How many reverse proxies in front are trusted to say where a request came from. */
	TRUST_PROXY: z.coerce.number().int().nonnegative().default(0),

	AUTH_MODE: z.enum(authModeValues).default('local'),
	AUTH_ALLOW_DEVELOPMENT_HEADERS: booleanFromEnv.default(false),
	AUTH_SESSION_TTL_SECONDS: z.coerce
		.number()
		.int()
		.positive()
		.default(60 * 60 * 24 * 14),

	DATABASE_PROVIDER: z.enum(databaseProviderValues).default('sqlite'),
	DATABASE_URL: z.string().min(1).default('file:./data/schematica.sqlite'),
	DATABASE_POOL_MAX: z.coerce.number().int().positive().default(10),
	DATABASE_CONNECTION_TIMEOUT_MS: z.coerce.number().int().positive().default(5_000),
	DATABASE_IDLE_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
	DATABASE_SSL_MODE: z.enum(databaseSslModeValues).default('disable'),

	PUBLIC_ASSETS_DIR: z.string().min(1).default('./public'),
	FRONTEND_ASSETS_ENABLED: booleanFromEnv.default(true),
	FRONTEND_SPA_FALLBACK_ENABLED: booleanFromEnv.default(true),
	FRONTEND_INDEX_FILE: z.string().min(1).default('index.html'),
	FRONTEND_ASSET_CACHE_SECONDS: z.coerce.number().int().nonnegative().default(31_536_000),
	RELEASE_ARTIFACT_KIND: z.enum(releaseArtifactKindValues).default('source'),
	RELEASE_CHANNEL: z.string().min(1).default('local'),
	RELEASE_COMMIT_SHA: z.string().default(''),
	RELEASE_BUILD_TIME: z.string().default(''),
	RELEASE_ROOT: z.string().default(''),
	UPLOADS_DIR: z.string().min(1).default('./data/uploads'),
	LOGS_DIR: z.string().min(1).default('./data/logs'),
	LOCAL_STATE_DIR: z.string().min(1).default('./data/state'),
	SECRETS_ENCRYPTION_KEY: z.string().default(''),
	GITLAB_BASE_URL: z.string().url().default('https://gitlab.com'),
	GITLAB_CLIENT_ID: z.string().default(''),
	GITLAB_CLIENT_SECRET: z.string().default(''),
	GITLAB_CALLBACK_URL: z.string().default(''),
	GITLAB_SUCCESS_URL: z.string().default('/auth/callback'),
	SMTP_HOST: z.string().default(''),
	SMTP_PORT: z.coerce.number().int().positive().default(587),
	/** True for implicit TLS, usually port 465. Otherwise STARTTLS is used when offered. */
	SMTP_SECURE: booleanFromEnv.default(false),
	SMTP_USER: z.string().default(''),
	SMTP_PASSWORD: z.string().default(''),
	MAIL_FROM: z.string().default(''),
	BACKUPS_DIR: z.string().min(1).default('./data/backups'),
	LOG_LEVEL: z.enum(logLevelValues).default('info'),
	LOG_PRETTY: booleanFromEnv.default(true),
	LOG_REDACT_PATHS: commaSeparatedListFromEnv.default([
		'req.headers.authorization',
		'request.headers.authorization',
		'headers.authorization',
		'password',
		'token',
		'accessToken',
		'refreshToken',
	]),

	WEBSOCKET_ENABLED: booleanFromEnv.default(true),
	WEBSOCKET_PATH: z.string().min(1).default('/socket.io'),
	COLLABORATION_PRESENCE_TTL_SECONDS: z.coerce.number().int().positive().default(45),
	COLLABORATION_LOCK_TTL_SECONDS: z.coerce.number().int().positive().default(120),

	VALIDATION_POLICY: z.enum(validationPolicyValues).default('warn'),
});

export type EnvSchema = z.infer<typeof envSchema>;
export type AuthMode = EnvSchema['AUTH_MODE'];
export type DatabaseProvider = EnvSchema['DATABASE_PROVIDER'];
export type DatabaseSslMode = EnvSchema['DATABASE_SSL_MODE'];
export type ValidationPolicy = EnvSchema['VALIDATION_POLICY'];
export type ReleaseArtifactKind = EnvSchema['RELEASE_ARTIFACT_KIND'];
export type RuntimeLogLevel = EnvSchema['LOG_LEVEL'];
