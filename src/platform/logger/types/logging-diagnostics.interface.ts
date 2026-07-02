import type { RuntimeLogLevel } from '@/platform/config/env.schema';

/**
 * Public diagnostics view for logging. Redaction paths are intentionally counted rather than
 * returned because they can reveal internal naming conventions for sensitive fields.
 */
export interface LoggingDiagnostics {
	readonly level: RuntimeLogLevel;
	readonly pretty: boolean;
	readonly logsDir: string;
	readonly redactionPathCount: number;
}
