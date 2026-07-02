import { ApiProperty } from '@nestjs/swagger';

/** Counts for one import-diff entity family. */
export class OpenApiImportChangeCountsDto {
	@ApiProperty({ example: 2 })
	readonly added!: number;

	@ApiProperty({ example: 1 })
	readonly changed!: number;

	@ApiProperty({ example: 0 })
	readonly removed!: number;

	@ApiProperty({ example: 12 })
	readonly unchanged!: number;
}
