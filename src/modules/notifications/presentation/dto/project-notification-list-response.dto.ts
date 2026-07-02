import { ApiProperty } from '@nestjs/swagger';

import { ProjectNotificationResponseDto } from './project-notification-response.dto';

class ProjectNotificationPaginationMetaDto {
	@ApiProperty()
	readonly page!: number;

	@ApiProperty()
	readonly pageSize!: number;

	@ApiProperty()
	readonly totalItems!: number;

	@ApiProperty()
	readonly totalPages!: number;
}

/** Paginated project notifications for the current member. */
export class ProjectNotificationListResponseDto {
	@ApiProperty({ type: [ProjectNotificationResponseDto] })
	readonly items!: readonly ProjectNotificationResponseDto[];

	@ApiProperty({ type: ProjectNotificationPaginationMetaDto })
	readonly meta!: ProjectNotificationPaginationMetaDto;

	@ApiProperty()
	readonly unreadCount!: number;
}
