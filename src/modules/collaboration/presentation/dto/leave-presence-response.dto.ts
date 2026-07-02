import { ApiProperty } from '@nestjs/swagger';

/** Response returned after removing current user presence. */
export class LeavePresenceResponseDto {
	@ApiProperty()
	readonly left!: boolean;
}
