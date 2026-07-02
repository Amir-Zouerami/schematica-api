import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Notification actor response. */
export class NotificationActorResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly userId!: string;

	@ApiProperty()
	readonly displayName!: string;

	@ApiPropertyOptional({ nullable: true })
	readonly email!: string | null;
}
