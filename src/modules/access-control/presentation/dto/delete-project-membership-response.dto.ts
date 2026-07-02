import { ApiProperty } from '@nestjs/swagger';

/** Response returned after a project membership is removed. */
export class DeleteProjectMembershipResponseDto {
	@ApiProperty({ example: true })
	readonly deleted!: boolean;
}
