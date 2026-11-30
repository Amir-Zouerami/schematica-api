import type { Response } from 'express';

import { Controller, Get, Headers, Inject, Query, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { randomBytes } from 'node:crypto';

import type { ExternalIdentityProvider } from '@/platform/auth/external/external-identity-provider';

import { EXTERNAL_IDENTITY_PROVIDER } from '@/platform/auth/external/external-identity-provider';
import { ExternalSignInService } from '@/platform/auth/external/external-sign-in.service';
import { PublicRoute } from '@/platform/auth/public-route.decorator';
import { EnvService } from '@/platform/config/env.service';
import { ApplicationError } from '@/shared/application/application-error';

import { matchesStateCookie, stateCookie } from './oauth-state';

/** Browser redirects for GitLab sign-in. These are pages to visit, not part of the JSON API. */
@ApiExcludeController()
@Controller('auth/gitlab')
export class OAuthController {
	constructor(
		@Inject(EXTERNAL_IDENTITY_PROVIDER)
		private readonly provider: ExternalIdentityProvider,
		private readonly signIn: ExternalSignInService,
		private readonly env: EnvService,
	) {}

	@PublicRoute()
	@Get()
	start(@Res() response: Response): void {
		this.assertEnabled();
		const state = randomBytes(24).toString('base64url');
		response.cookie(stateCookie, state, {
			httpOnly: true,
			sameSite: 'lax',
			secure: this.env.gitlabCallbackUrl.startsWith('https://'),
			maxAge: 10 * 60 * 1000,
		});
		response.redirect(this.provider.authorizationUrl(state));
	}

	@PublicRoute()
	@Get('callback')
	async callback(
		@Query('code') code: unknown,
		@Query('state') state: unknown,
		@Query('error') refusal: unknown,
		@Headers('cookie') cookies: string | undefined,
		@Res() response: Response,
	): Promise<void> {
		this.assertEnabled();
		response.clearCookie(stateCookie);
		// The result travels in the fragment, which browsers never send to a server or a log.
		const finish = (fragment: Record<string, string>) =>
			response.redirect(
				`${this.env.gitlabSuccessUrl}#${new URLSearchParams(fragment).toString()}`,
			);

		const expired = { error: 'The sign-in attempt expired. Please try again.' };
		if (typeof state !== 'string' || !matchesStateCookie(cookies, state)) {
			finish(expired);
			return;
		}
		// GitLab sends the person back with `error` instead of a code when it grants nothing.
		if (refusal !== undefined) {
			finish({
				error:
					refusal === 'access_denied'
						? 'GitLab sign-in was cancelled.'
						: 'GitLab did not complete the sign-in.',
			});
			return;
		}
		if (typeof code !== 'string') {
			finish(expired);
			return;
		}
		try {
			const profile = await this.provider.fetchProfile(code);
			const session = await this.signIn.signIn(this.provider.name, profile);
			finish({ token: session.accessToken, expiresAt: session.expiresAt });
		} catch (error) {
			if (!(error instanceof ApplicationError)) throw error;
			finish({ error: error.message });
		}
	}

	private assertEnabled(): void {
		if (!this.provider.enabled) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'GitLab sign-in is not configured.');
		}
	}
}
