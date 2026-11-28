import { Body, Controller, Get, Inject, Patch } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';

import { GetSignUpSettingsUseCase } from '../application/use-cases/get-sign-up-settings.use-case';
import { UpdateSignUpSettingsUseCase } from '../application/use-cases/update-sign-up-settings.use-case';
import { SignUpSettingsResponseDto, UpdateSignUpSettingsDto } from './dto/sign-up-settings.dto';

@ApiTags('Admin')
@Controller('admin/sign-up-settings')
export class SignUpSettingsController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly getSettings: GetSignUpSettingsUseCase,
		private readonly updateSettings: UpdateSignUpSettingsUseCase,
	) {}

	@Get()
	@ApiOperation({ summary: 'Read who may create their own account' })
	@ApiOkResponse({ type: SignUpSettingsResponseDto })
	get(): Promise<SignUpSettingsResponseDto> {
		return this.getSettings.execute(this.currentActor.getRequiredActor());
	}

	@Patch()
	@ApiOperation({ summary: 'Change who may create their own account' })
	@ApiOkResponse({ type: SignUpSettingsResponseDto })
	update(@Body() body: UpdateSignUpSettingsDto): Promise<SignUpSettingsResponseDto> {
		return this.updateSettings.execute({
			actor: this.currentActor.getRequiredActor(),
			changes: {
				...(body.password === undefined ? {} : { password: body.password }),
				...(body.external === undefined ? {} : { external: body.external }),
			},
		});
	}
}
