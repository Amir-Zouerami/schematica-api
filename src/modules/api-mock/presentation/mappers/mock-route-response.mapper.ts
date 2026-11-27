import type { MockRouteSummaryState } from '@/modules/api-mock/domain/types/mock-route-summary-state.interface';

import type { MockRouteListResponseDto } from '../dto/mock-route-summary.dto';

export function toMockRouteListResponseDto(
	routes: readonly MockRouteSummaryState[],
): MockRouteListResponseDto {
	return {
		routes: routes.map((route) => ({
			pathTemplate: route.pathTemplate,
			method: route.method,
			operationId: route.operationId,
			summary: route.summary,
			tags: route.tags,
			availableStatusCodes: route.availableStatusCodes,
			availableExamples: route.availableExamples.map((example) => ({ ...example })),
		})),
	};
}
