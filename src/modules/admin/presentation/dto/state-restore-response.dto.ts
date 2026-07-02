import { ApiProperty } from '@nestjs/swagger';

class StateRestoreIssueDto {
	@ApiProperty({
		enum: ['INVALID_VERSION', 'INVALID_COLLECTION', 'INVALID_RECORD', 'DUPLICATE_COLLECTION'],
	})
	readonly code!:
		| 'INVALID_VERSION'
		| 'INVALID_COLLECTION'
		| 'INVALID_RECORD'
		| 'DUPLICATE_COLLECTION';

	@ApiProperty()
	readonly message!: string;

	@ApiProperty({ nullable: true })
	readonly collectionName!: string | null;

	@ApiProperty({ nullable: true })
	readonly recordIndex!: number | null;
}

class StateRestoreCollectionDto {
	@ApiProperty()
	readonly name!: string;

	@ApiProperty({ minimum: 0 })
	readonly incomingCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly existingCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly writtenCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly insertedCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly replacedCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly skippedCount!: number;
}

/** Validation and execution result for local state snapshot restore. */
export class StateRestoreResponseDto {
	@ApiProperty()
	readonly valid!: boolean;

	@ApiProperty({ nullable: true })
	readonly version!: number | null;

	@ApiProperty({ format: 'date-time', nullable: true })
	readonly exportedAt!: string | null;

	@ApiProperty({ enum: ['merge', 'replace'] })
	readonly mode!: 'merge' | 'replace';

	@ApiProperty()
	readonly dryRun!: boolean;

	@ApiProperty({ format: 'date-time' })
	readonly restoredAt!: string;

	@ApiProperty({ minimum: 0 })
	readonly collectionCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly recordCount!: number;

	@ApiProperty({ type: [StateRestoreCollectionDto] })
	readonly collections!: readonly StateRestoreCollectionDto[];

	@ApiProperty({ type: [StateRestoreIssueDto] })
	readonly issues!: readonly StateRestoreIssueDto[];
}
