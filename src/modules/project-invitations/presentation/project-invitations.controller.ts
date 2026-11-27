import { Body, Controller, Delete, Get, Inject, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { AcceptProjectInvitationUseCase } from '../application/use-cases/accept-project-invitation.use-case';
import { CreateProjectInvitationUseCase } from '../application/use-cases/create-project-invitation.use-case';
import { ListMyProjectInvitationsUseCase } from '../application/use-cases/list-my-project-invitations.use-case';
import { ListProjectInvitationsUseCase } from '../application/use-cases/list-project-invitations.use-case';
import { RevokeProjectInvitationUseCase } from '../application/use-cases/revoke-project-invitation.use-case';
import { CreateProjectInvitationDto } from './dto/create-project-invitation.dto';
import { DeleteProjectInvitationResponseDto } from './dto/delete-project-invitation-response.dto';
import { MyProjectInvitationListResponseDto } from './dto/my-project-invitation-list-response.dto';
import { ProjectInvitationListResponseDto } from './dto/project-invitation-list-response.dto';
import { ProjectInvitationResponseDto } from './dto/project-invitation-response.dto';
import {
	toMyProjectInvitationListResponseDto,
	toProjectInvitationListResponseDto,
	toProjectInvitationResponseDto,
} from './mappers/project-invitation-response.mapper';

/** HTTP adapter for project invitation management and personal invitation acceptance. */
@ApiTags('Project invitations')
@Controller()
export class ProjectInvitationsController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listProjectInvitations: ListProjectInvitationsUseCase,
		private readonly listMyProjectInvitations: ListMyProjectInvitationsUseCase,
		private readonly createProjectInvitation: CreateProjectInvitationUseCase,
		private readonly acceptProjectInvitation: AcceptProjectInvitationUseCase,
		private readonly revokeProjectInvitation: RevokeProjectInvitationUseCase,
	) {}

	@Get('projects/:projectId/invitations')
	@ApiOperation({ summary: 'List project invitations' })
	@ApiOkResponse({ type: ProjectInvitationListResponseDto })
	async listForProject(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<ProjectInvitationListResponseDto> {
		const actor = this.currentActor.getRequiredActor();
		const invitations = await this.listProjectInvitations.execute({
			projectId: parseEntityId(projectId),
			actorUserId: actor.userId,
		});

		return toProjectInvitationListResponseDto(invitations);
	}

	@Post('projects/:projectId/invitations')
	@ApiOperation({ summary: 'Create a project invitation' })
	@ApiCreatedResponse({ type: ProjectInvitationResponseDto })
	async createForProject(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Body() body: CreateProjectInvitationDto,
	): Promise<ProjectInvitationResponseDto> {
		const actor = this.currentActor.getRequiredActor();
		const invitation = await this.createProjectInvitation.execute({
			projectId: parseEntityId(projectId),
			actor,
			email: body.email,
			role: body.role,
		});

		return toProjectInvitationResponseDto(invitation);
	}

	@Delete('projects/:projectId/invitations/:invitationId')
	@ApiOperation({ summary: 'Revoke a project invitation' })
	@ApiOkResponse({ type: DeleteProjectInvitationResponseDto })
	async revokeForProject(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('invitationId', new ParseUUIDPipe({ version: '4' })) invitationId: string,
	): Promise<DeleteProjectInvitationResponseDto> {
		const actor = this.currentActor.getRequiredActor();
		await this.revokeProjectInvitation.execute({
			projectId: parseEntityId(projectId),
			invitationId: parseEntityId(invitationId),
			actor,
		});

		return { revoked: true };
	}

	@Get('invitations/pending')
	@ApiOperation({ summary: 'List pending invitations for the current user email' })
	@ApiOkResponse({ type: MyProjectInvitationListResponseDto })
	async listMine(): Promise<MyProjectInvitationListResponseDto> {
		const actor = this.currentActor.getRequiredActor();
		const invitations = await this.listMyProjectInvitations.execute({ actor });
		return toMyProjectInvitationListResponseDto(invitations);
	}

	@Post('invitations/:invitationId/accept')
	@ApiOperation({ summary: 'Accept a project invitation' })
	@ApiOkResponse({ type: ProjectInvitationResponseDto })
	async accept(
		@Param('invitationId', new ParseUUIDPipe({ version: '4' })) invitationId: string,
	): Promise<ProjectInvitationResponseDto> {
		const actor = this.currentActor.getRequiredActor();
		const invitation = await this.acceptProjectInvitation.execute({
			invitationId: parseEntityId(invitationId),
			actor,
		});

		return toProjectInvitationResponseDto(invitation);
	}
}
