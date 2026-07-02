import { ApiProperty } from '@nestjs/swagger';

/** Bulk notification read response. */
export class MarkProjectNotificationsReadResponseDto {
	@ApiProperty()
	readonly updatedCount!: number;
}
