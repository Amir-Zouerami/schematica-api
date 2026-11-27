import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';

import { GetDashboardSummaryUseCase } from '../application/use-cases/get-dashboard-summary.use-case';
import { DashboardSummaryResponseDto } from './dto/dashboard-summary-response.dto';
import { toDashboardSummaryResponseDto } from './mappers/dashboard-response.mapper';

/** HTTP adapter for the authenticated dashboard landing state. */
@ApiTags('Dashboard')
@Controller('dashboard')
export class DashboardController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly getDashboardSummary: GetDashboardSummaryUseCase,
	) {}

	@Get('summary')
	@ApiOperation({ summary: 'Get the current user dashboard summary' })
	@ApiOkResponse({ type: DashboardSummaryResponseDto })
	async summary(): Promise<DashboardSummaryResponseDto> {
		const summary = await this.getDashboardSummary.execute({
			actor: this.currentActor.getRequiredActor(),
		});
		return toDashboardSummaryResponseDto(summary);
	}
}
