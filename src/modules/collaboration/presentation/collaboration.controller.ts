import {
	Body,
	Controller,
	Delete,
	Get,
	Inject,
	Param,
	ParseUUIDPipe,
	Post,
	Put,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { AcquireCollaborationLockUseCase } from '../application/use-cases/acquire-collaboration-lock.use-case';
import { GetCollaborationStateUseCase } from '../application/use-cases/get-collaboration-state.use-case';
import { HeartbeatPresenceUseCase } from '../application/use-cases/heartbeat-presence.use-case';
import { LeavePresenceUseCase } from '../application/use-cases/leave-presence.use-case';
import { ReleaseCollaborationLockUseCase } from '../application/use-cases/release-collaboration-lock.use-case';
import { RenewCollaborationLockUseCase } from '../application/use-cases/renew-collaboration-lock.use-case';
import { AcquireCollaborationLockDto } from './dto/acquire-collaboration-lock.dto';
import { CollaborationLockResponseDto } from './dto/collaboration-lock-response.dto';
import { CollaborationPresenceResponseDto } from './dto/collaboration-presence-response.dto';
import { CollaborationStateResponseDto } from './dto/collaboration-state-response.dto';
import { HeartbeatPresenceDto } from './dto/heartbeat-presence.dto';
import { LeavePresenceResponseDto } from './dto/leave-presence-response.dto';
import { ReleaseCollaborationLockResponseDto } from './dto/release-collaboration-lock-response.dto';
import { RenewCollaborationLockDto } from './dto/renew-collaboration-lock.dto';
import {
	toCollaborationResourceState,
	toCollaborationStateResponseDto,
	toLockResponseDto,
	toPresenceResponseDto,
} from './mappers/collaboration-response.mapper';

/** HTTP API for WebSocket-free collaboration state. */
@ApiTags('Collaboration')
@Controller('projects/:projectId/collaboration')
export class CollaborationController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly getState: GetCollaborationStateUseCase,
		private readonly heartbeatPresence: HeartbeatPresenceUseCase,
		private readonly leavePresence: LeavePresenceUseCase,
		private readonly acquireLock: AcquireCollaborationLockUseCase,
		private readonly renewLock: RenewCollaborationLockUseCase,
		private readonly releaseLock: ReleaseCollaborationLockUseCase,
	) {}

	@Get('state')
	@ApiOperation({ summary: 'Read current project collaboration state' })
	@ApiOkResponse({ type: CollaborationStateResponseDto })
	async state(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<CollaborationStateResponseDto> {
		const result = await this.getState.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
		});
		return toCollaborationStateResponseDto(result.state);
	}

	@Post('presence/heartbeat')
	@ApiOperation({ summary: 'Record or refresh current user presence' })
	@ApiOkResponse({ type: CollaborationPresenceResponseDto })
	async heartbeat(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Body() body: HeartbeatPresenceDto,
	): Promise<CollaborationPresenceResponseDto> {
		const result = await this.heartbeatPresence.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
			status: body.status,
			resource:
				body.resource === undefined || body.resource === null
					? null
					: toCollaborationResourceState(body.resource),
			clientId: body.clientId ?? null,
			connectionId: body.connectionId ?? null,
		});
		return toPresenceResponseDto(result.presence);
	}

	@Delete('presence/me')
	@ApiOperation({ summary: 'Remove current user presence from the project' })
	@ApiOkResponse({ type: LeavePresenceResponseDto })
	async leave(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<LeavePresenceResponseDto> {
		return this.leavePresence.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
		});
	}

	@Post('locks')
	@ApiOperation({ summary: 'Acquire an edit lock for one project resource' })
	@ApiCreatedResponse({ type: CollaborationLockResponseDto })
	async acquire(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Body() body: AcquireCollaborationLockDto,
	): Promise<CollaborationLockResponseDto> {
		const result = await this.acquireLock.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
			resource: toCollaborationResourceState(body.resource),
			reason: body.reason ?? null,
			clientId: body.clientId ?? null,
		});
		return toLockResponseDto(result.lock);
	}

	@Put('locks/:lockId/renew')
	@ApiOperation({ summary: 'Renew an owned edit lock' })
	@ApiOkResponse({ type: CollaborationLockResponseDto })
	async renew(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('lockId', new ParseUUIDPipe({ version: '4' })) lockId: string,
		@Body() body: RenewCollaborationLockDto,
	): Promise<CollaborationLockResponseDto> {
		const result = await this.renewLock.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
			lockId: parseEntityId(lockId),
			reason: body.reason ?? null,
			clientId: body.clientId ?? null,
		});
		return toLockResponseDto(result.lock);
	}

	@Delete('locks/:lockId')
	@ApiOperation({ summary: 'Release an owned edit lock' })
	@ApiOkResponse({ type: ReleaseCollaborationLockResponseDto })
	async release(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('lockId', new ParseUUIDPipe({ version: '4' })) lockId: string,
	): Promise<ReleaseCollaborationLockResponseDto> {
		return this.releaseLock.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
			lockId: parseEntityId(lockId),
		});
	}
}
