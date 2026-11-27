import 'reflect-metadata';

import type { NestExpressApplication } from '@nestjs/platform-express';

import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';

import { AppModule } from './app.module';
import { AddSamplesToEmptyAccountsUseCase } from './modules/samples/application/use-cases/add-samples-to-empty-accounts.use-case';
import { EnvService } from './platform/config/env.service';
import { loadRuntimeEnvironment } from './platform/config/runtime-env-loader';
import { schemaMigrations } from './platform/database/migrations';
import { migrateDatabase } from './platform/database/migrations/migrate';
import { createSqlDatabase } from './platform/database/sql/create-sql-database';
import { buildProductionReadinessReport } from './platform/deployment/production-readiness-check';
import { FrontendAssetsService } from './platform/frontend/frontend-assets.service';
import { registerFrontendAssets } from './platform/frontend/register-frontend-assets';
import {
	corsAllowedRequestHeaders,
	corsExposedResponseHeaders,
} from './platform/http/api-contract.constants';
import { AppLoggerService } from './platform/logger/app-logger.service';
import { setupSwagger } from './platform/openapi/swagger.setup';
import { ReleaseInfoService } from './platform/release/release-info.service';
import { parseCliCommand, readBooleanFlag } from './platform/runtime/cli/cli-command';
import { cliHelpText } from './platform/runtime/cli/help-text';

const maximumRequestBody = '12mb';

interface HealthcheckResult {
	readonly ok: boolean;
	readonly statusCode: number | null;
	readonly message: string;
}

void runMain(process.argv.slice(2));

export async function runMain(argv: readonly string[]): Promise<void> {
	try {
		const parsed = parseCliCommand(argv);

		switch (parsed.command) {
			case 'serve':
				await serve(parsed.flags);
				return;
			case 'healthcheck':
				await healthcheck(parsed.flags);
				return;
			case 'database-check':
				await databaseCheck(parsed.flags);
				return;
			case 'add-samples':
				await addSamples(parsed.flags);
				return;
			case 'production-check':
				productionCheck(parsed.flags);
				return;
			case 'init-config':
				initConfig(parsed.flags);
				return;
			case 'help':
				process.stdout.write(cliHelpText);
				return;
		}
	} catch (error: unknown) {
		const message = error instanceof Error ? error.message : 'Unknown startup error.';
		process.stderr.write(`${message}\n`);
		process.exitCode = 1;
	}
}

function productionCheck(flags: Readonly<Record<string, string>>): void {
	loadRuntimeEnvironment({ flags });
	const env = new EnvService();
	const releaseInfo = new ReleaseInfoService(env);
	const strict = readBooleanFlag(flags, 'strict');
	const report = buildProductionReadinessReport(env, releaseInfo, { strict });

	if (readBooleanFlag(flags, 'json')) {
		process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
	} else {
		writeProductionReadinessReport(report, strict);
	}

	if (!report.strictOk) {
		process.exitCode = 1;
	}
}

function writeProductionReadinessReport(
	report: ReturnType<typeof buildProductionReadinessReport>,
	strict: boolean,
): void {
	process.stdout.write(
		`Production readiness check ${report.strictOk ? 'passed' : 'failed'}: ` +
			`${String(report.errorCount)} errors, ${String(report.warningCount)} warnings, ` +
			`${String(report.infoCount)} info.\n`,
	);

	for (const check of report.checks) {
		process.stdout.write(
			`[${check.severity.toUpperCase()}] ${check.code}: ${check.message}\n` +
				`  ${check.remediation}\n`,
		);
	}

	if (strict && report.warningCount > 0 && report.errorCount === 0) {
		process.stdout.write('Strict mode treats warnings as failures.\n');
	}
}

async function databaseCheck(flags: Readonly<Record<string, string>>): Promise<void> {
	loadRuntimeEnvironment({ flags });
	const env = new EnvService();
	const database = createSqlDatabase({
		provider: env.databaseProvider,
		url: env.databaseUrl,
		workingDirectory: process.cwd(),
		postgres: {
			poolMax: env.databasePoolMax,
			connectionTimeoutMs: env.databaseConnectionTimeoutMs,
			idleTimeoutMs: env.databaseIdleTimeoutMs,
			sslMode: env.databaseSslMode,
		},
	});

	try {
		const migration = await migrateDatabase(database, schemaMigrations);
		const applied =
			migration.appliedVersions.length === 0
				? 'none'
				: migration.appliedVersions.map(String).join(',');
		process.stdout.write(
			`Database check passed for ${database.dialect}. ` +
				`schemaVersion=${String(migration.currentVersion)} appliedMigrations=${applied} location=${database.location}\n`,
		);
	} finally {
		await database.close();
	}
}

async function addSamples(flags: Readonly<Record<string, string>>): Promise<void> {
	loadRuntimeEnvironment({ flags });
	const context = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
	try {
		const { accounts } = await context.get(AddSamplesToEmptyAccountsUseCase).execute();
		process.stdout.write(`Added sample projects to ${String(accounts)} account(s).\n`);
	} finally {
		await context.close();
	}
}

function assertProductionServeConfiguration(env: EnvService): void {
	if (!env.isProduction) return;

	const releaseInfo = new ReleaseInfoService(env);
	const report = buildProductionReadinessReport(env, releaseInfo);
	if (report.ok) return;

	const errorCodes = report.checks
		.filter((check) => check.severity === 'error')
		.map((check) => check.code)
		.join(', ');
	throw new Error(
		`Unsafe production configuration. Run production-check for details. Blocking errors: ${errorCodes}.`,
	);
}

async function serve(flags: Readonly<Record<string, string>>): Promise<void> {
	const envLoad = loadRuntimeEnvironment({ flags });
	const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
	const env = app.get(EnvService);
	const appLogger = app.get(AppLoggerService);
	const frontendAssets = app.get(FrontendAssetsService);

	assertProductionServeConfiguration(env);

	app.useLogger(appLogger);
	// Whole OpenAPI documents and profile pictures arrive as JSON, far above the 100 KB default.
	app.useBodyParser('json', { limit: maximumRequestBody });
	app.enableCors({
		origin: env.corsOrigins,
		credentials: env.corsOrigins !== true,
		allowedHeaders: [...corsAllowedRequestHeaders],
		exposedHeaders: [...corsExposedResponseHeaders],
	});
	app.useGlobalPipes(
		new ValidationPipe({
			transform: true,
			whitelist: true,
			forbidNonWhitelisted: false,
		}),
	);
	app.setGlobalPrefix(env.apiRoutePrefix);
	setupSwagger(app, env);
	app.enableShutdownHooks();

	registerFrontendAssets(app, env, frontendAssets, appLogger.child('FrontendAssets'));

	for (const warning of envLoad.warnings) {
		appLogger.warn(warning, { label: 'runtime_config' });
	}

	await app.listen(env.port, env.host);
	appLogger.info('Schematica API is listening.', {
		host: env.host,
		port: env.port,
		apiRoutePrefix: env.apiRoutePrefix,
		apiDocsEnabled: env.apiDocsEnabled,
		apiDocsPath: env.apiDocsEnabled ? env.apiDocsRoutePath : null,
		configPath: envLoad.configPath,
		configLoaded: envLoad.configLoaded,
	});
}

async function healthcheck(flags: Readonly<Record<string, string>>): Promise<void> {
	loadRuntimeEnvironment({ flags });
	const env = new EnvService();
	const result = await runHttpHealthcheck(flags.url ?? buildDefaultHealthcheckUrl(env));

	if (!result.ok) {
		process.stderr.write(`${result.message}\n`);
		process.exitCode = 1;
		return;
	}

	process.stdout.write(`${result.message}\n`);
}

async function runHttpHealthcheck(url: string): Promise<HealthcheckResult> {
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), 4_000);

	try {
		const response = await fetch(url, { signal: controller.signal });
		if (!response.ok) {
			return {
				ok: false,
				statusCode: response.status,
				message: `Healthcheck failed with HTTP ${response.status} for ${url}.`,
			};
		}

		return {
			ok: true,
			statusCode: response.status,
			message: `Healthcheck passed for ${url}.`,
		};
	} catch (error: unknown) {
		const message = error instanceof Error ? error.message : 'unknown request error';
		return {
			ok: false,
			statusCode: null,
			message: `Healthcheck request failed for ${url}: ${message}.`,
		};
	} finally {
		clearTimeout(timeout);
	}
}

function buildDefaultHealthcheckUrl(env: EnvService): string {
	return `http://127.0.0.1:${env.port}/${env.apiRoutePrefix}/health`;
}

function initConfig(flags: Readonly<Record<string, string>>): void {
	const configPath = resolve(process.cwd(), flags.config ?? '.env');
	if (existsSync(configPath) && !readBooleanFlag(flags, 'force')) {
		throw new Error(
			`Config file already exists at ${configPath}. Pass --force to overwrite it.`,
		);
	}

	mkdirSync(dirname(configPath), { recursive: true });
	writeFileSync(configPath, readDefaultConfigTemplate());
	process.stdout.write(`Wrote Schematica config to ${configPath}\n`);
}

function readDefaultConfigTemplate(): string {
	const examplePath = resolve(process.cwd(), '.env.example');
	if (existsSync(examplePath)) {
		return readFileSync(examplePath, 'utf8');
	}

	return [
		'NODE_ENV=production',
		'PORT=3000',
		'HOST=0.0.0.0',
		'APP_NAME=Schematica',
		'APP_VERSION=3.0.0-alpha.1',
		'APP_PUBLIC_URL=http://localhost:3000',
		'APP_API_PREFIX=api',
		'APP_API_VERSION=v3',
		'API_DOCS_ENABLED=true',
		'API_DOCS_PATH=docs',
		'API_DOCS_JSON_PATH=docs-json',
		'CORS_ORIGIN=*',
		'DATABASE_PROVIDER=sqlite',
		'DATABASE_URL=file:./data/schematica.sqlite',
		'DATABASE_POOL_MAX=10',
		'DATABASE_CONNECTION_TIMEOUT_MS=5000',
		'DATABASE_IDLE_TIMEOUT_MS=10000',
		'DATABASE_SSL_MODE=disable',
		'PUBLIC_ASSETS_DIR=./public',
		'LOCAL_STATE_DIR=./data/state',
		'UPLOADS_DIR=./data/uploads',
		'LOGS_DIR=./data/logs',
		'',
	].join('\n');
}
