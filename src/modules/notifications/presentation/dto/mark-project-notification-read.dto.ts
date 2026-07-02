import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

/** Request body for setting notification read state. */
export class MarkProjectNotificationReadDto {
	@ApiProperty()
	@IsBoolean()
	readonly read!: boolean;
}
