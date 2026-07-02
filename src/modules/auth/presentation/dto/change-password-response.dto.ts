import { ApiProperty } from '@nestjs/swagger';

export class ChangePasswordResponseDto {
	@ApiProperty({ example: true })
	readonly changed!: boolean;

	@ApiProperty({ example: 2 })
	readonly sessionsRevoked!: number;

	@ApiProperty({ example: 1 })
	readonly apiTokensRevoked!: number;
}
