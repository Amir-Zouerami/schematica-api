import { ApiProperty } from '@nestjs/swagger';

import { OpenApiImportDiffDto } from './openapi-import-diff.dto';

/** Response for recomputing a staged import diff. */
export class ImportDiffResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly projectId!: string;

	@ApiProperty({ format: 'uuid' })
	readonly importJobId!: string;

	@ApiProperty({ type: OpenApiImportDiffDto })
	readonly diff!: OpenApiImportDiffDto;
}
