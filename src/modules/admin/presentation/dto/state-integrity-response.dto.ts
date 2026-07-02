import { ApiProperty } from '@nestjs/swagger';

import type { JsonStoreProvider } from '@/platform/persistence/types/json-store-provider.type';

class StateIntegrityIssueDto {
	@ApiProperty({
		enum: [
			'INVALID_JSON',
			'INVALID_COLLECTION_FILE',
			'INVALID_RECORD',
			'DUPLICATE_RECORD_IDENTITY',
			'ORPHAN_TEMPORARY_FILE',
		],
	})
	readonly code!:
		| 'INVALID_JSON'
		| 'INVALID_COLLECTION_FILE'
		| 'INVALID_RECORD'
		| 'DUPLICATE_RECORD_IDENTITY'
		| 'ORPHAN_TEMPORARY_FILE';

	@ApiProperty()
	readonly message!: string;

	@ApiProperty({ nullable: true })
	readonly collectionName!: string | null;

	@ApiProperty({ nullable: true })
	readonly recordIndex!: number | null;

	@ApiProperty({ nullable: true })
	readonly fileName!: string | null;
}

class StateCollectionIntegrityDto {
	@ApiProperty()
	readonly name!: string;

	@ApiProperty()
	readonly exists!: boolean;

	@ApiProperty()
	readonly valid!: boolean;

	@ApiProperty({ minimum: 0 })
	readonly itemCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly malformedRecordCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly duplicateIdentityCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly sizeBytes!: number;

	@ApiProperty({ format: 'date-time', nullable: true })
	readonly updatedAt!: string | null;

	@ApiProperty({ type: [StateIntegrityIssueDto] })
	readonly issues!: readonly StateIntegrityIssueDto[];
}

/** Integrity report for configured persistence store. */
export class StateIntegrityResponseDto {
	@ApiProperty({ format: 'date-time' })
	readonly checkedAt!: string;

	@ApiProperty({ enum: ['local-json-files', 'sqlite', 'postgresql'] })
	readonly provider!: JsonStoreProvider;

	@ApiProperty()
	readonly rootDir!: string;

	@ApiProperty()
	readonly transactional!: boolean;

	@ApiProperty({ nullable: true, minimum: 1 })
	readonly schemaVersion!: number | null;

	@ApiProperty({ format: 'date-time', nullable: true })
	readonly schemaInitializedAt!: string | null;

	@ApiProperty({ format: 'date-time', nullable: true })
	readonly schemaUpdatedAt!: string | null;

	@ApiProperty({ nullable: true, minimum: 0 })
	readonly schemaMigrationCount!: number | null;

	@ApiProperty()
	readonly valid!: boolean;

	@ApiProperty({ minimum: 0 })
	readonly collectionCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly existingCollectionCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly recordCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly issueCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly temporaryFileCount!: number;

	@ApiProperty({ type: [StateCollectionIntegrityDto] })
	readonly collections!: readonly StateCollectionIntegrityDto[];

	@ApiProperty({ type: [StateIntegrityIssueDto] })
	readonly issues!: readonly StateIntegrityIssueDto[];
}
