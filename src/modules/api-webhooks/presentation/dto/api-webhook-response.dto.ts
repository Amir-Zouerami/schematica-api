import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

export class ApiWebhookResponseDto {
	@ApiProperty({ example: 'newPet' })
	readonly name!: string;

	@ApiPropertyOptional({ example: 'New pet webhook', nullable: true })
	readonly summary!: string | null;

	@ApiPropertyOptional({ example: 'Webhook Path Item Object metadata.', nullable: true })
	readonly description!: string | null;

	@ApiProperty({ type: [String], example: ['get', 'patch'] })
	readonly operationMethods!: string[];

	@ApiProperty({ example: 1 })
	readonly parameterCount!: number;

	@ApiProperty({ example: 0 })
	readonly serverCount!: number;

	@ApiProperty({ type: 'array', items: { type: 'object', additionalProperties: true } })
	readonly parameters!: OpenApiJsonObject[];

	@ApiProperty({ type: 'array', items: { type: 'object', additionalProperties: true } })
	readonly servers!: OpenApiJsonObject[];

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawWebhook!: OpenApiJsonObject;
}
