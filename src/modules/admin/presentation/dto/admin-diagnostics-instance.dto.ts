import { ApiProperty } from '@nestjs/swagger';

/** Admin diagnostics aggregate counts for the Schematica instance. */
export class AdminDiagnosticsInstanceDto {
	@ApiProperty()
	readonly projectCount!: number;

	@ApiProperty()
	readonly listedProjectCount!: number;

	@ApiProperty()
	readonly projectScanLimit!: number;

	@ApiProperty()
	readonly projectScanTruncated!: boolean;

	@ApiProperty()
	readonly projectsWithDocuments!: number;

	@ApiProperty()
	readonly projectsWithoutDocuments!: number;

	@ApiProperty({
		type: 'object',
		additionalProperties: { type: 'number' },
		example: { off: 0, warn: 2, strict: 1 },
	})
	readonly validationPolicies!: Record<string, number>;
}
