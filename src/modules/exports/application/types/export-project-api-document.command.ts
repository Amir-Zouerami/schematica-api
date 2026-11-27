import type { ExportFormat } from '@/modules/exports/domain/types/export-format.type';
import type { ExportGrouping } from '@/modules/exports/domain/types/export-grouping.type';
import type { ExportSelectedOperationState } from '@/modules/exports/domain/types/export-selected-operation-state.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Application command for exporting the currently applied project API document. Optional fields come
 * from the HTTP dialog and are normalized by the use-case before reaching exporter plugins.
 */
export interface ExportProjectApiDocumentCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly format: ExportFormat;
	readonly includeResponseExamples?: boolean;
	readonly includeSchemas?: boolean;
	readonly includeEnvironment?: boolean;
	readonly includeSecretEnvironmentValues?: boolean;
	readonly grouping?: ExportGrouping;
	readonly baseUrl?: string;
	readonly environmentId?: EntityId;
	readonly selectedOperations?: readonly ExportSelectedOperationState[];
}
