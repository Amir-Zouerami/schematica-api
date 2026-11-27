import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { LocalAuthService } from '@/platform/auth/local-auth.service';
import { parseEntityId } from '@/shared/domain/entity-id';

import { AdminAuthorizationService } from '../application/admin-authorization.service';
import { AdminUserListResponseDto } from './dto/admin-user-list-response.dto';
import { AdminUserResponseDto } from './dto/admin-user-response.dto';
import { PruneSessionsResponseDto } from './dto/prune-sessions-response.dto';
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
		private readonly adminAuthorization: AdminAuthorizationService,
		private readonly auth: LocalAuthService,
	) {}

	@Get('users')
	@ApiOperation({ summary: 'List local users for this Schematica instance' })
	@ApiOkResponse({ type: AdminUserListResponseDto })
	async listUsers(): Promise<AdminUserListResponseDto> {
		await this.adminAuthorization.getRequiredAdminActor();
		return toAdminUserListResponseDto(await this.auth.listUsers());
	}

	@Patch('users/:userId')
	@ApiOperation({ summary: 'Change a local user status or instance role' })
	@ApiOkResponse({ type: AdminUserResponseDto })
	async updateUser(
		@Param('userId', new ParseUUIDPipe({ version: '4' })) userId: string,
		@Body() body: UpdateAdminUserDto,
	): Promise<AdminUserResponseDto> {
		const actor = await this.adminAuthorization.getRequiredAdminActor();
		const user = await this.auth.updateUserAdministration({
			actor,
			userId: parseEntityId(userId),
			...(body.status === undefined ? {} : { status: body.status }),
			...(body.systemRole === undefined ? {} : { systemRole: body.systemRole }),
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
