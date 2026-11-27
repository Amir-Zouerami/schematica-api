import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentAdminProvider } from '@/shared/application/types/current-admin-provider.interface';

import { CURRENT_ADMIN_PROVIDER } from '@/shared/application/tokens/current-admin-provider.token';

import { AdminDiagnosticsService } from '../application/admin-diagnostics.service';
import { AdminDiagnosticsResponseDto } from './dto/admin-diagnostics-response.dto';
import { toAdminDiagnosticsResponse } from './mappers/admin-diagnostics-response.mapper';

/** Admin HTTP adapter for self-hosted diagnostics. */
@ApiTags('Admin')
@Controller('admin/diagnostics')
export class AdminDiagnosticsController {
	constructor(
		@Inject(CURRENT_ADMIN_PROVIDER)
		private readonly adminAuthorization: CurrentAdminProvider,
		private readonly diagnostics: AdminDiagnosticsService,
	) {}

	@Get()
	@ApiOperation({
		summary: 'Inspect instance diagnostics, project metrics, and import/export jobs',
	})
	@ApiOkResponse({ type: AdminDiagnosticsResponseDto })
	async getDiagnostics(): Promise<AdminDiagnosticsResponseDto> {
		await this.adminAuthorization.getRequiredAdminActor();
		return toAdminDiagnosticsResponse(await this.diagnostics.getDiagnostics());
	}
}
