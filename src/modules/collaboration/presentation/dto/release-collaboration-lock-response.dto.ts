import { ApiProperty } from '@nestjs/swagger';

/** Response returned after a lock release request. */
export class ReleaseCollaborationLockResponseDto {
	@ApiProperty()
	readonly released!: boolean;
}
