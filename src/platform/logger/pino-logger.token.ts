/**
 * Injection token for the concrete Pino logger. Feature code should inject AppLoggerService or an
 * application-level logging port instead of depending on this token directly.
 */
export const PINO_LOGGER = Symbol('PINO_LOGGER');
