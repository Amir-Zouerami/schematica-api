import { ApiProperty } from '@nestjs/swagger';

class StateSnapshotCollectionDto {
	@ApiProperty()
	readonly name!: string;

	@ApiProperty({ type: 'array', items: { type: 'object', additionalProperties: true } })
	readonly records!: readonly Readonly<Record<string, unknown>>[];
}

/** Full persistence snapshot. It is intended for backups, not browser display. */
export class StateSnapshotResponseDto {
	@ApiProperty({ example: 1 })
	readonly version!: 1;

	@ApiProperty({ format: 'date-time' })
	readonly exportedAt!: string;

	@ApiProperty({ type: [StateSnapshotCollectionDto] })
	readonly collections!: readonly StateSnapshotCollectionDto[];
}
