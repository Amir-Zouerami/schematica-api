import { Module } from '@nestjs/common';

import { PlatformAuthModule } from '@/platform/auth/platform-auth.module';
import { EnvModule } from '@/platform/config/env.module';
import { IdentityModule } from '@/platform/identity/identity.module';
import { LoggerModule } from '@/platform/logger/logger.module';

import { SamplesModule } from '../samples/samples.module';
import { SignInThrottle } from './application/sign-in-throttle.service';
import { AuthController } from './presentation/auth.controller';
import { OAuthController } from './presentation/oauth.controller';

/** User-facing local authentication module. */
@Module({
	imports: [EnvModule, PlatformAuthModule, IdentityModule, LoggerModule, SamplesModule],
	controllers: [AuthController, OAuthController],
	providers: [SignInThrottle],
})
export class AuthModule {}
