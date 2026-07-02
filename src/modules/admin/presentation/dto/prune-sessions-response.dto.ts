import { ApiProperty } from '@nestjs/swagger';

/** Result of deleting revoked or expired bearer credentials from persistence. */
export class PruneSessionsResponseDto {
	@ApiProperty({ minimum: 0 })
	readonly deletedCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly sessionsDeletedCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly apiTokensDeletedCount!: number;
}
