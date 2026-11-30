import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { type HttpApp, startHttpApp } from '../fixtures/http-app.fixture';

/** An installation under a dot folder, such as ~/.local/share/schematica. */
describe('the web app installed in a hidden folder', () => {
	const root = mkdtempSync(join(tmpdir(), 'schematica-web-'));
	const assets = join(root, '.local', 'public');
	let app: HttpApp;

	beforeAll(async () => {
		mkdirSync(assets, { recursive: true });
		writeFileSync(join(assets, 'index.html'), '<!doctype html><title>Schematica</title>');
		app = await startHttpApp({ PUBLIC_ASSETS_DIR: assets });
	});

	afterAll(async () => {
		await app.close();
		rmSync(root, { recursive: true, force: true });
	});

	it.each(['/', '/login', '/projects/1'])('still serves the page at %s', async (path) => {
		const reply = await app.call('GET', path, '', undefined, { accept: 'text/html' });

		expect(reply.status).toBe(200);
	});
});
