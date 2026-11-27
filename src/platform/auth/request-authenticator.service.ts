import type { Request } from 'express';

import { Inject, Injectable } from '@nestjs/common';

import type { BearerTokenResolver } from '@/platform/auth/types/bearer-token-resolver.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';

import { BEARER_TOKEN_RESOLVER } from '@/platform/auth/tokens';
import { parseEntityId } from '@/shared/domain/entity-id';

import { EnvService } from '../config/env.service';

const userIdHeader = 'x-schematica-user-id';
const userNameHeader = 'x-schematica-user-name';
const userEmailHeader = 'x-schematica-user-email';
const developmentUserId = '00000000-0000-4000-8000-000000000001';

/**
 * Authenticates a request at the platform edge. A bearer token is the only credential unless
 * development auth is explicitly enabled, and a rejected token never falls back to another identity.
 */
@Injectable()
export class RequestAuthenticatorService {
	constructor(
		private readonly env: EnvService,
		@Inject(BEARER_TOKEN_RESOLVER)
		private readonly localAuth: BearerTokenResolver,
	) {}

	async authenticate(request: Request): Promise<AuthenticatedActor | undefined> {
		const bearerToken = readBearerToken(request);
		if (bearerToken !== null) {
			return (await this.localAuth.resolveBearerToken(bearerToken)) ?? undefined;
		}

		if (this.env.authMode === 'development' && this.env.authAllowDevelopmentHeaders) {
			return this.buildDevelopmentActor(request);
		}

		return undefined;
	}

	private buildDevelopmentActor(request: Request): AuthenticatedActor {
		const rawUserId = request.header(userIdHeader)?.trim() || developmentUserId;
		const displayName = request.header(userNameHeader)?.trim() || 'Development User';
		const email = request.header(userEmailHeader)?.trim() || null;

		return {
			userId: parseEntityId(rawUserId),
			displayName,
			email,
			systemRole: 'admin',
			source:
				request.header(userIdHeader) === undefined ? 'development-header' : 'trusted-proxy',
		};
	}
}

function readBearerToken(request: Request): string | null {
	const authorization = request.header('authorization')?.trim();
	if (!authorization) return null;
	const match = /^Bearer\s+(.+)$/iu.exec(authorization);
	return match?.[1]?.trim() || null;
}
