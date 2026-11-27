import type { NextFunction, Request, Response } from 'express';

import { Injectable, type NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { nowIso } from '@/shared/utils/iso-date';

import type { RequestContext } from './types/request-context.type';

import { RequestAuthenticatorService } from '../auth/request-authenticator.service';
import { requestIdHeader } from './api-contract.constants';
import { RequestContextService } from './request-context.service';

/**
 * Creates correlation and identity context for every request. Bearer-token authentication is resolved
 * before controllers run; development header fallback is controlled by AUTH_ALLOW_DEVELOPMENT_HEADERS.
 */
@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
	constructor(
		private readonly requestContext: RequestContextService,
		private readonly authenticator: RequestAuthenticatorService,
	) {}

	async use(request: Request, response: Response, next: NextFunction): Promise<void> {
		const incomingRequestId = request.header(requestIdHeader);
		const requestId =
			incomingRequestId && incomingRequestId.trim().length > 0
				? incomingRequestId.trim()
				: randomUUID();

		const userAgent = request.header('user-agent');
		const actor = await this.authenticator.authenticate(request);
		const context: RequestContext = {
			requestId,
			method: request.method,
			path: request.originalUrl || request.url,
			startedAt: nowIso(),
			...(actor === undefined ? {} : { actor }),
			...(request.ip ? { remoteAddress: request.ip } : {}),
			...(userAgent ? { userAgent } : {}),
		};

		response.setHeader(requestIdHeader, requestId);
		this.requestContext.run(context, next);
	}
}
