import { describe, expect, it } from 'vitest';

import type { EnvService } from '@/platform/config/env.service';

import { createPinoLogger } from '@/platform/logger/pino-logger.factory';

const env: Pick<
	EnvService,
	| 'appName'
	| 'appVersion'
	| 'isDevelopment'
	| 'logLevel'
	| 'logPretty'
	| 'logRedactPaths'
	| 'nodeEnv'
> = {
	appName: 'Schematica',
	appVersion: '3.0.0',
	isDevelopment: true,
	logLevel: 'silent',
	logPretty: true,
	logRedactPaths: [],
	nodeEnv: 'development',
};

describe('the process logger', () => {
	// `bun install --production` leaves out pino-pretty, and NODE_ENV defaults to development.
	it('writes plain logs, rather than failing to start, without the prettifier', () => {
		const logger = createPinoLogger(env as EnvService, () => {
			throw new Error("Cannot find module 'pino-pretty'");
		});

		expect(logger.level).toBe('silent');
	});

	it('prettifies when the prettifier is there', () => {
		const asked: string[] = [];

		createPinoLogger(env as EnvService, (name) => {
			asked.push(name);
			return name;
		});

		expect(asked).toEqual(['pino-pretty']);
	});
});
