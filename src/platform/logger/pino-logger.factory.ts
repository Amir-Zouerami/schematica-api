import pino, { type Logger, type LoggerOptions, type TransportSingleOptions } from 'pino';

import type { EnvService } from '../config/env.service';

/**
 * Creates the process-wide structured logger. Development prettification is intentionally kept out
 * of production so deployed logs stay machine-readable and cheap to ship to observability systems.
 */
export function createPinoLogger(env: EnvService): Logger {
	const options: LoggerOptions = {
		level: env.logLevel,
		base: {
			service: env.appName,
			version: env.appVersion,
			environment: env.nodeEnv,
		},
		redact: {
			paths: [...env.logRedactPaths],
			censor: '[REDACTED]',
		},
		timestamp: pino.stdTimeFunctions.isoTime,
	};

	if (env.logPretty && env.isDevelopment) {
		const transport: TransportSingleOptions = {
			target: 'pino-pretty',
			options: {
				colorize: true,
				ignore: 'pid,hostname',
				singleLine: false,
				translateTime: 'SYS:standard',
			},
		};

		return pino({ ...options, transport });
	}

	return pino(options);
}
