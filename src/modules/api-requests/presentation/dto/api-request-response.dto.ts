import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import { ApiParameterResponseDto } from './api-parameter-response.dto';
import { ApiRequestBodyResponseDto } from './api-request-body-response.dto';

/** Request-side operation response DTO. */
export class ApiRequestResponseDto {
	@ApiProperty()
	readonly path!: string;

	@ApiProperty({ enum: ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'] })
	readonly method!: ApiOperationMethod;

	@ApiProperty({ type: [ApiParameterResponseDto] })
	readonly parameters!: readonly ApiParameterResponseDto[];

	@ApiPropertyOptional({ type: ApiRequestBodyResponseDto, nullable: true })
	readonly requestBody!: ApiRequestBodyResponseDto | null;
}
