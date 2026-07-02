import { DomainError } from '@/shared/domain/domain-error';

/**
 * Raised when a parsed document is JSON-compatible but not usable as an OpenAPI document. This keeps
 * structural OpenAPI concerns in the core instead of scattering ad-hoc checks across importers.
 */
export class InvalidOpenApiDocumentError extends DomainError {
	constructor(message: string, details?: Record<string, unknown>) {
		super('DOMAIN_RULE_VIOLATION', message, details);
	}
}
