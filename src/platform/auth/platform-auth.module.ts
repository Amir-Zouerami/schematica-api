import { Global, Module } from '@nestjs/common';

import { ClockModule } from '../clock/clock.module';
import { EnvModule } from '../config/env.module';
import { PasswordHasherService } from './crypto/password-hasher.service';
import { SessionTokenService } from './crypto/session-token.service';
import { LocalAuthService } from './local-auth.service';
import { RequestAuthenticatorService } from './request-authenticator.service';
import { SqlLocalAuthApiTokenRepository } from './repositories/sql-local-auth-api-token.repository';
import { SqlLocalAuthSessionRepository } from './repositories/sql-local-auth-session.repository';
import { SqlLocalAuthUserRepository } from './repositories/sql-local-auth-user.repository';
import {
	LOCAL_AUTH_API_TOKEN_REPOSITORY,
	LOCAL_AUTH_SESSION_REPOSITORY,
	LOCAL_AUTH_USER_REPOSITORY,
} from './tokens';

/** Platform-owned authentication adapter for local self-hosted sessions. */
@Global()
@Module({
	imports: [ClockModule, EnvModule],
	providers: [
		PasswordHasherService,
		SessionTokenService,
		LocalAuthService,
		RequestAuthenticatorService,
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
	exports: [LocalAuthService, RequestAuthenticatorService],
})
export class PlatformAuthModule {}
