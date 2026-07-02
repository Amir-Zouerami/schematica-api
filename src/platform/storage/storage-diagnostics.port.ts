import type { StorageDiagnostics } from './types/storage-diagnostics.interface';

export const STORAGE_DIAGNOSTICS = Symbol('STORAGE_DIAGNOSTICS');

/**
 * Diagnostics-only storage port. Runtime reporting must not depend on the concrete storage adapter,
 * otherwise every future S3-compatible implementation would leak back into application modules.
 */
export interface StorageDiagnosticsReader {
	getDiagnostics(): StorageDiagnostics;
}
