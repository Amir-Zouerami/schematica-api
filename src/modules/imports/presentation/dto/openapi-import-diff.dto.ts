import { ApiProperty } from '@nestjs/swagger';

import { OpenApiImportChangedComponentDto } from './openapi-import-changed-component.dto';
import { OpenApiImportChangedOperationDto } from './openapi-import-changed-operation.dto';
import { OpenApiImportChangedPathDto } from './openapi-import-changed-path.dto';
import { OpenApiImportChangedSchemaDto } from './openapi-import-changed-schema.dto';
import { OpenApiImportChangedWebhookDto } from './openapi-import-changed-webhook.dto';
import { OpenApiImportDiffSummaryDto } from './openapi-import-diff-summary.dto';

/** Full staged import diff response payload. */
export class OpenApiImportDiffDto {
	@ApiProperty({ type: OpenApiImportDiffSummaryDto })
	readonly summary!: OpenApiImportDiffSummaryDto;

	@ApiProperty({ type: OpenApiImportChangedPathDto, isArray: true })
	readonly paths!: readonly OpenApiImportChangedPathDto[];

	@ApiProperty({ type: OpenApiImportChangedOperationDto, isArray: true })
	readonly operations!: readonly OpenApiImportChangedOperationDto[];

	@ApiProperty({ type: OpenApiImportChangedSchemaDto, isArray: true })
	readonly schemas!: readonly OpenApiImportChangedSchemaDto[];

	@ApiProperty({ type: OpenApiImportChangedComponentDto, isArray: true })
	readonly components!: readonly OpenApiImportChangedComponentDto[];

	@ApiProperty({ type: OpenApiImportChangedWebhookDto, isArray: true })
	readonly webhooks!: readonly OpenApiImportChangedWebhookDto[];
}
