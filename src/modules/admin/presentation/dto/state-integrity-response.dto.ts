import { ApiProperty } from '@nestjs/swagger';

import type { DatabaseProvider } from '@/platform/config/env.schema';

const issueCodes = [
	'INVALID_JSON',
	'INVALID_RECORD',
	'DATABASE_INTEGRITY',
	'FOREIGN_KEY_VIOLATION',
] as const;

class StateIntegrityIssueDto {
	@ApiProperty({ enum: issueCodes })
	readonly code!: (typeof issueCodes)[number];

	@ApiProperty()
	readonly message!: string;

	@ApiProperty({ nullable: true })
	readonly collectionName!: string | null;

	@ApiProperty({
		nullable: true,
		description: 'Primary key of the affected row; composite keys are joined with a colon.',
	})
	readonly recordKey!: string | null;
}

class StateCollectionIntegrityDto {
	@ApiProperty()
	readonly name!: string;

	@ApiProperty()
	readonly valid!: boolean;

	@ApiProperty({ minimum: 0 })
	readonly itemCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly malformedRecordCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly sizeBytes!: number;

	@ApiProperty({ type: [StateIntegrityIssueDto] })
	readonly issues!: readonly StateIntegrityIssueDto[];
}

/** Integrity report for the configured database. */
export class StateIntegrityResponseDto {
	@ApiProperty({ format: 'date-time' })
	readonly checkedAt!: string;

	@ApiProperty({ enum: ['sqlite', 'postgresql'] })
	readonly provider!: DatabaseProvider;

	@ApiProperty({ description: 'Database file path or redacted connection target.' })
	readonly location!: string;

	@ApiProperty({ minimum: 0 })
	readonly schemaVersion!: number;

	@ApiProperty({ minimum: 0 })
	readonly schemaMigrationCount!: number;

	@ApiProperty()
	readonly valid!: boolean;

	@ApiProperty({ minimum: 0 })
	readonly collectionCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly recordCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly issueCount!: number;

	@ApiProperty({ type: [StateCollectionIntegrityDto] })
	readonly collections!: readonly StateCollectionIntegrityDto[];

	@ApiProperty({ type: [StateIntegrityIssueDto] })
	readonly issues!: readonly StateIntegrityIssueDto[];
}
