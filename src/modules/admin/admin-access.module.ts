import { Module } from '@nestjs/common';

import { PlatformAuthModule } from '@/platform/auth/platform-auth.module';
import { IdentityModule } from '@/platform/identity/identity.module';
import { INSTANCE_AUTHORIZER } from '@/shared/application/tokens/instance-authorizer.token';

import { AdminAuthorizationService } from './application/admin-authorization.service';

/** The administrator check, for features that guard instance-wide actions. */
@Module({
	imports: [PlatformAuthModule, IdentityModule],
	providers: [
		AdminAuthorizationService,
		{ provide: INSTANCE_AUTHORIZER, useExisting: AdminAuthorizationService },
	],
	exports: [AdminAuthorizationService, INSTANCE_AUTHORIZER],
})
export class AdminAccessModule {}
