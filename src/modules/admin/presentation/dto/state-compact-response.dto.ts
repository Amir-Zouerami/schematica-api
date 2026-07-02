import { ApiProperty } from '@nestjs/swagger';

import type { JsonStoreProvider } from '@/platform/persistence/types/json-store-provider.type';

import { StateIntegrityResponseDto } from './state-integrity-response.dto';

class StateCollectionCompactionDto {
	@ApiProperty()
	readonly name!: string;

	@ApiProperty()
	readonly exists!: boolean;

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

	@ApiProperty({ minimum: 0 })
	readonly duplicateIdentityCount!: number;
}

/** Result for configured persistence state compaction. */
export class StateCompactResponseDto {
	@ApiProperty({ format: 'date-time' })
	readonly compactedAt!: string;

	@ApiProperty({ enum: ['local-json-files', 'sqlite', 'postgresql'] })
	readonly provider!: JsonStoreProvider;

	@ApiProperty()
	readonly rootDir!: string;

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

	@ApiProperty({ minimum: 0 })
	readonly duplicateIdentityCount!: number;

	@ApiProperty({ type: StateIntegrityResponseDto })
	readonly integrity!: StateIntegrityResponseDto;

	@ApiProperty({ type: [StateCollectionCompactionDto] })
	readonly collections!: readonly StateCollectionCompactionDto[];
}
