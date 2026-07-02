import { ApiProperty } from '@nestjs/swagger';

export class AuthSessionResponseDto {
	@ApiProperty()
	id!: string;

	@ApiProperty()
	userId!: string;

	@ApiProperty()
	createdAt!: string;

	@ApiProperty()
	expiresAt!: string;

	@ApiProperty()
	lastUsedAt!: string;

	@ApiProperty({ nullable: true })
	revokedAt!: string | null;

	@ApiProperty()
	active!: boolean;
}
