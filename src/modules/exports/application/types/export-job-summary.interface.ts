import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ExportFormat } from '@/modules/exports/domain/types/export-format.type';

export interface ExportJobSummary {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly actorUserId: EntityId;
	readonly status: 'completed';
	readonly format: ExportFormat;
	readonly fileName: string;
	readonly contentType: string;
	readonly warningCount: number;
	readonly operationCount: number;
	readonly generatedAt: string;
	readonly sourceDocumentRevision: number;
	readonly sourceDocumentEtag: string;
	readonly createdAt: string;
}
