import type { AuditEventState } from '@/modules/audit-log/domain/types/audit-event-state.interface';

export interface Authorship {
	readonly userId: string | null;
	readonly displayName: string | null;
	readonly at: Date;
}

export interface OperationAuthorship {
	/** Null when the request arrived by import or raw editing, which record no single request. */
	readonly createdBy: Authorship | null;
	readonly updatedBy: Authorship | null;
}

export interface OperationLocation {
	readonly method: string;
	readonly path: string;
}

const changes = new Set([
	'api_operation.created',
	'api_operation.updated',
	'api_operation.duplicated',
	'api_operation.moved',
	'api_operation.deleted',
]);

const authorOf = ({ actor, occurredAt }: AuditEventState): Authorship => ({
	userId: actor.id ?? null,
	displayName: actor.displayName ?? null,
	at: occurredAt,
});

/**
 * Follows one request back through its history. Events are fed newest first; the trail follows moves
 * to earlier locations and ends where this request came into being.
 */
export class AuthorshipTrail {
	private createdBy: Authorship | null = null;
	private updatedBy: Authorship | null = null;
	private location: OperationLocation;
	private finished = false;

	constructor(location: OperationLocation) {
		this.location = location;
	}

	get complete(): boolean {
		return this.finished;
	}

	get result(): OperationAuthorship {
		return { createdBy: this.createdBy, updatedBy: this.updatedBy };
	}

	read(event: AuditEventState): void {
		if (this.finished || !changes.has(event.action)) return;
		const { method, path, previousMethod, previousPath } = event.metadata;
		if (method !== this.location.method || path !== this.location.path) return;

		// What happened before a deletion belongs to an earlier request at the same address.
		if (event.action === 'api_operation.deleted') {
			this.finished = true;
			return;
		}
		if (
			event.action === 'api_operation.created' ||
			event.action === 'api_operation.duplicated'
		) {
			this.createdBy = authorOf(event);
			this.finished = true;
			return;
		}
		this.updatedBy ??= authorOf(event);
		if (typeof previousMethod === 'string' && typeof previousPath === 'string') {
			this.location = { method: previousMethod, path: previousPath };
		}
	}
}
