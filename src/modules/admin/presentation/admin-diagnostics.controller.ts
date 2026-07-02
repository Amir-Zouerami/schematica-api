import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AdminAuthorizationService } from '../application/admin-authorization.service';
import { AdminDiagnosticsService } from '../application/admin-diagnostics.service';
import { AdminDiagnosticsResponseDto } from './dto/admin-diagnostics-response.dto';
import { toAdminDiagnosticsResponse } from './mappers/admin-diagnostics-response.mapper';

/** Admin HTTP adapter for self-hosted diagnostics. */
@ApiTags('Admin')
@Controller('admin/diagnostics')
export class AdminDiagnosticsController {
	constructor(
		private readonly adminAuthorization: AdminAuthorizationService,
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
