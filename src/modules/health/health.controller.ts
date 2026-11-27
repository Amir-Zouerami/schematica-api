import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { PublicRoute } from '@/platform/auth/public-route.decorator';

import type { HealthResponse } from './health.types';

import { HealthService } from './health.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
	constructor(private readonly healthService: HealthService) {}

	@PublicRoute()
	@Get()
	@ApiOkResponse({ description: 'The API process is alive.' })
	getHealth(): HealthResponse {
		return this.healthService.getHealth();
	}
}
