import { ApiProperty } from '@nestjs/swagger';

const importFormats = [
	'openapi-json',
	'openapi-yaml',
	'curl',
	'postman-collection',
	'insomnia-collection',
] as const;
const exportFormats = [
	'openapi-json',
	'openapi-yaml',
	'postman-collection',
	'insomnia-collection',
] as const;

/** Import job count grouped by source format. */
export class AdminDiagnosticsImportFormatDto {
	@ApiProperty({ enum: importFormats })
	readonly sourceFormat!: string;

	@ApiProperty()
	readonly count!: number;
}

/** Export job count grouped by artifact format. */
export class AdminDiagnosticsExportFormatDto {
	@ApiProperty({ enum: exportFormats })
	readonly format!: string;

	@ApiProperty()
	readonly count!: number;
}

/** Recent import/export job row for admin diagnostics. */
export class AdminDiagnosticsRecentJobDto {
	@ApiProperty({ format: 'uuid' })
	readonly id!: string;

	@ApiProperty({ format: 'uuid' })
	readonly projectId!: string;

	@ApiProperty()
	readonly projectName!: string;

	@ApiProperty({ enum: ['import', 'export'] })
	readonly kind!: 'import' | 'export';

	@ApiProperty()
	readonly format!: string;

	@ApiProperty()
	readonly status!: string;

	@ApiProperty()
	readonly warningCount!: number;

	@ApiProperty({ format: 'date-time' })
	readonly createdAt!: string;

	@ApiProperty({ format: 'date-time', nullable: true })
	readonly completedAt!: string | null;
}

/** Recent warning emitted by an import/export job. */
export class AdminDiagnosticsWarningDto {
	@ApiProperty({ format: 'uuid' })
	readonly projectId!: string;

	@ApiProperty()
	readonly projectName!: string;

	@ApiProperty({ format: 'uuid' })
	readonly jobId!: string;

	@ApiProperty({ enum: ['import', 'export'] })
	readonly jobKind!: 'import' | 'export';

	@ApiProperty()
	readonly code!: string;

	@ApiProperty()
	readonly message!: string;

	@ApiProperty({ nullable: true })
	readonly path!: string | null;

	@ApiProperty({ format: 'date-time' })
	readonly createdAt!: string;
}

/** Admin diagnostics aggregate import/export job metrics. */
export class AdminDiagnosticsJobDto {
	@ApiProperty()
	readonly importJobCount!: number;

	@ApiProperty()
	readonly previewedImportJobCount!: number;

	@ApiProperty()
	readonly appliedImportJobCount!: number;

	@ApiProperty()
	readonly importWarningCount!: number;

	@ApiProperty({ type: [AdminDiagnosticsImportFormatDto] })
	readonly importFormats!: readonly AdminDiagnosticsImportFormatDto[];

	@ApiProperty()
	readonly exportJobCount!: number;

	@ApiProperty()
	readonly completedExportJobCount!: number;

	@ApiProperty()
	readonly exportWarningCount!: number;

	@ApiProperty()
	readonly exportedArtifactCharacterCount!: number;

	@ApiProperty({ type: [AdminDiagnosticsExportFormatDto] })
	readonly exportFormats!: readonly AdminDiagnosticsExportFormatDto[];

	@ApiProperty({ type: [AdminDiagnosticsRecentJobDto] })
	readonly recentJobs!: readonly AdminDiagnosticsRecentJobDto[];

	@ApiProperty({ type: [AdminDiagnosticsWarningDto] })
	readonly recentWarnings!: readonly AdminDiagnosticsWarningDto[];
}
