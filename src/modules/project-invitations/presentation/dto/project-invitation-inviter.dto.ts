import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Denormalized inviter identity shown on project invitation records. */
export class ProjectInvitationInviterDto {
	@ApiProperty({ format: 'uuid' })
	readonly userId!: string;

	@ApiProperty()
	readonly displayName!: string;

	@ApiPropertyOptional({ nullable: true })
	readonly email!: string | null;
}
