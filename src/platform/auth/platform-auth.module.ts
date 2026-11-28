import { Global, Module } from '@nestjs/common';

import { StorageModule } from '@/platform/storage/storage.module';
import { ACCOUNT_DIRECTORY } from '@/shared/application/tokens/account-directory.token';
import { ATTEMPT_LIMITER } from '@/shared/application/tokens/attempt-limiter.token';
import { PROFILE_PICTURES } from '@/shared/application/tokens/profile-pictures.token';
import { PROVEN_EMAIL_ADDRESSES } from '@/shared/application/tokens/proven-email-addresses.token';

import { ClockModule } from '../clock/clock.module';
import { EnvModule } from '../config/env.module';
import { MailModule } from '../mail/mail.module';
import { PasswordHasherService } from './crypto/password-hasher.service';
import { SessionTokenService } from './crypto/session-token.service';
import { EmailVerificationService } from './email-verification.service';
import { EXTERNAL_IDENTITY_PROVIDER } from './external/external-identity-provider';
import { ExternalSignInService } from './external/external-sign-in.service';
import { GitLabIdentityProvider } from './external/gitlab-identity-provider';
import { IDENTITY_REPOSITORY } from './external/identity-repository';
import { SqlIdentityRepository } from './external/sql-identity-repository';
import { LocalAuthService } from './local-auth.service';
import { ProfilePictureService } from './profile-picture.service';
import { SqlEmailVerificationRepository } from './repositories/sql-email-verification.repository';
import { SqlLocalAuthApiTokenRepository } from './repositories/sql-local-auth-api-token.repository';
import { SqlLocalAuthSessionRepository } from './repositories/sql-local-auth-session.repository';
import { SqlLocalAuthUserRepository } from './repositories/sql-local-auth-user.repository';
import { RequestAuthenticatorService } from './request-authenticator.service';
import { SqlAttemptLimiter } from './sql-attempt-limiter';
import {
	AUTH_DIAGNOSTICS_PROVIDER,
	BEARER_TOKEN_RESOLVER,
	EMAIL_VERIFICATION,
	EMAIL_VERIFICATION_REPOSITORY,
	EXTERNAL_ACCOUNT_SESSIONS,
	LOCAL_AUTH_API_TOKEN_REPOSITORY,
	LOCAL_AUTH_SESSION_REPOSITORY,
	LOCAL_AUTH_USER_REPOSITORY,
	SELF_SERVICE_ACCOUNTS,
} from './tokens';

/** Platform-owned authentication adapter for local self-hosted sessions. */
@Global()
@Module({
	imports: [ClockModule, EnvModule, MailModule, StorageModule],
	providers: [
		{ provide: ACCOUNT_DIRECTORY, useExisting: LocalAuthService },
		{ provide: PROVEN_EMAIL_ADDRESSES, useExisting: LocalAuthService },
		{ provide: EMAIL_VERIFICATION, useClass: EmailVerificationService },
		{ provide: EMAIL_VERIFICATION_REPOSITORY, useClass: SqlEmailVerificationRepository },
		{ provide: ATTEMPT_LIMITER, useClass: SqlAttemptLimiter },
		{ provide: SELF_SERVICE_ACCOUNTS, useExisting: LocalAuthService },
		{ provide: BEARER_TOKEN_RESOLVER, useExisting: LocalAuthService },
		{ provide: EXTERNAL_ACCOUNT_SESSIONS, useExisting: LocalAuthService },
		{ provide: AUTH_DIAGNOSTICS_PROVIDER, useExisting: LocalAuthService },
		PasswordHasherService,
		SessionTokenService,
		LocalAuthService,
		RequestAuthenticatorService,
		ProfilePictureService,
		ExternalSignInService,
		{ provide: EXTERNAL_IDENTITY_PROVIDER, useClass: GitLabIdentityProvider },
		{ provide: IDENTITY_REPOSITORY, useClass: SqlIdentityRepository },
		{ provide: PROFILE_PICTURES, useExisting: ProfilePictureService },
		{
			provide: LOCAL_AUTH_USER_REPOSITORY,
			useClass: SqlLocalAuthUserRepository,
		},
		{
			provide: LOCAL_AUTH_SESSION_REPOSITORY,
			useClass: SqlLocalAuthSessionRepository,
		},
		{
			provide: LOCAL_AUTH_API_TOKEN_REPOSITORY,
			useClass: SqlLocalAuthApiTokenRepository,
		},
	],
	exports: [
		EMAIL_VERIFICATION,
		PROVEN_EMAIL_ADDRESSES,
		ATTEMPT_LIMITER,
		EXTERNAL_IDENTITY_PROVIDER,
		ExternalSignInService,
		PROFILE_PICTURES,
		ACCOUNT_DIRECTORY,
		LocalAuthService,
		SELF_SERVICE_ACCOUNTS,
		BEARER_TOKEN_RESOLVER,
		EXTERNAL_ACCOUNT_SESSIONS,
		AUTH_DIAGNOSTICS_PROVIDER,
		RequestAuthenticatorService,
	],
})
export class PlatformAuthModule {}
