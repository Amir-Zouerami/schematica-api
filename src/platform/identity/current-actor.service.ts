import { Injectable } from '@nestjs/common';

import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';

import { ApplicationError } from '@/shared/application/application-error';

import { RequestContextService } from '../http/request-context.service';

/**
 * Reads the authenticated actor from request context. Only the request middleware decides who the
 * actor is, so controllers and use-cases receive the same shape whatever the credential was.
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
