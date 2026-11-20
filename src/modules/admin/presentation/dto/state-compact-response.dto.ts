import { ApiProperty } from '@nestjs/swagger';

import type { DatabaseProvider } from '@/platform/config/env.schema';

import { StateIntegrityResponseDto } from './state-integrity-response.dto';

class StateCollectionCompactionDto {
	@ApiProperty()
	readonly name!: string;

	@ApiProperty()
	readonly compacted!: boolean;

	@ApiProperty({ nullable: true })
	readonly skippedReason!: string | null;

	@ApiProperty({ minimum: 0 })
	readonly beforeCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly afterCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly removedMalformedRecordCount!: number;
}

/** Result for database compaction. */
export class StateCompactResponseDto {
	@ApiProperty({ format: 'date-time' })
	readonly compactedAt!: string;

	@ApiProperty({ enum: ['sqlite', 'postgresql'] })
	readonly provider!: DatabaseProvider;

	@ApiProperty({ description: 'Database file path or redacted connection target.' })
	readonly location!: string;

	@ApiProperty()
	readonly dryRun!: boolean;

	@ApiProperty({ minimum: 0 })
	readonly collectionCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly compactedCollectionCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly skippedCollectionCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly beforeRecordCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly afterRecordCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly removedMalformedRecordCount!: number;

	@ApiProperty({ type: StateIntegrityResponseDto })
	readonly integrity!: StateIntegrityResponseDto;

	@ApiProperty({ type: [StateCollectionCompactionDto] })
	readonly collections!: readonly StateCollectionCompactionDto[];
}
