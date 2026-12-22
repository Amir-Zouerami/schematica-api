import { Module } from '@nestjs/common';

import { NamespacesModule } from '@/modules/namespaces/namespaces.module';
import { TeamsModule } from '@/modules/teams/teams.module';
import { UsersModule } from '@/modules/users/users.module';
import { SecretsModule } from '@/platform/secrets/secrets.module';

import { ActivityModule } from './modules/activity/activity.module';
import { AdminModule } from './modules/admin/admin.module';
import { ApiComponentsModule } from './modules/api-components/api-components.module';
import { ApiDocsModule } from './modules/api-docs/api-docs.module';
import { ApiDocumentsModule } from './modules/api-documents/api-documents.module';
import { ApiEnvironmentsModule } from './modules/api-environments/api-environments.module';
import { ApiMetadataModule } from './modules/api-metadata/api-metadata.module';
import { ApiMockModule } from './modules/api-mock/api-mock.module';
import { ApiOperationsModule } from './modules/api-operations/api-operations.module';
import { ApiPathsModule } from './modules/api-paths/api-paths.module';
import { ApiRequestsModule } from './modules/api-requests/api-requests.module';
import { ApiResponsesModule } from './modules/api-responses/api-responses.module';
import { ApiWebhooksModule } from './modules/api-webhooks/api-webhooks.module';
import { AuditLogModule } from './modules/audit-log/audit-log.module';
import { AuthModule } from './modules/auth/auth.module';
import { CollaborationModule } from './modules/collaboration/collaboration.module';
import { CommentsModule } from './modules/comments/comments.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { DiagnosticsModule } from './modules/diagnostics/diagnostics.module';
import { ExportsModule } from './modules/exports/exports.module';
import { HealthModule } from './modules/health/health.module';
import { ImportsModule } from './modules/imports/imports.module';
import { InstanceSettingsModule } from './modules/instance-settings/instance-settings.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { OpenApiCoreModule } from './modules/openapi-core/openapi-core.module';
import { ProjectInvitationsModule } from './modules/project-invitations/project-invitations.module';
import { ProjectsModule } from './modules/projects/projects.module';
import { SystemModule } from './modules/system/system.module';
import { WorkspaceModule } from './modules/workspace/workspace.module';
import { EnvModule } from './platform/config/env.module';
import { DatabaseModule } from './platform/database/database.module';
import { FrontendModule } from './platform/frontend/frontend.module';
import { HttpModule } from './platform/http/http.module';
import { LoggerModule } from './platform/logger/logger.module';
import { ReleaseModule } from './platform/release/release.module';
import { StorageModule } from './platform/storage/storage.module';

/**
 * Root composition module. It wires platform adapters and feature modules without letting outer
 * infrastructure details leak into domain/application code.
 */
@Module({
	imports: [
		UsersModule,
		SecretsModule,
		TeamsModule,
		NamespacesModule,
		EnvModule,
		LoggerModule,
		HttpModule,
		DatabaseModule,
		StorageModule,
		FrontendModule,
		ReleaseModule,
		HealthModule,
		DiagnosticsModule,
		AuthModule,
		AdminModule,
		ActivityModule,
		CollaborationModule,
		CommentsModule,
		DashboardModule,
		NotificationsModule,
		ProjectInvitationsModule,
		ProjectsModule,
		SystemModule,
		WorkspaceModule,
		ApiComponentsModule,
		ApiDocsModule,
		ApiDocumentsModule,
		ApiEnvironmentsModule,
		ApiMetadataModule,
		ApiMockModule,
		ApiOperationsModule,
		ApiPathsModule,
		ApiRequestsModule,
		ApiResponsesModule,
		ApiWebhooksModule,
		AuditLogModule,
		OpenApiCoreModule,
		ImportsModule,
		ExportsModule,
		InstanceSettingsModule,
	],
})
export class AppModule {}
