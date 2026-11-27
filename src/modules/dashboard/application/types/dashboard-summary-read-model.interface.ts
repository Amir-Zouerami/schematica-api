import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';
import type { SupportedOpenApiVersion } from '@/modules/openapi-core/domain/types/openapi-version.type';
import type { SystemRole } from '@/shared/application/types/system-role.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface DashboardUserReadModel {
	readonly id: EntityId;
	readonly displayName: string;
	readonly email: string | null;
	readonly systemRole: SystemRole;
}

export interface DashboardProjectDocumentReadModel {
	readonly revision: number;
	readonly title: string;
	readonly version: string;
	readonly openapiVersion: SupportedOpenApiVersion;
	readonly pathCount: number;
	readonly operationCount: number;
	readonly schemaCount: number;
	readonly componentCount: number;
	readonly webhookCount: number;
	readonly updatedAt: string;
}

export interface DashboardProjectReadModel {
	readonly id: EntityId;
	readonly name: string;
	readonly description: string | null;
	readonly role: ProjectRole;
	readonly unreadNotificationCount: number;
	readonly document: DashboardProjectDocumentReadModel | null;
	readonly updatedAt: string;
}

export interface DashboardSummaryReadModel {
	readonly user: DashboardUserReadModel;
	readonly projectCount: number;
	readonly pendingInvitationCount: number;
	readonly unreadNotificationCount: number;
	readonly recentProjects: readonly DashboardProjectReadModel[];
}
