import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';

import { openApiMethods } from '@/modules/openapi-core/domain/types/openapi-method.type';

import { ApiParameterResponseDto } from './api-parameter-response.dto';
import { ApiRequestBodyResponseDto } from './api-request-body-response.dto';

/** Request-side operation response DTO. */
export class ApiRequestResponseDto {
	@ApiProperty()
	readonly path!: string;

	@ApiProperty({ enum: [...openApiMethods] })
	readonly method!: ApiOperationMethod;

	@ApiProperty({ type: [ApiParameterResponseDto] })
	readonly parameters!: readonly ApiParameterResponseDto[];

	@ApiPropertyOptional({ type: ApiRequestBodyResponseDto, nullable: true })
	readonly requestBody!: ApiRequestBodyResponseDto | null;
}
