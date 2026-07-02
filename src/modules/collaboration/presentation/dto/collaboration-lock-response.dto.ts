import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { CollaborationActorResponseDto } from './collaboration-actor-response.dto';
import { CollaborationResourceResponseDto } from './collaboration-resource-response.dto';

/** Live collaboration lock response. */
export class CollaborationLockResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly id!: string;

	@ApiProperty({ format: 'uuid' })
	readonly projectId!: string;

	@ApiProperty({ type: CollaborationResourceResponseDto })
	readonly resource!: CollaborationResourceResponseDto;

	@ApiProperty({ type: CollaborationActorResponseDto })
	readonly owner!: CollaborationActorResponseDto;

	@ApiPropertyOptional({ nullable: true })
	readonly reason!: string | null;

	@ApiPropertyOptional({ nullable: true })
	readonly clientId!: string | null;

	@ApiProperty({ format: 'date-time' })
	readonly createdAt!: string;

	@ApiProperty({ format: 'date-time' })
	readonly renewedAt!: string;

	@ApiProperty({ format: 'date-time' })
	readonly expiresAt!: string;
}
