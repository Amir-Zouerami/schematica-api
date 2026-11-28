import { Inject, Injectable } from '@nestjs/common';

import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { InstanceAuthorizer } from '@/shared/application/types/instance-authorizer.interface';
import type { SignUpSettings } from '@/shared/application/types/sign-up-settings.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { INSTANCE_AUTHORIZER } from '@/shared/application/tokens/instance-authorizer.token';

import type { SignUpSettingsRepository } from '../types/sign-up-settings-repository.interface';

import { SIGN_UP_SETTINGS_REPOSITORY } from '../tokens/instance-settings.tokens';

@Injectable()
export class GetSignUpSettingsUseCase implements UseCase<AuthenticatedActor, SignUpSettings> {
	constructor(
		@Inject(INSTANCE_AUTHORIZER)
		private readonly instance: InstanceAuthorizer,
		@Inject(SIGN_UP_SETTINGS_REPOSITORY)
		private readonly settings: SignUpSettingsRepository,
	) {}

	async execute(actor: AuthenticatedActor): Promise<SignUpSettings> {
		await this.instance.requireAdmin(actor);
		return this.settings.current();
	}
}
