import { createEntityId } from '@/shared/domain/entity-id';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ExportedArtifactState } from './types/exported-artifact-state.interface';
import type { ExportJobState } from './types/export-job-state.interface';

interface CreateExportJobInput {
	readonly projectId: EntityId;
	readonly actorUserId: EntityId;
	readonly artifact: ExportedArtifactState;
	readonly createdAt: Date;
}

/**
 * Synchronous export job aggregate. Exports complete in-process today, but persisting them as jobs
 * gives the frontend a stable history/download model and leaves room for queued exports later.
 */
export class ExportJob {
	private constructor(private readonly state: ExportJobState) {}

	static create(input: CreateExportJobInput): ExportJob {
		return new ExportJob({
			id: createEntityId(),
			projectId: input.projectId,
			actorUserId: input.actorUserId,
			status: 'completed',
			artifact: input.artifact,
			createdAt: input.createdAt,
		});
	}

	static rehydrate(state: ExportJobState): ExportJob {
		return new ExportJob(state);
	}

	get id(): EntityId {
		return this.state.id;
	}

	get projectId(): EntityId {
		return this.state.projectId;
	}

	get actorUserId(): EntityId {
		return this.state.actorUserId;
	}

	get status(): ExportJobState['status'] {
		return this.state.status;
	}

	get artifact(): ExportedArtifactState {
		return this.state.artifact;
	}

	get createdAt(): Date {
		return new Date(this.state.createdAt);
	}

	toState(): ExportJobState {
		return {
			...this.state,
			artifact: cloneJson(this.state.artifact),
			createdAt: new Date(this.state.createdAt),
		};
	}
}

function cloneJson<T>(value: T): T {
	return JSON.parse(JSON.stringify(value)) as T;
}
