import { DomainError } from '@/shared/domain/domain-error';

import type { CurrentApiDocumentState } from './types/current-api-document-state.interface';

/**
 * Domain wrapper for the active API document of a project. It enforces the revision invariant used
 * by optimistic concurrency before state reaches persistence adapters.
 */
export class CurrentApiDocument {
	private constructor(private readonly state: CurrentApiDocumentState) {}

	static create(state: CurrentApiDocumentState): CurrentApiDocument {
		if (!Number.isInteger(state.revision) || state.revision < 1) {
			throw new DomainError(
				'DOMAIN_RULE_VIOLATION',
				'Current API document revision must be a positive integer.',
			);
		}

		if (state.importedAt.getTime() > state.updatedAt.getTime()) {
			throw new DomainError(
				'DOMAIN_RULE_VIOLATION',
				'Current API document cannot be updated before it was imported.',
			);
		}

		return new CurrentApiDocument(state);
	}

	toState(): CurrentApiDocumentState {
		return this.state;
	}
}
