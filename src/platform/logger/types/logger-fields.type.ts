/**
 * Structured logging fields. Keep log context as data instead of string interpolation so production
 * log pipelines can filter by domain identifiers, request ids, and use-case names.
 */
export type LoggerFields = Readonly<Record<string, unknown>>;
