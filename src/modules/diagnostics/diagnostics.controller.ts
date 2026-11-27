import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

import type { CurrentAdminProvider } from '@/shared/application/types/current-admin-provider.interface';

import { CURRENT_ADMIN_PROVIDER } from '@/shared/application/tokens/current-admin-provider.token';

import type { DiagnosticsResponse } from './diagnostics.types';

import { DiagnosticsService } from './diagnostics.service';

/** Runtime internals are for instance administrators only. */
@ApiTags('diagnostics')
@Controller('diagnostics')
export class DiagnosticsController {
	constructor(
		private readonly diagnosticsService: DiagnosticsService,
		@Inject(CURRENT_ADMIN_PROVIDER)
		private readonly adminAuthorization: CurrentAdminProvider,
	) {}

	@Get()
	@ApiOkResponse({ description: 'Runtime diagnostics for the v3 backend foundation.' })
	async getDiagnostics(): Promise<DiagnosticsResponse> {
		await this.adminAuthorization.getRequiredAdminActor();
		return this.diagnosticsService.getDiagnostics();
	}
}
