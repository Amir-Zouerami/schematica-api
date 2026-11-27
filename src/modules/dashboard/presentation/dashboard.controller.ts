import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentActorService } from '@/platform/identity/current-actor.service';

import { GetDashboardSummaryUseCase } from '../application/use-cases/get-dashboard-summary.use-case';
import { DashboardSummaryResponseDto } from './dto/dashboard-summary-response.dto';
import { toDashboardSummaryResponseDto } from './mappers/dashboard-response.mapper';

/** HTTP adapter for the authenticated dashboard landing state. */
@ApiTags('Dashboard')
@Controller('dashboard')
export class DashboardController {
	constructor(
		private readonly currentActor: CurrentActorService,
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
