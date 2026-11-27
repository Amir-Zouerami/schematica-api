import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

import type { DiagnosticsResponse } from './diagnostics.types';

import { AdminAuthorizationService } from '../admin/application/admin-authorization.service';
import { DiagnosticsService } from './diagnostics.service';

/** Runtime internals are for instance administrators only. */
@ApiTags('diagnostics')
@Controller('diagnostics')
export class DiagnosticsController {
	constructor(
		private readonly diagnosticsService: DiagnosticsService,
		private readonly adminAuthorization: AdminAuthorizationService,
	) {}

	@Get()
	@ApiOkResponse({ description: 'Runtime diagnostics for the v3 backend foundation.' })
	async getDiagnostics(): Promise<DiagnosticsResponse> {
		await this.adminAuthorization.getRequiredAdminActor();
		return this.diagnosticsService.getDiagnostics();
	}
}
