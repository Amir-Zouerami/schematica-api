import { ApiProperty } from '@nestjs/swagger';

import type { ApiDocsMethod } from '@/modules/api-docs/domain/types/api-docs-method.type';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Compact top-level OpenAPI 3.1 webhook entry returned by the docs viewer. */
export class ApiDocsWebhookSummaryResponseDto {
	@ApiProperty({ example: 'orderCreated' })
	name!: string;

	@ApiProperty({ nullable: true, example: 'Order created callback' })
	summary!: string | null;

	@ApiProperty({ nullable: true })
	description!: string | null;

	@ApiProperty({ type: [String], example: ['post'] })
	methods!: readonly ApiDocsMethod[];

	@ApiProperty({ example: 1 })
	operationCount!: number;
}

/** Operation summary nested under a top-level OpenAPI 3.1 webhook. */
export class ApiDocsWebhookOperationResponseDto {
	@ApiProperty({ example: 'post' })
	method!: ApiDocsMethod;

	@ApiProperty({ nullable: true, example: 'handleOrderCreated' })
	operationId!: string | null;

	@ApiProperty({ nullable: true, example: 'Handle order created' })
	summary!: string | null;

	@ApiProperty({ nullable: true })
	description!: string | null;

	@ApiProperty({ type: [String], example: ['Orders'] })
	tags!: readonly string[];

	@ApiProperty({ example: false })
	deprecated!: boolean;
}

/** Webhook index response wrapper. */
export class ApiDocsWebhookListResponseDto {
	@ApiProperty({ type: [ApiDocsWebhookSummaryResponseDto] })
	webhooks!: readonly ApiDocsWebhookSummaryResponseDto[];
}

/** Full webhook detail returned by the docs viewer. */
export class ApiDocsWebhookDetailResponseDto extends ApiDocsWebhookSummaryResponseDto {
	@ApiProperty({ type: [ApiDocsWebhookOperationResponseDto] })
	operations!: readonly ApiDocsWebhookOperationResponseDto[];

	@ApiProperty({ type: Object })
	rawWebhook!: OpenApiJsonObject;
}
