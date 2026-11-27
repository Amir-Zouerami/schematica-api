import type { Response } from 'express';

import {
	Body,
	Controller,
	Get,
	HttpCode,
	Inject,
	Param,
	ParseUUIDPipe,
	Put,
	Res,
	StreamableFile,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { AccountDirectory } from '@/shared/application/types/account-directory.interface';
import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';
import type { ProfilePictures } from '@/shared/application/types/profile-pictures.interface';

import { ApplicationError } from '@/shared/application/application-error';
import { ACCOUNT_DIRECTORY } from '@/shared/application/tokens/account-directory.token';
import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { PROFILE_PICTURES } from '@/shared/application/tokens/profile-pictures.token';
import { parseEntityId } from '@/shared/domain/entity-id';
import { PictureUploadDto } from '@/shared/presentation/picture-upload.dto';

import { UserDirectoryResponseDto } from './dto/user-directory-response.dto';

/** Who is on this instance, for the pickers, and what they look like. */
@ApiTags('Users')
@Controller()
export class UsersController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		@Inject(ACCOUNT_DIRECTORY)
		private readonly accounts: AccountDirectory,
		@Inject(PROFILE_PICTURES)
		private readonly pictures: ProfilePictures,
	) {}

	@Get('users')
	@ApiOperation({ summary: 'List the people on this instance' })
	@ApiOkResponse({ type: UserDirectoryResponseDto })
	async list(): Promise<UserDirectoryResponseDto> {
		const actor = this.currentActor.getRequiredActor();
		const [viewer, users] = await Promise.all([
			this.accounts.getUser(actor),
			this.accounts.listUsers(),
		]);
		// Anyone GitLab vouches for can become a guest, so guests do not get everyone's address.
		const maySee = (userId: string) => viewer.systemRole !== 'guest' || userId === viewer.id;
		return {
			items: users.map(({ id, displayName, email, status, hasPicture }) => ({
				id,
				displayName,
				email: maySee(id) ? email : null,
				active: status === 'active',
				hasPicture,
			})),
		};
	}

	@Get('users/:userId/picture')
	@ApiOperation({ summary: 'Download a profile picture' })
	async picture(
		@Param('userId', new ParseUUIDPipe({ version: '4' })) userId: string,
		@Res({ passthrough: true }) response: Response,
	): Promise<StreamableFile> {
		this.currentActor.getRequiredActor();
		const picture = await this.pictures.get(parseEntityId(userId));
		if (picture === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'There is no picture.');
		}
		response.setHeader('Content-Type', picture.contentType);
		response.setHeader('X-Content-Type-Options', 'nosniff');
		response.setHeader('Cache-Control', 'private, max-age=300');
		return new StreamableFile(picture.content);
	}

	@Put('auth/me/picture')
	@HttpCode(204)
	@ApiOperation({ summary: 'Set your profile picture' })
	@ApiNoContentResponse()
	async setMine(@Body() body: PictureUploadDto): Promise<void> {
		const actor = this.currentActor.getRequiredActor();
		await this.pictures.set(actor.userId, Buffer.from(body.data, 'base64'));
	}
}
