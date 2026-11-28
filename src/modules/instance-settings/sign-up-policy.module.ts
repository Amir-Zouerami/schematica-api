import { Global, Module } from '@nestjs/common';

import { SIGN_UP_POLICY } from '@/shared/application/tokens/sign-up-policy.token';

import { SIGN_UP_SETTINGS_REPOSITORY } from './application/tokens/instance-settings.tokens';
import { SqlSignUpSettingsRepository } from './infrastructure/repositories/sql-sign-up-settings.repository';

/** Global because signing in, which every feature relies on, must consult the policy. */
@Global()
@Module({
	providers: [
		{ provide: SIGN_UP_SETTINGS_REPOSITORY, useClass: SqlSignUpSettingsRepository },
		{ provide: SIGN_UP_POLICY, useExisting: SIGN_UP_SETTINGS_REPOSITORY },
	],
	exports: [SIGN_UP_SETTINGS_REPOSITORY, SIGN_UP_POLICY],
})
export class SignUpPolicyModule {}
