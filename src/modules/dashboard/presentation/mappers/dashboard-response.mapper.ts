import type { DashboardSummaryReadModel } from '@/modules/dashboard/application/types/dashboard-summary-read-model.interface';

import type { DashboardSummaryResponseDto } from '../dto/dashboard-summary-response.dto';

/** Maps the dashboard read model to the transport DTO consumed by the future frontend shell. */
export function toDashboardSummaryResponseDto(
	summary: DashboardSummaryReadModel,
): DashboardSummaryResponseDto {
	return {
		user: { ...summary.user },
		projectCount: summary.projectCount,
		pendingInvitationCount: summary.pendingInvitationCount,
		unreadNotificationCount: summary.unreadNotificationCount,
		recentProjects: summary.recentProjects.map((project) => ({ ...project })),
	};
}
