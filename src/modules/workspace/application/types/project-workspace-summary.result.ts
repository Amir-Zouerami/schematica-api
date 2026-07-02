import type { ProjectPermission } from '@/modules/access-control/domain/types/project-permission.type';
import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';
import type { SupportedOpenApiVersion } from '@/modules/openapi-core/domain/types/openapi-version.type';
import type { OpenApiComponentSectionMetric } from '@/modules/openapi-core/domain/types/openapi-document-metrics.interface';
import type { ProjectReadModel } from '@/modules/projects/application/types/project-read-model.interface';

export interface ProjectWorkspaceDocumentSummaryReadModel {
	readonly revision: number;
	readonly etag: string;
	readonly title: string;
	readonly version: string;
	readonly openapiVersion: SupportedOpenApiVersion;
	readonly pathCount: number;
	readonly operationCount: number;
	readonly schemaCount: number;
	readonly componentCount: number;
	readonly componentGroups: readonly OpenApiComponentSectionMetric[];
	readonly webhookCount: number;
	readonly serverCount: number;
	readonly tagCount: number;
	readonly securitySchemeCount: number;
	readonly updatedAt: string;
}

export interface ProjectWorkspaceExportSummaryReadModel {
	readonly id: string;
	readonly format: string;
	readonly fileName: string;
	readonly generatedAt: string;
}

export interface ProjectWorkspaceSummaryReadModel {
	readonly project: ProjectReadModel;
	readonly actor: {
		readonly role: ProjectRole;
		readonly permissions: readonly ProjectPermission[];
	};
	readonly document: ProjectWorkspaceDocumentSummaryReadModel | null;
	readonly latestExport: ProjectWorkspaceExportSummaryReadModel | null;
	readonly counts: {
		readonly memberCount: number;
		readonly openCommentThreadCount: number;
		readonly unreadNotificationCount: number;
		readonly pendingInvitationCount: number;
		readonly previewImportCount: number;
		readonly exportCount: number;
		readonly environmentCount: number;
		readonly componentCount: number;
		readonly webhookCount: number;
		readonly enabledEnvironmentVariableCount: number;
		readonly secretEnvironmentVariableCount: number;
	};
}
