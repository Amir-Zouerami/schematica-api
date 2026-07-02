import { ApiProperty } from '@nestjs/swagger';

import { AdminDiagnosticsComponentGroupDto } from './admin-diagnostics-component-group.dto';

/** Aggregated OpenAPI document metrics across all scanned projects. */
export class AdminDiagnosticsDocumentDto {
	@ApiProperty()
	readonly currentDocumentCount!: number;

	@ApiProperty()
	readonly revisionCount!: number;

	@ApiProperty()
	readonly pathCount!: number;

	@ApiProperty()
	readonly operationCount!: number;

	@ApiProperty()
	readonly schemaCount!: number;

	@ApiProperty()
	readonly componentCount!: number;

	@ApiProperty({ type: [AdminDiagnosticsComponentGroupDto] })
	readonly componentGroups!: readonly AdminDiagnosticsComponentGroupDto[];

	@ApiProperty()
	readonly webhookCount!: number;

	@ApiProperty()
	readonly serverCount!: number;

	@ApiProperty()
	readonly tagCount!: number;

	@ApiProperty()
	readonly securitySchemeCount!: number;
}
