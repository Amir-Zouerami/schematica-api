import type { Logger } from 'pino';

import { Inject, Injectable, type LoggerService } from '@nestjs/common';

import type { ApplicationLogger } from './types/application-logger.interface';
import type { LoggerFields } from './types/logger-fields.type';

import { PINO_LOGGER } from './pino-logger.token';

/**
 * Nest-compatible logging adapter around the application's logging port. Nest framework logs and
 * business logs go through the same structured logger, while feature modules remain insulated from
 * the concrete Pino dependency.
 */
@Injectable()
export class AppLoggerService implements LoggerService, ApplicationLogger {
	constructor(@Inject(PINO_LOGGER) private readonly logger: Logger) {}

	child(context: string, fields: LoggerFields = {}): ApplicationLogger {
		return new ContextualLogger(this.logger.child({ ...fields, context }));
	}

	log(message: unknown, context?: string): void {
		this.write(
			'info',
			this.normalizeMessage(message),
			this.fieldsFromUnknown(message),
			context,
		);
	}

	error(message: unknown, traceOrFields?: string | LoggerFields, context?: string): void {
		const baseFields = this.fieldsFromUnknown(message);

		if (typeof traceOrFields === 'string') {
			const fields: LoggerFields = traceOrFields
				? { ...baseFields, trace: traceOrFields }
				: baseFields;
			this.write('error', this.normalizeMessage(message), fields, context);
			return;
		}

		this.write('error', this.normalizeMessage(message), { ...baseFields, ...traceOrFields });
	}

	warn(message: unknown, contextOrFields?: string | LoggerFields): void {
		this.writeWithContextOrFields('warn', message, contextOrFields);
	}

	debug(message: unknown, contextOrFields?: string | LoggerFields): void {
		this.writeWithContextOrFields('debug', message, contextOrFields);
	}

	verbose(message: unknown, contextOrFields?: string | LoggerFields): void {
		this.writeWithContextOrFields('trace', message, contextOrFields);
	}

	fatal(message: unknown, contextOrFields?: string | LoggerFields): void {
		this.writeWithContextOrFields('fatal', message, contextOrFields);
	}

	trace(message: string, fields: LoggerFields = {}): void {
		this.logger.trace(fields, message);
	}

	info(message: string, fields: LoggerFields = {}): void {
		this.logger.info(fields, message);
	}

	private normalizeMessage(message: unknown): string {
		if (typeof message === 'string') return message;
		if (message instanceof Error) return message.message;
		return 'Structured log message';
	}

	private fieldsFromUnknown(message: unknown): LoggerFields {
		if (message instanceof Error) {
			return { err: message };
		}

		if (typeof message === 'object' && message !== null) {
			return { value: message };
		}

		return {};
	}

	private writeWithContextOrFields(
		level: 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal',
		message: unknown,
		contextOrFields?: string | LoggerFields,
	): void {
		const baseFields = this.fieldsFromUnknown(message);
		const normalizedMessage = this.normalizeMessage(message);

		if (typeof contextOrFields === 'string') {
			this.write(level, normalizedMessage, baseFields, contextOrFields);
			return;
		}

		this.write(level, normalizedMessage, { ...baseFields, ...contextOrFields });
	}

	private write(
		level: 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal',
		message: string,
		fields: LoggerFields,
		context?: string,
	): void {
		const payload: LoggerFields = context ? { ...fields, context } : fields;

		switch (level) {
			case 'trace':
				this.logger.trace(payload, message);
				return;
			case 'debug':
				this.logger.debug(payload, message);
				return;
			case 'info':
				this.logger.info(payload, message);
				return;
			case 'warn':
				this.logger.warn(payload, message);
				return;
			case 'error':
				this.logger.error(payload, message);
				return;
			case 'fatal':
				this.logger.fatal(payload, message);
				return;
		}
	}
}

/**
 * Lightweight child logger used by use-cases that need a stable module/use-case context. It avoids
 * forcing callers to repeat the same context fields on every log event.
 */
class ContextualLogger implements ApplicationLogger {
	constructor(private readonly logger: Logger) {}

	child(context: string, fields: LoggerFields = {}): ApplicationLogger {
		return new ContextualLogger(this.logger.child({ ...fields, context }));
	}

	trace(message: string, fields: LoggerFields = {}): void {
		this.logger.trace(fields, message);
	}

	debug(message: string, fields: LoggerFields = {}): void {
		this.logger.debug(fields, message);
	}

	info(message: string, fields: LoggerFields = {}): void {
		this.logger.info(fields, message);
	}

	warn(message: string, fields: LoggerFields = {}): void {
		this.logger.warn(fields, message);
	}

	error(message: string, fields: LoggerFields = {}): void {
		this.logger.error(fields, message);
	}

	fatal(message: string, fields: LoggerFields = {}): void {
		this.logger.fatal(fields, message);
	}
}
