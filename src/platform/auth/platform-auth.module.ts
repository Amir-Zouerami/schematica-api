import { Global, Module } from '@nestjs/common';

import { StorageModule } from '@/platform/storage/storage.module';
import { ACCOUNT_DIRECTORY } from '@/shared/application/tokens/account-directory.token';
import { PROFILE_PICTURES } from '@/shared/application/tokens/profile-pictures.token';

import { ClockModule } from '../clock/clock.module';
import { EnvModule } from '../config/env.module';
import { PasswordHasherService } from './crypto/password-hasher.service';
import { SessionTokenService } from './crypto/session-token.service';
import { LocalAuthService } from './local-auth.service';
import { ProfilePictureService } from './profile-picture.service';
import { SqlLocalAuthApiTokenRepository } from './repositories/sql-local-auth-api-token.repository';
import { SqlLocalAuthSessionRepository } from './repositories/sql-local-auth-session.repository';
import { SqlLocalAuthUserRepository } from './repositories/sql-local-auth-user.repository';
import { RequestAuthenticatorService } from './request-authenticator.service';
import {
	LOCAL_AUTH_API_TOKEN_REPOSITORY,
	LOCAL_AUTH_SESSION_REPOSITORY,
	LOCAL_AUTH_USER_REPOSITORY,
} from './tokens';

/** Platform-owned authentication adapter for local self-hosted sessions. */
@Global()
@Module({
	imports: [ClockModule, EnvModule, StorageModule],
	providers: [
		{ provide: ACCOUNT_DIRECTORY, useExisting: LocalAuthService },
		PasswordHasherService,
		SessionTokenService,
		LocalAuthService,
		RequestAuthenticatorService,
		ProfilePictureService,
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
	exports: [PROFILE_PICTURES, ACCOUNT_DIRECTORY, LocalAuthService, RequestAuthenticatorService],
})
export class PlatformAuthModule {}
