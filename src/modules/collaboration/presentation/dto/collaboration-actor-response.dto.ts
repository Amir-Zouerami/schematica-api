import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Actor snapshot returned in collaboration presence and lock responses. */
export class CollaborationActorResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly userId!: string;

	@ApiProperty()
	readonly displayName!: string;

	@ApiPropertyOptional({ nullable: true })
	readonly email!: string | null;
}
