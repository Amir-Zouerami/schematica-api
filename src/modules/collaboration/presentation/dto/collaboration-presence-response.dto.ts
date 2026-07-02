import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { CollaborationActorResponseDto } from './collaboration-actor-response.dto';
import { CollaborationResourceResponseDto } from './collaboration-resource-response.dto';

/** Live project presence response. */
export class CollaborationPresenceResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly id!: string;

	@ApiProperty({ format: 'uuid' })
	readonly projectId!: string;

	@ApiProperty({ type: CollaborationActorResponseDto })
	readonly actor!: CollaborationActorResponseDto;

	@ApiProperty({ enum: ['viewing', 'editing', 'idle'] })
	readonly status!: 'viewing' | 'editing' | 'idle';

	@ApiPropertyOptional({ type: CollaborationResourceResponseDto, nullable: true })
	readonly resource!: CollaborationResourceResponseDto | null;

	@ApiPropertyOptional({ nullable: true })
	readonly clientId!: string | null;

	@ApiPropertyOptional({ nullable: true })
	readonly connectionId!: string | null;

	@ApiProperty({ format: 'date-time' })
	readonly lastSeenAt!: string;

	@ApiProperty({ format: 'date-time' })
	readonly expiresAt!: string;
}
