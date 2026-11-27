import { Module } from '@nestjs/common';

import { PlatformAuthModule } from '@/platform/auth/platform-auth.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { UsersController } from './presentation/users.controller';

@Module({
	imports: [IdentityModule, PlatformAuthModule],
	controllers: [UsersController],
})
export class UsersModule {}
