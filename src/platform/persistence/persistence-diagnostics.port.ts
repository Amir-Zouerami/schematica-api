import type { JsonStoreDiagnostics } from './types/json-store-diagnostics.interface';

export const PERSISTENCE_DIAGNOSTICS = Symbol('PERSISTENCE_DIAGNOSTICS');

/**
 * Diagnostics-only persistence port. Backup, restore, and collection statistics stay behind the
 * persistence platform boundary even while the first durable adapter is JSON-file based.
 */
export interface PersistenceDiagnosticsReader {
	getDiagnostics(): Promise<JsonStoreDiagnostics>;
}
