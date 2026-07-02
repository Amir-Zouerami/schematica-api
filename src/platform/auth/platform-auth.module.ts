import { Global, Module } from '@nestjs/common';

import { EnvModule } from '../config/env.module';
import { PersistenceModule } from '../persistence/persistence.module';
import { PasswordHasherService } from './crypto/password-hasher.service';
import { SessionTokenService } from './crypto/session-token.service';
import { LocalAuthService } from './local-auth.service';
import { RequestAuthenticatorService } from './request-authenticator.service';
import { JsonFileLocalAuthApiTokenRepository } from './repositories/json-file-local-auth-api-token.repository';
import { JsonFileLocalAuthSessionRepository } from './repositories/json-file-local-auth-session.repository';
import { JsonFileLocalAuthUserRepository } from './repositories/json-file-local-auth-user.repository';
import {
	LOCAL_AUTH_API_TOKEN_REPOSITORY,
	LOCAL_AUTH_SESSION_REPOSITORY,
	LOCAL_AUTH_USER_REPOSITORY,
} from './tokens';

/** Platform-owned authentication adapter for local self-hosted sessions. */
@Global()
@Module({
	imports: [EnvModule, PersistenceModule],
	providers: [
		PasswordHasherService,
		SessionTokenService,
		LocalAuthService,
		RequestAuthenticatorService,
		{
			provide: LOCAL_AUTH_USER_REPOSITORY,
			useClass: JsonFileLocalAuthUserRepository,
		},
		{
			provide: LOCAL_AUTH_SESSION_REPOSITORY,
			useClass: JsonFileLocalAuthSessionRepository,
		},
		{
			provide: LOCAL_AUTH_API_TOKEN_REPOSITORY,
			useClass: JsonFileLocalAuthApiTokenRepository,
		},
	],
	exports: [LocalAuthService, RequestAuthenticatorService],
})
export class PlatformAuthModule {}
