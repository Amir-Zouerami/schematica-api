import { ApiProperty } from '@nestjs/swagger';

/** Response returned when a pending invitation is revoked. */
export class DeleteProjectInvitationResponseDto {
	@ApiProperty()
	readonly revoked!: boolean;
}
