import { ApiProperty } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { ApiDocsOperationSummaryResponseDto } from './api-docs-operation-summary-response.dto';

/** Parameter item displayed inside operation detail. */
export class ApiDocsParameterResponseDto {
	@ApiProperty({ example: 'id' })
	name!: string;

	@ApiProperty({ example: 'path' })
	location!: string;

	@ApiProperty({ example: true })
	required!: boolean;

	@ApiProperty({ nullable: true })
	description!: string | null;

	@ApiProperty({ nullable: true, type: Object })
	schema!: OpenApiJsonObject | null;
}

/** Request-body item displayed inside operation detail. */
export class ApiDocsRequestBodyResponseDto {
	@ApiProperty({ example: true })
	required!: boolean;

	@ApiProperty({ nullable: true })
	description!: string | null;

	@ApiProperty({ type: [String], example: ['application/json'] })
	mediaTypes!: readonly string[];

	@ApiProperty({ type: Object })
	rawRequestBody!: OpenApiJsonObject;
}

/** Response item displayed inside operation detail. */
export class ApiDocsResponseResponseDto {
	@ApiProperty({ example: '200' })
	statusCode!: string;

	@ApiProperty({ nullable: true })
	description!: string | null;

	@ApiProperty({ type: [String], example: ['application/json'] })
	mediaTypes!: readonly string[];

	@ApiProperty({ type: [String], example: ['Retry-After'] })
	headerNames!: readonly string[];

	@ApiProperty({ type: [String], example: ['nextPage'] })
	linkNames!: readonly string[];

	@ApiProperty({ type: [String], example: ['success', 'not-found'] })
	exampleNames!: readonly string[];

	@ApiProperty({ type: Object })
	rawResponse!: OpenApiJsonObject;
}

/** Full operation detail response for the documentation viewer. */
export class ApiDocsOperationDetailResponseDto extends ApiDocsOperationSummaryResponseDto {
	@ApiProperty({ type: [ApiDocsParameterResponseDto] })
	parameters!: readonly ApiDocsParameterResponseDto[];

	@ApiProperty({ nullable: true, type: ApiDocsRequestBodyResponseDto })
	requestBody!: ApiDocsRequestBodyResponseDto | null;

	@ApiProperty({ type: [String], example: ['{$request.body#/callbackUrl}'] })
	callbackNames!: readonly string[];

	@ApiProperty({ type: [ApiDocsResponseResponseDto] })
	responses!: readonly ApiDocsResponseResponseDto[];

	@ApiProperty({ type: [Object] })
	security!: readonly OpenApiJsonObject[];

	@ApiProperty({ type: [Object] })
	servers!: readonly OpenApiJsonObject[];

	@ApiProperty({ type: Object })
	rawOperation!: OpenApiJsonObject;
}
