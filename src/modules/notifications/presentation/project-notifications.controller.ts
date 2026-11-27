import {
	Body,
	Controller,
	Get,
	Inject,
	Param,
	ParseUUIDPipe,
	Patch,
	Post,
	Query,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { ListProjectNotificationsUseCase } from '../application/use-cases/list-project-notifications.use-case';
import { MarkProjectNotificationReadUseCase } from '../application/use-cases/mark-project-notification-read.use-case';
import { MarkProjectNotificationsReadUseCase } from '../application/use-cases/mark-project-notifications-read.use-case';
import { ListProjectNotificationsQueryDto } from './dto/list-project-notifications-query.dto';
import { MarkProjectNotificationReadDto } from './dto/mark-project-notification-read.dto';
import { MarkProjectNotificationsReadResponseDto } from './dto/mark-project-notifications-read-response.dto';
import { ProjectNotificationListResponseDto } from './dto/project-notification-list-response.dto';
import { ProjectNotificationResponseDto } from './dto/project-notification-response.dto';
import {
	toMarkProjectNotificationsReadResponseDto,
	toProjectNotificationListResponseDto,
	toProjectNotificationResponseDto,
} from './mappers/project-notification-response.mapper';

/** HTTP adapter for current-member project notifications. */
@ApiTags('Project notifications')
@Controller('projects/:projectId/notifications')
export class ProjectNotificationsController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listProjectNotifications: ListProjectNotificationsUseCase,
		private readonly markProjectNotificationRead: MarkProjectNotificationReadUseCase,
		private readonly markProjectNotificationsRead: MarkProjectNotificationsReadUseCase,
	) {}

	@Get()
	@ApiOperation({ summary: 'List current member project notifications' })
	@ApiOkResponse({ type: ProjectNotificationListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Query() query: ListProjectNotificationsQueryDto,
	): Promise<ProjectNotificationListResponseDto> {
		const result = await this.listProjectNotifications.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
			unreadOnly: query.unreadOnly === 'true',
			page: query.page,
			pageSize: query.pageSize,
		});
		return toProjectNotificationListResponseDto(result);
	}

	@Patch(':notificationId/read-state')
	@ApiOperation({ summary: 'Set current member notification read state' })
	@ApiOkResponse({ type: ProjectNotificationResponseDto })
	async setReadState(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('notificationId', new ParseUUIDPipe({ version: '4' })) notificationId: string,
		@Body() body: MarkProjectNotificationReadDto,
	): Promise<ProjectNotificationResponseDto> {
		const result = await this.markProjectNotificationRead.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
			notificationId: parseEntityId(notificationId),
			read: body.read,
		});
		return toProjectNotificationResponseDto(result.notification);
	}

	@Post('read-all')
	@ApiOperation({ summary: 'Mark all current member project notifications as read' })
	@ApiOkResponse({ type: MarkProjectNotificationsReadResponseDto })
	async markAllRead(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<MarkProjectNotificationsReadResponseDto> {
		const result = await this.markProjectNotificationsRead.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
		});
		return toMarkProjectNotificationsReadResponseDto(result.updatedCount);
	}
}
