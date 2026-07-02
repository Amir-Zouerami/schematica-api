import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { loadRuntimeEnvironment, parseEnvFile } from '@/platform/config/runtime-env-loader';

const envKeysTouchedByTests = [
	'PORT',
	'HOST',
	'APP_PUBLIC_URL',
	'DATABASE_PROVIDER',
	'DATABASE_URL',
	'LOCAL_STATE_DIR',
	'UPLOADS_DIR',
	'LOGS_DIR',
	'BACKUPS_DIR',
] as const;

const previousEnv = new Map<string, string | undefined>();

for (const key of envKeysTouchedByTests) {
	previousEnv.set(key, process.env[key]);
}

afterEach(() => {
	for (const key of envKeysTouchedByTests) {
		const previous = previousEnv.get(key);
		if (previous === undefined) delete process.env[key];
		else process.env[key] = previous;
	}
});

describe('parseEnvFile', () => {
	it('parses quoted values and ignores inline comments', () => {
		const parsed = parseEnvFile(
			[
				'# local config',
				'PORT=4000 # comment',
				'HOST="127.0.0.1"',
				"APP_NAME='Schematica Local'",
				'BAD LINE',
			].join('\n'),
		);

		expect(parsed.values).toEqual({
			PORT: '4000',
			HOST: '127.0.0.1',
			APP_NAME: 'Schematica Local',
		});
		expect(parsed.warnings).toEqual(['line 5 was ignored because it is not KEY=value.']);
	});
});

describe('loadRuntimeEnvironment', () => {
	it('loads config values without replacing already-exported environment variables', () => {
		const cwd = mkdtempSync(join(tmpdir(), 'schematica-env-'));
		writeFileSync(join(cwd, '.env'), 'PORT=4000\nHOST=127.0.0.1\n');
		process.env.PORT = '5000';

		try {
			const result = loadRuntimeEnvironment({ flags: {}, cwd });

			expect(result.configLoaded).toBe(true);
			expect(process.env.PORT).toBe('5000');
			expect(process.env.HOST).toBe('127.0.0.1');
		} finally {
			rmSync(cwd, { recursive: true, force: true });
		}
	});

	it('applies CLI flags and data-dir overrides after config loading', () => {
		const cwd = mkdtempSync(join(tmpdir(), 'schematica-env-'));
		writeFileSync(join(cwd, '.env'), 'PORT=4000\nDATABASE_PROVIDER=sqlite\n');

		try {
			loadRuntimeEnvironment({
				flags: { port: '7000', 'data-dir': './runtime-data' },
				cwd,
			});

			expect(process.env.PORT).toBe('7000');
			expect(process.env.LOCAL_STATE_DIR).toBe(join(cwd, 'runtime-data', 'state'));
			expect(process.env.UPLOADS_DIR).toBe(join(cwd, 'runtime-data', 'uploads'));
			expect(process.env.LOGS_DIR).toBe(join(cwd, 'runtime-data', 'logs'));
			expect(process.env.BACKUPS_DIR).toBe(join(cwd, 'runtime-data', 'backups'));
			expect(process.env.DATABASE_URL).toBe(
				`file:${join(cwd, 'runtime-data', 'data', 'schematica.sqlite')}`,
			);
		} finally {
			rmSync(cwd, { recursive: true, force: true });
		}
	});
});
