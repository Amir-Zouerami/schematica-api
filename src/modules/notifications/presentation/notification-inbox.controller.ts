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

import { NotificationInboxService } from '../application/use-cases/notification-inbox.service';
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

@ApiTags('Notifications')
@Controller('notifications')
export class NotificationInboxController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly inbox: NotificationInboxService,
	) {}

	@Get()
	@ApiOperation({ summary: 'List your notifications from every project' })
	@ApiOkResponse({ type: ProjectNotificationListResponseDto })
	async list(
		@Query() query: ListProjectNotificationsQueryDto,
	): Promise<ProjectNotificationListResponseDto> {
		const { userId } = this.currentActor.getRequiredActor();
		return toProjectNotificationListResponseDto(
			await this.inbox.list(userId, {
				page: query.page,
				pageSize: query.pageSize,
				unreadOnly: query.unreadOnly === 'true',
			}),
		);
	}

	@Patch(':notificationId/read-state')
	@ApiOperation({ summary: 'Mark one of your notifications read or unread' })
	@ApiOkResponse({ type: ProjectNotificationResponseDto })
	async setReadState(
		@Param('notificationId', new ParseUUIDPipe({ version: '4' })) notificationId: string,
		@Body() body: MarkProjectNotificationReadDto,
	): Promise<ProjectNotificationResponseDto> {
		const { userId } = this.currentActor.getRequiredActor();
		return toProjectNotificationResponseDto(
			await this.inbox.setRead(userId, parseEntityId(notificationId), body.read),
		);
	}

	@Post('read-all')
	@ApiOperation({ summary: 'Mark all your notifications read' })
	@ApiOkResponse({ type: MarkProjectNotificationsReadResponseDto })
	async markAllRead(): Promise<MarkProjectNotificationsReadResponseDto> {
		const { userId } = this.currentActor.getRequiredActor();
		return toMarkProjectNotificationsReadResponseDto(await this.inbox.markAllRead(userId));
	}
}
