import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { ApplicationError } from '@/shared/application/application-error';

import { publicRouteMetadataKey } from '../auth/public-route.decorator';
import { RequestContextService } from './request-context.service';

/**
 * Global gate that turns away anonymous requests before their input is validated. It only answers
 * whether a caller is known; use cases still decide what that caller may do.
 */
@Injectable()
export class AuthenticationGuard implements CanActivate {
	constructor(
		private readonly reflector: Reflector,
		private readonly requestContext: RequestContextService,
	) {}

	canActivate(context: ExecutionContext): boolean {
		const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
			publicRouteMetadataKey,
			[context.getHandler(), context.getClass()],
		);
		if (isPublic === true) return true;

		if (this.requestContext.getCurrent()?.actor === undefined) {
			throw new ApplicationError('UNAUTHORIZED', 'Authentication is required.');
		}

		return true;
	}
}
