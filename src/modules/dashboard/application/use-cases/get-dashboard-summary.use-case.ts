import { Inject, Injectable } from '@nestjs/common';

import type { ProjectRoleResolver } from '@/modules/access-control/application/types/project-role-resolver.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ProjectNotificationRepository } from '@/modules/notifications/application/types/project-notification-repository.interface';
import type { ProjectInvitationRepository } from '@/modules/project-invitations/application/types/project-invitation-repository.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { ProvenEmailAddresses } from '@/shared/application/types/proven-email-addresses.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_ROLE_RESOLVER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { PROJECT_NOTIFICATION_REPOSITORY } from '@/modules/notifications/application/tokens/notifications.tokens';
import { collectOpenApiDocumentMetrics } from '@/modules/openapi-core/domain/openapi-document-metrics';
import { PROJECT_INVITATION_REPOSITORY } from '@/modules/project-invitations/application/tokens/project-invitations.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { PROVEN_EMAIL_ADDRESSES } from '@/shared/application/tokens/proven-email-addresses.token';

import type {
	DashboardProjectReadModel,
	DashboardSummaryReadModel,
} from '../types/dashboard-summary-read-model.interface';
import type { GetDashboardSummaryQuery } from '../types/get-dashboard-summary.query';

const recentProjectLimit = 8;

/**
 * Builds the signed-in landing summary from existing durable repositories. The future frontend should
 * use this endpoint for the first dashboard paint instead of racing separate project, invitation, and
 * notification calls that can show inconsistent counts.
 */
@Injectable()
export class GetDashboardSummaryUseCase implements UseCase<
	GetDashboardSummaryQuery,
	DashboardSummaryReadModel
> {
	constructor(
		@Inject(PROJECT_ROLE_RESOLVER)
		private readonly roles: ProjectRoleResolver,
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly apiDocuments: ApiDocumentRepository,
		@Inject(PROJECT_NOTIFICATION_REPOSITORY)
		private readonly notifications: ProjectNotificationRepository,
		@Inject(PROJECT_INVITATION_REPOSITORY)
		private readonly invitations: ProjectInvitationRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(PROVEN_EMAIL_ADDRESSES)
		private readonly addresses: ProvenEmailAddresses,
	) {}

	async execute(query: GetDashboardSummaryQuery): Promise<DashboardSummaryReadModel> {
		const projectIds = await this.roles.listProjectIds(query.actor.userId);
		const projects = await this.projects.listByIds(projectIds, {
			page: 1,
			pageSize: Math.max(projectIds.length, 1),
		});
		const projectRolesByIndex = await Promise.all(
			projects.items.map((project) => this.roles.resolve(project.id, query.actor.userId)),
		);
		const unreadCounts = await Promise.all(
			projects.items.map((project) =>
				this.notifications.countUnreadByProject(project.id, query.actor.userId),
			),
		);
		const documents = await Promise.all(
			projects.items.map((project) => this.apiDocuments.findCurrentByProjectId(project.id)),
		);
		const address = await this.addresses.findProvenAddress(query.actor.userId);
		const pendingInvitations =
			address === null
				? []
				: await this.invitations.listPendingByEmail(address, this.clock.now());

		const recentProjects = projects.items
			.map((project, index): DashboardProjectReadModel | null => {
				const role = projectRolesByIndex[index] ?? null;
				const document = documents[index] ?? null;
				const documentMetrics =
					document === null
						? null
						: collectOpenApiDocumentMetrics(document.document.document);
				if (role === null) return null;
				return {
					id: project.id,
					name: project.name,
					description: project.description,
					role,
					unreadNotificationCount: unreadCounts[index] ?? 0,
					document:
						document === null || documentMetrics === null
							? null
							: {
									revision: document.revision,
									title: document.document.title,
									version: document.document.version,
									openapiVersion: document.document.openapiVersion,
									pathCount: documentMetrics.pathCount,
									operationCount: documentMetrics.operationCount,
									schemaCount: documentMetrics.schemaCount,
									componentCount: documentMetrics.componentCount,
									webhookCount: documentMetrics.webhookCount,
									updatedAt: document.updatedAt.toISOString(),
								},
					updatedAt: project.updatedAt.toISOString(),
				};
			})
			.filter((project): project is DashboardProjectReadModel => project !== null)
			.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
			.slice(0, recentProjectLimit);

		return {
			user: {
				id: query.actor.userId,
				displayName: query.actor.displayName,
				email: query.actor.email,
				systemRole: query.actor.systemRole,
			},
			projectCount: projects.meta.totalItems,
			pendingInvitationCount: pendingInvitations.length,
			unreadNotificationCount: unreadCounts.reduce((total, count) => total + count, 0),
			recentProjects,
		};
	}
}
