import { Module } from '@nestjs/common';

import { AdminAccessModule } from '@/modules/admin/admin-access.module';
import { AuditLogModule } from '@/modules/audit-log/audit-log.module';
import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { GetSignUpSettingsUseCase } from './application/use-cases/get-sign-up-settings.use-case';
import { UpdateSignUpSettingsUseCase } from './application/use-cases/update-sign-up-settings.use-case';
import { SignUpSettingsController } from './presentation/sign-up-settings.controller';
import { SignUpPolicyModule } from './sign-up-policy.module';

/** Choices about the whole instance, made by its administrators. */
@Module({
	imports: [AdminAccessModule, AuditLogModule, ClockModule, IdentityModule, SignUpPolicyModule],
	controllers: [SignUpSettingsController],
	providers: [GetSignUpSettingsUseCase, UpdateSignUpSettingsUseCase],
})
export class InstanceSettingsModule {}
