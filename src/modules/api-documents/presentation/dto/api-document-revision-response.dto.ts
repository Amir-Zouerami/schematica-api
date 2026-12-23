import { ApiProperty } from '@nestjs/swagger';

/** Revision summary DTO used by document history timelines. */
export class ApiDocumentRevisionResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly projectId!: string;

	@ApiProperty({ format: 'uuid' })
	readonly sourceImportJobId!: string;

	@ApiProperty({ minimum: 1 })
	readonly revision!: number;

	@ApiProperty()
	readonly title!: string;

	@ApiProperty()
	readonly version!: string;

	@ApiProperty({ enum: ['3.0', '3.1', '3.2'] })
	readonly openapiVersion!: string;

	@ApiProperty({ minimum: 0 })
	readonly pathCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly operationCount!: number;

	@ApiProperty({ minimum: 0 })
	readonly schemaCount!: number;

	@ApiProperty({ format: 'date-time' })
	readonly createdAt!: string;
}
