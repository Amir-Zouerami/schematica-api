import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { projectNotificationKinds } from '@/modules/notifications/domain/types/notification-kind.type';

import { NotificationActorResponseDto } from './notification-actor-response.dto';
import { NotificationSubjectResponseDto } from './notification-subject-response.dto';

/** Project notification response. */
export class ProjectNotificationResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly id!: string;

	@ApiProperty({ format: 'uuid' })
	readonly projectId!: string;

	@ApiProperty({ format: 'uuid' })
	readonly recipientUserId!: string;

	@ApiProperty({ enum: projectNotificationKinds })
	readonly kind!: string;

	@ApiProperty({ type: NotificationActorResponseDto })
	readonly actor!: NotificationActorResponseDto;

	@ApiProperty({ type: NotificationSubjectResponseDto })
	readonly subject!: NotificationSubjectResponseDto;

	@ApiProperty()
	readonly title!: string;

	@ApiProperty()
	readonly body!: string;

	@ApiPropertyOptional({ format: 'date-time', nullable: true })
	readonly readAt!: string | null;

	@ApiProperty({ format: 'date-time' })
	readonly createdAt!: string;

	@ApiProperty({ format: 'date-time' })
	readonly updatedAt!: string;
}
