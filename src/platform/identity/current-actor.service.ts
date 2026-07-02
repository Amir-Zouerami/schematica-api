import { Injectable } from '@nestjs/common';

import { ApplicationError } from '@/shared/application/application-error';

import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import { RequestContextService } from '../http/request-context.service';

/**
 * Reads the authenticated actor from request context. The current alpha boundary accepts a stable
 * development actor from HTTP headers/defaults; the future auth adapter can replace only the
 * middleware population logic while controllers and use-cases keep receiving the same actor shape.
 */
@Injectable()
export class CurrentActorService {
	constructor(private readonly requestContext: RequestContextService) {}

	getRequiredActor(): AuthenticatedActor {
		const actor = this.requestContext.getCurrent()?.actor;
		if (actor === undefined) {
			throw new ApplicationError('UNAUTHORIZED', 'Authentication is required.');
		}

		return actor;
	}
}
