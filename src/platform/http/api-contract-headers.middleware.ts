import type { NextFunction, Request, Response } from 'express';

import { Injectable, type NestMiddleware } from '@nestjs/common';

import { EnvService } from '@/platform/config/env.service';

import { apiContractHeader, apiContractVersion, appVersionHeader } from './api-contract.constants';

/**
 * Adds stable metadata headers to API responses so clients can correlate runtime and contract
 * changes without depending on deployment-specific infrastructure headers.
 */
@Injectable()
export class ApiContractHeadersMiddleware implements NestMiddleware {
	constructor(private readonly env: EnvService) {}

	use(request: Request, response: Response, next: NextFunction): void {
		response.setHeader(apiContractHeader, apiContractVersion);
		response.setHeader(appVersionHeader, this.env.appVersion);
		response.setHeader('x-content-type-options', 'nosniff');

		if (request.path.startsWith(`/${this.env.apiRoutePrefix}`)) {
			response.setHeader('cache-control', 'no-store');
		}

		next();
	}
}
