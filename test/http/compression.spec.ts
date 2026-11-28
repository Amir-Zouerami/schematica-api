import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { type HttpApp, startHttpApp } from '../fixtures/http-app.fixture';

describe('sending the web app', () => {
	const directory = mkdtempSync(join(tmpdir(), 'schematica-assets-'));
	let app: HttpApp;

	beforeAll(async () => {
		mkdirSync(join(directory, 'assets'));
		writeFileSync(join(directory, 'index.html'), '<!doctype html><title>t</title>');
		writeFileSync(join(directory, 'assets', 'app.js'), 'const value = 1;\n'.repeat(5_000));
		app = await startHttpApp({ PUBLIC_ASSETS_DIR: directory });
	});

	afterAll(async () => {
		await app.close();
		rmSync(directory, { recursive: true, force: true });
	});

	const get = (path: string) =>
		app.call('GET', path, '', undefined, { 'accept-encoding': 'gzip' });

	it('compresses its files', async () => {
		const reply = await get('/assets/app.js');

		expect(reply.status).toBe(200);
		expect(reply.headers.get('content-encoding')).toBe('gzip');
	});

	// Compressing answers that mix secrets with text a caller chose can leak the secrets.
	it('leaves API answers as they are', async () => {
		const reply = await get('/system/info');

		expect(reply.status).toBe(200);
		expect(reply.headers.get('content-encoding')).toBeNull();
	});
});
