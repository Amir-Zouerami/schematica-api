import { HttpCode, Inject, Put } from '@nestjs/common';
import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse } from '@nestjs/swagger';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { AccountAdministration } from '@/modules/admin/application/types/account-administration.interface';
import type { CurrentAdminProvider } from '@/shared/application/types/current-admin-provider.interface';

import { ACCOUNT_ADMINISTRATION } from '@/modules/admin/application/tokens/admin.tokens';
import { CURRENT_ADMIN_PROVIDER } from '@/shared/application/tokens/current-admin-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';
import { PictureUploadDto } from '@/shared/presentation/picture-upload.dto';

import { AdministerAccountsService } from '../application/use-cases/administer-accounts.service';
import { AdminUserListResponseDto } from './dto/admin-user-list-response.dto';
import { AdminUserResponseDto } from './dto/admin-user-response.dto';
import { CreateAdminUserDto } from './dto/create-admin-user.dto';
import { PruneSessionsResponseDto } from './dto/prune-sessions-response.dto';
import { ResetUserPasswordDto } from './dto/reset-user-password.dto';
import { UpdateAdminUserDto } from './dto/update-admin-user.dto';
import {
	toAdminUserListResponseDto,
	toAdminUserResponseDto,
} from './mappers/admin-user-response.mapper';

/** HTTP adapter for instance-wide local user administration. */
@ApiTags('Admin')
@Controller('admin')
export class AdminUsersController {
	constructor(
		@Inject(CURRENT_ADMIN_PROVIDER)
		private readonly adminAuthorization: CurrentAdminProvider,
		@Inject(ACCOUNT_ADMINISTRATION)
		private readonly auth: AccountAdministration,
		private readonly accounts: AdministerAccountsService,
	) {}

	@Get('users')
	@ApiOperation({ summary: 'List local users for this Schematica instance' })
	@ApiOkResponse({ type: AdminUserListResponseDto })
	async listUsers(): Promise<AdminUserListResponseDto> {
		await this.adminAuthorization.getRequiredAdminActor();
		return toAdminUserListResponseDto(await this.auth.listUsers());
	}

	@Post('users')
	@ApiOperation({ summary: 'Create an account for someone' })
	@ApiCreatedResponse({ type: AdminUserResponseDto })
	async createUser(@Body() body: CreateAdminUserDto): Promise<AdminUserResponseDto> {
		const actor = await this.adminAuthorization.getRequiredAdminActor();
		return toAdminUserResponseDto(
			await this.accounts.create(actor, {
				email: body.email,
				displayName: body.displayName,
				password: body.password,
				systemRole: body.systemRole,
			}),
		);
	}

	@Put('users/:userId/password')
	@HttpCode(204)
	@ApiOperation({ summary: 'Reset a user password and revoke their sessions' })
	@ApiNoContentResponse()
	async resetPassword(
		@Param('userId', new ParseUUIDPipe({ version: '4' })) userId: string,
		@Body() body: ResetUserPasswordDto,
	): Promise<void> {
		const actor = await this.adminAuthorization.getRequiredAdminActor();
		await this.accounts.resetPassword(actor, parseEntityId(userId), body.password);
	}

	@Put('users/:userId/picture')
	@HttpCode(204)
	@ApiOperation({ summary: 'Set a user profile picture' })
	@ApiNoContentResponse()
	async setPicture(
		@Param('userId', new ParseUUIDPipe({ version: '4' })) userId: string,
		@Body() body: PictureUploadDto,
	): Promise<void> {
		const actor = await this.adminAuthorization.getRequiredAdminActor();
		await this.accounts.setPicture(
			actor,
			parseEntityId(userId),
			Buffer.from(body.data, 'base64'),
		);
	}

	@Patch('users/:userId')
	@ApiOperation({ summary: 'Change a local user status or instance role' })
	@ApiOkResponse({ type: AdminUserResponseDto })
	async updateUser(
		@Param('userId', new ParseUUIDPipe({ version: '4' })) userId: string,
		@Body() body: UpdateAdminUserDto,
	): Promise<AdminUserResponseDto> {
		const actor = await this.adminAuthorization.getRequiredAdminActor();
		const user = await this.accounts.update(actor, parseEntityId(userId), {
			...(body.status === undefined ? {} : { status: body.status }),
			...(body.systemRole === undefined ? {} : { systemRole: body.systemRole }),
			...(body.displayName === undefined ? {} : { displayName: body.displayName }),
			...(body.emailVerified === undefined ? {} : { emailVerified: body.emailVerified }),
		});

		return toAdminUserResponseDto(user);
	}

	@Post('maintenance/prune-sessions')
	@ApiOperation({
		summary: 'Delete expired or revoked local bearer credentials from persistence',
	})
	@ApiOkResponse({ type: PruneSessionsResponseDto })
	async pruneSessions(): Promise<PruneSessionsResponseDto> {
		await this.adminAuthorization.getRequiredAdminActor();
		return this.auth.pruneInactiveCredentials();
	}
}
