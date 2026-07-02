import type { LoggerFields } from './logger-fields.type';

/**
 * Application logging port used by use-cases and infrastructure code. This keeps Pino behind a
 * platform boundary and avoids leaking a concrete logger API into the domain/application layers.
 */
export interface ApplicationLogger {
	child(context: string, fields?: LoggerFields): ApplicationLogger;
	trace(message: string, fields?: LoggerFields): void;
	debug(message: string, fields?: LoggerFields): void;
	info(message: string, fields?: LoggerFields): void;
	warn(message: string, fields?: LoggerFields): void;
	error(message: string, fields?: LoggerFields): void;
	fatal(message: string, fields?: LoggerFields): void;
}
