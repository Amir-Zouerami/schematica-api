import { describe, expect, it } from 'vitest';

import { parseCliCommand, readBooleanFlag } from '@/platform/runtime/cli/cli-command';

describe('parseCliCommand', () => {
	it('defaults to serve when only flags are provided', () => {
		const parsed = parseCliCommand(['--port', '4000', '--data-dir=./runtime-data']);

		expect(parsed.command).toBe('serve');
		expect(parsed.flags).toEqual({ port: '4000', 'data-dir': './runtime-data' });
		expect(parsed.positional).toEqual([]);
	});

	it('parses explicit commands and boolean flags', () => {
		const parsed = parseCliCommand(['init-config', '--config', './config/.env', '--force']);

		expect(parsed.command).toBe('init-config');
		expect(parsed.flags).toEqual({ config: './config/.env', force: 'true' });
		expect(readBooleanFlag(parsed.flags, 'force')).toBe(true);
	});

	it('parses database-check command flags', () => {
		const parsed = parseCliCommand([
			'database-check',
			'--database-provider',
			'postgresql',
			'--database-ssl-mode=require',
		]);

		expect(parsed.command).toBe('database-check');
		expect(parsed.flags).toEqual({
			'database-provider': 'postgresql',
			'database-ssl-mode': 'require',
		});
	});

	it('parses production-check command flags', () => {
		const parsed = parseCliCommand(['production-check', '--strict', '--json']);

		expect(parsed.command).toBe('production-check');
		expect(parsed.flags).toEqual({ strict: 'true', json: 'true' });
		expect(readBooleanFlag(parsed.flags, 'strict')).toBe(true);
	});

	it('returns help for unknown positional commands', () => {
		const parsed = parseCliCommand(['unknown-command']);

		expect(parsed.command).toBe('help');
		expect(parsed.flags).toEqual({});
	});
});
