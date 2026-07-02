import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export interface RuntimeEnvironmentLoadOptions {
	readonly configPath?: string;
	readonly flags: Readonly<Record<string, string>>;
	readonly cwd?: string;
}

export interface RuntimeEnvironmentLoadResult {
	readonly configPath: string;
	readonly configLoaded: boolean;
	readonly appliedKeys: readonly string[];
	readonly warnings: readonly string[];
}

const flagToEnvKey: Readonly<Record<string, string>> = {
	port: 'PORT',
	host: 'HOST',
	'public-url': 'APP_PUBLIC_URL',
	'api-docs-enabled': 'API_DOCS_ENABLED',
	'api-docs-path': 'API_DOCS_PATH',
	'api-docs-json-path': 'API_DOCS_JSON_PATH',
	'public-assets-dir': 'PUBLIC_ASSETS_DIR',
	'release-root': 'RELEASE_ROOT',
	'database-provider': 'DATABASE_PROVIDER',
	'database-url': 'DATABASE_URL',
	'database-pool-max': 'DATABASE_POOL_MAX',
	'database-connection-timeout-ms': 'DATABASE_CONNECTION_TIMEOUT_MS',
	'database-idle-timeout-ms': 'DATABASE_IDLE_TIMEOUT_MS',
	'database-ssl-mode': 'DATABASE_SSL_MODE',
	'validation-policy': 'VALIDATION_POLICY',
	'cors-origin': 'CORS_ORIGIN',
	'auth-mode': 'AUTH_MODE',
};

export function loadRuntimeEnvironment(
	options: RuntimeEnvironmentLoadOptions,
): RuntimeEnvironmentLoadResult {
	const cwd = options.cwd ?? process.cwd();
	const configPath = resolve(cwd, options.configPath ?? options.flags.config ?? '.env');
	const warnings: string[] = [];
	const appliedKeys = new Set<string>();
	let configLoaded = false;

	if (existsSync(configPath)) {
		const parsed = parseEnvFile(readFileSync(configPath, 'utf8'));
		for (const [key, value] of Object.entries(parsed.values)) {
			if (process.env[key] === undefined) {
				process.env[key] = value;
				appliedKeys.add(key);
			}
		}
		warnings.push(...parsed.warnings.map((warning) => `${configPath}: ${warning}`));
		configLoaded = true;
	}

	const dataDir = readTrimmedFlag(options.flags, 'data-dir');
	if (dataDir !== undefined) {
		applyDataDirectory(resolve(cwd, dataDir), appliedKeys, options.flags);
	}

	for (const [flagName, envKey] of Object.entries(flagToEnvKey)) {
		const value = readTrimmedFlag(options.flags, flagName);
		if (value === undefined) continue;
		process.env[envKey] = value;
		appliedKeys.add(envKey);
	}

	return {
		configPath,
		configLoaded,
		appliedKeys: [...appliedKeys].sort((left, right) => left.localeCompare(right)),
		warnings,
	};
}

export function parseEnvFile(content: string): {
	readonly values: Readonly<Record<string, string>>;
	readonly warnings: readonly string[];
} {
	const values: Record<string, string> = {};
	const warnings: string[] = [];
	const lines = content.split(/\r?\n/u);

	for (let index = 0; index < lines.length; index += 1) {
		const lineNumber = index + 1;
		const line = lines[index]?.trim() ?? '';
		if (line.length === 0 || line.startsWith('#')) continue;

		const normalizedLine = line.startsWith('export ')
			? line.slice('export '.length).trim()
			: line;
		const equalsIndex = normalizedLine.indexOf('=');
		if (equalsIndex <= 0) {
			warnings.push(`line ${lineNumber} was ignored because it is not KEY=value.`);
			continue;
		}

		const key = normalizedLine.slice(0, equalsIndex).trim();
		if (!/^[A-Z][A-Z0-9_]*$/u.test(key)) {
			warnings.push(`line ${lineNumber} has invalid environment key "${key}".`);
			continue;
		}

		values[key] = normalizeEnvValue(normalizedLine.slice(equalsIndex + 1).trim());
	}

	return { values, warnings };
}

function applyDataDirectory(
	absoluteDataDir: string,
	appliedKeys: Set<string>,
	flags: Readonly<Record<string, string>>,
): void {
	process.env.LOCAL_STATE_DIR = resolve(absoluteDataDir, 'state');
	process.env.UPLOADS_DIR = resolve(absoluteDataDir, 'uploads');
	process.env.LOGS_DIR = resolve(absoluteDataDir, 'logs');
	process.env.BACKUPS_DIR = resolve(absoluteDataDir, 'backups');
	appliedKeys.add('LOCAL_STATE_DIR');
	appliedKeys.add('UPLOADS_DIR');
	appliedKeys.add('LOGS_DIR');
	appliedKeys.add('BACKUPS_DIR');

	const provider = (process.env.DATABASE_PROVIDER ?? 'sqlite').trim().toLowerCase();
	if (provider !== 'postgresql' && readTrimmedFlag(flags, 'database-url') === undefined) {
		process.env.DATABASE_URL = `file:${resolve(absoluteDataDir, 'data', 'schematica.sqlite')}`;
		appliedKeys.add('DATABASE_URL');
	}
}

function normalizeEnvValue(value: string): string {
	if (value.length < 2) return value;
	const quote = value[0];
	if ((quote !== '"' && quote !== "'") || value.at(-1) !== quote)
		return stripInlineComment(value);
	const unquoted = value.slice(1, -1);
	return quote === '"' ? unescapeDoubleQuotedValue(unquoted) : unquoted;
}

function stripInlineComment(value: string): string {
	const hashIndex = value.search(/\s#/u);
	return hashIndex === -1 ? value : value.slice(0, hashIndex).trimEnd();
}

function unescapeDoubleQuotedValue(value: string): string {
	return value
		.replaceAll('\\n', '\n')
		.replaceAll('\\r', '\r')
		.replaceAll('\\t', '\t')
		.replaceAll('\\"', '"')
		.replaceAll('\\\\', '\\');
}

function readTrimmedFlag(
	flags: Readonly<Record<string, string>>,
	name: string,
): string | undefined {
	const value = flags[name];
	if (value === undefined) return undefined;
	const normalized = value.trim();
	return normalized.length === 0 ? undefined : normalized;
}

export function resolveParentDirectory(path: string): string {
	return dirname(resolve(process.cwd(), path));
}
