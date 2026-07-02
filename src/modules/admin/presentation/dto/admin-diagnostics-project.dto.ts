import { ApiProperty } from '@nestjs/swagger';

const lintPolicies = ['off', 'warn', 'strict'] as const;

/** Compact OpenAPI document summary attached to an admin project row. */
export class AdminDiagnosticsProjectDocumentDto {
	@ApiProperty()
	readonly revision!: number;

	@ApiProperty()
	readonly title!: string;

	@ApiProperty()
	readonly version!: string;

	@ApiProperty()
	readonly openapiVersion!: string;

	@ApiProperty()
	readonly pathCount!: number;

	@ApiProperty()
	readonly operationCount!: number;

	@ApiProperty()
	readonly componentCount!: number;

	@ApiProperty()
	readonly webhookCount!: number;

	@ApiProperty({ format: 'date-time' })
	readonly updatedAt!: string;
}

/** Project-level row for admin diagnostics. */
export class AdminDiagnosticsProjectDto {
	@ApiProperty({ format: 'uuid' })
	readonly projectId!: string;

	@ApiProperty()
	readonly name!: string;

	@ApiProperty({ enum: lintPolicies })
	readonly validationPolicy!: string;

	@ApiProperty()
	readonly hasDocument!: boolean;

	@ApiProperty({ type: AdminDiagnosticsProjectDocumentDto, nullable: true })
	readonly document!: AdminDiagnosticsProjectDocumentDto | null;

	@ApiProperty()
	readonly importJobCount!: number;

	@ApiProperty()
	readonly exportJobCount!: number;

	@ApiProperty({ format: 'date-time', nullable: true })
	readonly latestImportAt!: string | null;

	@ApiProperty({ format: 'date-time', nullable: true })
	readonly latestExportAt!: string | null;

	@ApiProperty({ format: 'date-time' })
	readonly updatedAt!: string;
}
