import { ApiProperty } from '@nestjs/swagger';

import { AdminDiagnosticsDocumentDto } from './admin-diagnostics-document.dto';
import { AdminDiagnosticsInstanceDto } from './admin-diagnostics-instance.dto';
import { AdminDiagnosticsJobDto } from './admin-diagnostics-job.dto';
import { AdminDiagnosticsProjectDto } from './admin-diagnostics-project.dto';

/** Admin-only diagnostics response for instance state, jobs, and project/document metrics. */
export class AdminDiagnosticsResponseDto {
	@ApiProperty({ format: 'date-time' })
	readonly generatedAt!: string;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly platform!: unknown;

	@ApiProperty({ type: AdminDiagnosticsInstanceDto })
	readonly instance!: AdminDiagnosticsInstanceDto;

	@ApiProperty({ type: AdminDiagnosticsDocumentDto })
	readonly documents!: AdminDiagnosticsDocumentDto;

	@ApiProperty({ type: AdminDiagnosticsJobDto })
	readonly jobs!: AdminDiagnosticsJobDto;

	@ApiProperty({ type: [AdminDiagnosticsProjectDto] })
	readonly projects!: readonly AdminDiagnosticsProjectDto[];
}
