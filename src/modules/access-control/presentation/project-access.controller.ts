import type { Response } from 'express';

import {
	Body,
	Controller,
	Get,
	Headers,
	Inject,
	Param,
	ParseUUIDPipe,
	Put,
	Res,
} from '@nestjs/common';
import { ApiHeader, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { ApplicationError } from '@/shared/application/application-error';
import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import type { ProjectRoleResolver } from '../application/types/project-role-resolver.interface';
import type { ProjectAccessView } from '../domain/types/project-access-list.interface';

import { PROJECT_ROLE_RESOLVER } from '../application/tokens/access-control.tokens';
import { GetProjectAccessUseCase } from '../application/use-cases/get-project-access.use-case';
import { ReplaceProjectAccessUseCase } from '../application/use-cases/replace-project-access.use-case';
import { projectAccessEtag } from '../domain/project-access-etag';
import { getProjectPermissionsForRole } from '../domain/project-permissions';
import {
	MyProjectAccessResponseDto,
	ProjectAccessResponseDto,
	WriteProjectAccessDto,
} from './dto/project-access.dto';

@ApiTags('Project Access')
@Controller('projects/:projectId/access')
export class ProjectAccessController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		@Inject(PROJECT_ROLE_RESOLVER)
		private readonly roles: ProjectRoleResolver,
		private readonly getAccess: GetProjectAccessUseCase,
		private readonly replaceAccess: ReplaceProjectAccessUseCase,
	) {}

	@Get('me')
	@ApiOperation({ summary: 'What the signed-in person may do in this project' })
	@ApiOkResponse({ type: MyProjectAccessResponseDto })
	async mine(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<MyProjectAccessResponseDto> {
		const { userId } = this.currentActor.getRequiredActor();
		const role = await this.roles.resolve(parseEntityId(projectId), userId);
		return { role, permissions: role === null ? [] : getProjectPermissionsForRole(role) };
	}

	@Get()
	@ApiOperation({ summary: 'List who has access to a project' })
	@ApiOkResponse({ type: ProjectAccessResponseDto })
	async get(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Res({ passthrough: true }) response: Response,
	): Promise<ProjectAccessResponseDto> {
		const access = await this.getAccess.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
		});
		return respond(access, response);
	}

	@Put()
	@ApiOperation({ summary: 'Replace who has access to a project' })
	@ApiHeader({ name: 'If-Match', required: true })
	@ApiOkResponse({ type: ProjectAccessResponseDto })
	async replace(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: WriteProjectAccessDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ProjectAccessResponseDto> {
		if (ifMatch === undefined) {
			throw new ApplicationError('PRECONDITION_REQUIRED', 'If-Match is required.');
		}
		const access = await this.replaceAccess.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
			expectedEtag: ifMatch,
			access: {
				members: body.members.map(({ userId, role }) => ({
					userId: parseEntityId(userId),
					role,
				})),
				teams: body.teams.map(({ teamId, role }) => ({
					teamId: parseEntityId(teamId),
					role,
				})),
				deniedUserIds: body.deniedUserIds.map(parseEntityId),
			},
		});
		return respond(access, response);
	}
}

function respond(access: ProjectAccessView, response: Response): ProjectAccessResponseDto {
	const etag = projectAccessEtag(access);
	response.setHeader('ETag', etag);
	return {
		etag,
		members: [...access.members],
		teams: [...access.teams],
		deniedUserIds: [...access.deniedUserIds],
		inherited: {
			namespaceId: access.inherited.namespaceId,
			namespaceName: access.inherited.namespaceName,
			members: [...access.inherited.members],
			teams: [...access.inherited.teams],
		},
	};
}
