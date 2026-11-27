import { ApiProperty } from '@nestjs/swagger';

export class TeamResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly id!: string;

	@ApiProperty()
	readonly name!: string;

	@ApiProperty({ type: [String] })
	readonly memberIds!: readonly string[];
}

export class TeamListResponseDto {
	@ApiProperty({ type: [TeamResponseDto] })
	readonly items!: readonly TeamResponseDto[];
}
