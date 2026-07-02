/**
 * Stable machine-readable code for domain failures. Codes should be specific enough for clients and
 * tests to branch on without parsing human-facing messages.
 */
export type DomainErrorCode =
	| 'DOMAIN_RULE_VIOLATION'
	| 'ENTITY_NOT_FOUND'
	| 'ENTITY_ALREADY_EXISTS'
	| 'CONCURRENCY_CONFLICT';
