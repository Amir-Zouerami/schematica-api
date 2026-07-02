import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';

export interface GetDashboardSummaryQuery {
	readonly actor: AuthenticatedActor;
}
