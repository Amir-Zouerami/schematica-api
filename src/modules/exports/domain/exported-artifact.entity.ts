import { DomainError } from '@/shared/domain/domain-error';

import type { ExportedArtifactState } from './types/exported-artifact-state.interface';

/**
 * Domain wrapper for export output. It prevents exporter plugins from returning empty files or
 * metadata-free artifacts that would be hard for release tooling and the frontend to handle.
 */
export class ExportedArtifact {
	private constructor(private readonly state: ExportedArtifactState) {}

	static create(state: ExportedArtifactState): ExportedArtifact {
		if (state.fileName.trim().length === 0) {
			throw new DomainError(
				'DOMAIN_RULE_VIOLATION',
				'Exported artifact must have a file name.',
			);
		}

		if (state.content.trim().length === 0) {
			throw new DomainError(
				'DOMAIN_RULE_VIOLATION',
				'Exported artifact content cannot be empty.',
			);
		}

		return new ExportedArtifact(state);
	}

	toState(): ExportedArtifactState {
		return this.state;
	}
}
