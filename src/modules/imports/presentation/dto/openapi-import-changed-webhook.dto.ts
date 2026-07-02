import { ApiProperty } from '@nestjs/swagger';

import type { OpenApiImportChangeType } from '@/modules/imports/domain/types/openapi-import-change-type.type';

/** Diff entry for a top-level OpenAPI 3.1 webhook Path Item Object. */
export class OpenApiImportChangedWebhookDto {
	@ApiProperty({ example: 'orderCreated' })
	readonly name!: string;

	@ApiProperty({ enum: ['added', 'changed', 'removed', 'unchanged'] })
	readonly changeType!: OpenApiImportChangeType;
}
