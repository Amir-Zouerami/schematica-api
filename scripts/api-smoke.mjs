#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = parseArgs(process.argv.slice(2));
const host = args.host ?? '127.0.0.1';
const port = Number.parseInt(args.port ?? '39173', 10);
const timeoutMs = Number.parseInt(args['timeout-ms'] ?? '15000', 10);

if (!Number.isInteger(port) || port <= 0 || port > 65_535) {
	throw new Error(`Invalid smoke-test port "${args.port ?? ''}".`);
}

if (!Number.isInteger(timeoutMs) || timeoutMs < 1000) {
	throw new Error(`Invalid smoke-test timeout "${args['timeout-ms'] ?? ''}".`);
}

const dataDir = await mkdtemp(join(tmpdir(), 'schematica-api-smoke-'));
const appProcess = spawn(
	'node',
	['dist/main.js', 'serve', '--host', host, '--port', String(port)],
	{
		stdio: ['ignore', 'pipe', 'pipe'],
		env: {
			...process.env,
			NODE_ENV: 'test',
			HOST: host,
			PORT: String(port),
			APP_PUBLIC_URL: `http://${host}:${port}`,
			API_DOCS_ENABLED: 'true',
			API_DOCS_PATH: 'docs',
			API_DOCS_JSON_PATH: 'docs-json',
			AUTH_MODE: 'development',
			AUTH_ALLOW_DEVELOPMENT_HEADERS: 'true',
			FRONTEND_ASSETS_ENABLED: 'false',
			FRONTEND_SPA_FALLBACK_ENABLED: 'false',
			LOG_LEVEL: 'warn',
			LOG_PRETTY: 'false',
			DATABASE_PROVIDER: 'sqlite',
			DATABASE_URL: `file:${join(dataDir, 'data', 'schematica.sqlite')}`,
			LOCAL_STATE_DIR: join(dataDir, 'state'),
			UPLOADS_DIR: join(dataDir, 'uploads'),
			LOGS_DIR: join(dataDir, 'logs'),
			BACKUPS_DIR: join(dataDir, 'backups'),
		},
	},
);

let stdout = '';
let stderr = '';
appProcess.stdout.setEncoding('utf8');
appProcess.stderr.setEncoding('utf8');
appProcess.stdout.on('data', (chunk) => {
	stdout += chunk;
});
appProcess.stderr.on('data', (chunk) => {
	stderr += chunk;
});

try {
	await waitForEndpoint(`http://${host}:${port}/api/v3/health`, timeoutMs);
	await assertJsonEndpoint(`http://${host}:${port}/api/v3/health`, (payload) => {
		if (!isObject(payload) || payload.status !== 'ok') {
			throw new Error('Health endpoint did not return status ok.');
		}
	});
	await assertJsonEndpoint(`http://${host}:${port}/api/v3/system/info`, (payload) => {
		if (!isObject(payload) || !isObject(payload.application) || !isObject(payload.features)) {
			throw new Error('System info endpoint did not return bootstrap metadata.');
		}
		if (!isObject(payload.api) || !isObject(payload.api.contracts)) {
			throw new Error('System info endpoint did not expose API contract metadata.');
		}
		if (payload.api.contracts.requestIdHeader !== 'x-request-id') {
			throw new Error('System info endpoint exposed an unexpected requestIdHeader contract.');
		}
		if (payload.api.contracts.activeDocumentEtagField !== 'etag') {
			throw new Error(
				'System info endpoint exposed an unexpected active document ETag field.',
			);
		}
		if (!isObject(payload.api.contracts.cors)) {
			throw new Error('System info endpoint did not expose CORS contract metadata.');
		}
		assertStringArrayIncludes(
			payload.api.contracts.cors.allowedRequestHeaders,
			'if-match',
			'system CORS allowed request headers',
		);
		assertStringArrayIncludes(
			payload.api.contracts.cors.exposedResponseHeaders,
			'etag',
			'system CORS exposed response headers',
		);
		if (payload.features.websocketOptional !== true) {
			throw new Error('System info endpoint did not expose websocketOptional=true.');
		}
	});
	await assertCorsContract(`http://${host}:${port}/api/v3/system/info`);
	await assertJsonEndpoint(`http://${host}:${port}/api/v3/docs-json`, (payload) => {
		if (!isObject(payload) || typeof payload.openapi !== 'string') {
			throw new Error('Swagger JSON endpoint did not return an OpenAPI document.');
		}
	});
	console.log(
		'API smoke check passed: health, system info, Swagger JSON, and CORS contracts are reachable.',
	);
} catch (error) {
	const message = error instanceof Error ? error.message : 'Unknown smoke-test failure.';
	console.error(message);
	if (stdout.trim().length > 0) {
		console.error('\n--- server stdout ---\n' + stdout.trim());
	}
	if (stderr.trim().length > 0) {
		console.error('\n--- server stderr ---\n' + stderr.trim());
	}
	process.exitCode = 1;
} finally {
	appProcess.kill('SIGTERM');
	await waitForExit(appProcess, 2000);
	await rm(dataDir, { recursive: true, force: true });
}

function parseArgs(tokens) {
	const parsed = {};
	for (let index = 0; index < tokens.length; index += 1) {
		const token = tokens[index];
		if (token === undefined || !token.startsWith('--')) continue;
		const withoutPrefix = token.slice(2);
		const equalsIndex = withoutPrefix.indexOf('=');
		if (equalsIndex !== -1) {
			parsed[withoutPrefix.slice(0, equalsIndex)] = withoutPrefix.slice(equalsIndex + 1);
			continue;
		}
		const next = tokens[index + 1];
		if (next !== undefined && !next.startsWith('--')) {
			parsed[withoutPrefix] = next;
			index += 1;
			continue;
		}
		parsed[withoutPrefix] = 'true';
	}
	return parsed;
}

async function waitForEndpoint(url, timeout) {
	const deadline = Date.now() + timeout;
	let lastError = null;
	while (Date.now() < deadline) {
		try {
			const response = await fetch(url);
			if (response.ok) return;
			lastError = new Error(`HTTP ${response.status} from ${url}.`);
		} catch (error) {
			lastError = error;
		}
		await sleep(150);
	}
	const detail = lastError instanceof Error ? ` Last error: ${lastError.message}` : '';
	throw new Error(`Timed out waiting for ${url}.${detail}`);
}

async function assertCorsContract(url) {
	const origin = 'http://schematica-frontend-smoke.localhost';
	const preflight = await fetch(url, {
		method: 'OPTIONS',
		headers: {
			Origin: origin,
			'Access-Control-Request-Method': 'PUT',
			'Access-Control-Request-Headers': 'content-type,if-match,x-request-id',
		},
	});
	if (!preflight.ok) {
		throw new Error(`Expected successful CORS preflight from ${url}, got ${preflight.status}.`);
	}
	const allowedHeaders = splitHeader(preflight.headers.get('access-control-allow-headers'));
	for (const requiredHeader of ['content-type', 'if-match', 'x-request-id']) {
		if (!allowedHeaders.includes(requiredHeader)) {
			throw new Error(`CORS preflight did not allow ${requiredHeader}.`);
		}
	}

	const response = await fetch(url, { headers: { Origin: origin } });
	if (!response.ok) {
		throw new Error(`Expected CORS GET 2xx from ${url}, got ${response.status}.`);
	}
	const exposedHeaders = splitHeader(response.headers.get('access-control-expose-headers'));
	for (const requiredHeader of [
		'x-request-id',
		'x-schematica-api-contract',
		'x-schematica-version',
		'etag',
	]) {
		if (!exposedHeaders.includes(requiredHeader)) {
			throw new Error(`CORS response did not expose ${requiredHeader}.`);
		}
	}
}

async function assertJsonEndpoint(url, assertPayload) {
	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(`Expected HTTP 2xx from ${url}, got ${response.status}.`);
	}
	const requestId = response.headers.get('x-request-id');
	if (requestId === null || requestId.trim().length === 0) {
		throw new Error(`Expected x-request-id response header from ${url}.`);
	}
	const contractVersion = response.headers.get('x-schematica-api-contract');
	if (contractVersion !== 'backend-alpha-v1') {
		throw new Error(`Expected x-schematica-api-contract=backend-alpha-v1 from ${url}.`);
	}
	const payload = await response.json();
	assertPayload(payload);
}

function assertStringArrayIncludes(value, expected, label) {
	if (!Array.isArray(value) || !value.every((item) => typeof item === 'string')) {
		throw new Error(`${label} did not expose a string array.`);
	}
	if (!value.map((item) => item.toLowerCase()).includes(expected)) {
		throw new Error(`${label} did not include ${expected}.`);
	}
}

function splitHeader(value) {
	if (value === null) return [];
	return value
		.split(',')
		.map((item) => item.trim().toLowerCase())
		.filter((item) => item.length > 0);
}

function isObject(value) {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sleep(ms) {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}

function waitForExit(child, timeout) {
	return new Promise((resolve) => {
		let done = false;
		const timer = setTimeout(() => {
			if (done) return;
			done = true;
			child.kill('SIGKILL');
			resolve();
		}, timeout);
		child.once('exit', () => {
			if (done) return;
			done = true;
			clearTimeout(timer);
			resolve();
		});
	});
}
