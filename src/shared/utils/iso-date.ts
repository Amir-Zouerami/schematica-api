/**
 * Returns an ISO timestamp. Centralizing this keeps DTO snapshots deterministic in tests when this
 * helper is later mocked at the module boundary.
 */
export function nowIso(): string {
	return new Date().toISOString();
}
