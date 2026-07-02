import { ApiProperty } from '@nestjs/swagger';

export class AuthApiTokenResponseDto {
	@ApiProperty()
	id!: string;

	@ApiProperty()
	userId!: string;

	@ApiProperty({ example: 'CI release exporter' })
	name!: string;

	@ApiProperty()
	createdAt!: string;

	@ApiProperty({ nullable: true })
	expiresAt!: string | null;

	@ApiProperty({ nullable: true })
	lastUsedAt!: string | null;

	@ApiProperty({ nullable: true })
	revokedAt!: string | null;

	@ApiProperty()
	active!: boolean;
}
