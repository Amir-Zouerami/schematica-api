import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';

/**
 * Runs before every test file. Booting the application reads `.env`, which points at the developer's
 * own database and state, so every location is moved to a throwaway directory first.
 */
const directory = mkdtempSync(join(tmpdir(), 'schematica-test-'));

Object.assign(process.env, {
	DATABASE_PROVIDER: 'sqlite',
	DATABASE_URL: `file:${join(directory, 'test.sqlite')}`,
	UPLOADS_DIR: join(directory, 'uploads'),
	LOGS_DIR: join(directory, 'logs'),
	LOCAL_STATE_DIR: join(directory, 'state'),
	BACKUPS_DIR: join(directory, 'backups'),
});

process.once('exit', () => rmSync(directory, { recursive: true, force: true }));
