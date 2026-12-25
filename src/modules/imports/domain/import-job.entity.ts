import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { createEntityId } from '@/shared/domain/entity-id';

import type { ImportJobState } from './types/import-job-state.interface';
import type { ImportSourceFormat } from './types/import-source-format.type';

interface CreateImportJobInput {
	readonly projectId: EntityId;
	readonly sourceFormat: ImportSourceFormat;
	readonly document: ImportJobState['document'];
	readonly warnings: ImportJobState['warnings'];
	readonly environments?: ImportJobState['environments'];
	readonly createdAt: Date;
}

/**
 * Staged import aggregate. Importing is deliberately split into preview and apply phases so parsing
 * plugins never mutate project data directly and users can review destructive changes first.
 */
export class ImportJob {
	private constructor(private readonly state: ImportJobState) {}

	static create(input: CreateImportJobInput): ImportJob {
		return new ImportJob({
			id: createEntityId(),
			projectId: input.projectId,
			sourceFormat: input.sourceFormat,
			status: 'previewed',
			document: input.document,
			warnings: input.warnings,
			environments: input.environments ?? [],
			createdAt: input.createdAt,
			appliedAt: null,
		});
	}

	static rehydrate(state: ImportJobState): ImportJob {
		return new ImportJob(state);
	}

	get id(): EntityId {
		return this.state.id;
	}

	get projectId(): EntityId {
		return this.state.projectId;
	}

	get status(): ImportJobState['status'] {
		return this.state.status;
	}

	get sourceFormat(): ImportJobState['sourceFormat'] {
		return this.state.sourceFormat;
	}

	get document(): ImportJobState['document'] {
		return this.state.document;
	}

	get warnings(): ImportJobState['warnings'] {
		return this.state.warnings;
	}

	get environments(): ImportJobState['environments'] {
		return this.state.environments;
	}

	get createdAt(): Date {
		return new Date(this.state.createdAt);
	}

	get appliedAt(): Date | null {
		return this.state.appliedAt === null ? null : new Date(this.state.appliedAt);
	}

	markApplied(appliedAt: Date): ImportJob {
		if (this.state.status === 'applied') {
			return this;
		}

		return new ImportJob({ ...this.state, status: 'applied', appliedAt });
	}

	toState(): ImportJobState {
		return { ...this.state };
	}
}
