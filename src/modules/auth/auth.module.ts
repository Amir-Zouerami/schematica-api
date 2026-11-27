import { Module } from '@nestjs/common';

import { PlatformAuthModule } from '@/platform/auth/platform-auth.module';
import { IdentityModule } from '@/platform/identity/identity.module';
import { LoggerModule } from '@/platform/logger/logger.module';

import { SamplesModule } from '../samples/samples.module';
import { AuthController } from './presentation/auth.controller';

/** User-facing local authentication module. */
@Module({
	imports: [PlatformAuthModule, IdentityModule, LoggerModule, SamplesModule],
	controllers: [AuthController],
})
export class AuthModule {}
