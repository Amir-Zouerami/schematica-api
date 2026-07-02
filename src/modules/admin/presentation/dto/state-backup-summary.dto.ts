import { ApiProperty } from '@nestjs/swagger';

/** Metadata for one durable local state backup file. */
export class StateBackupSummaryDto {
	@ApiProperty()
	readonly id!: string;

	@ApiProperty()
	readonly fileName!: string;

	@ApiProperty({ format: 'date-time' })
	readonly createdAt!: string;

	@ApiProperty({ format: 'date-time' })
	readonly snapshotExportedAt!: string;

	@ApiProperty({ example: 1 })
	readonly version!: 1;

	@ApiProperty({ minimum: 0 })
	readonly collectionCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly recordCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly sizeBytes!: number;

	@ApiProperty()
	readonly checksumSha256!: string;

	@ApiProperty()
	readonly checksumVerified!: boolean;
}
