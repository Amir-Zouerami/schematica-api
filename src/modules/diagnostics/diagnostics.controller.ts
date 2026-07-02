import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { DiagnosticsService } from './diagnostics.service';
import type { DiagnosticsResponse } from './diagnostics.types';

@ApiTags('diagnostics')
@Controller('diagnostics')
export class DiagnosticsController {
	constructor(private readonly diagnosticsService: DiagnosticsService) {}

	@Get()
	@ApiOkResponse({ description: 'Runtime diagnostics for the v3 backend foundation.' })
	getDiagnostics(): Promise<DiagnosticsResponse> {
		return this.diagnosticsService.getDiagnostics();
	}
}
