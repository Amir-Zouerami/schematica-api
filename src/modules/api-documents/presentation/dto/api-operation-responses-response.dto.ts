import { ApiProperty } from '@nestjs/swagger';

import { ApiOperationResponseGroupDto } from './api-operation-response-group.dto';

/**
 * Operation response/example list for the active project document.
 */
export class ApiOperationResponsesResponseDto {
	@ApiProperty({ type: ApiOperationResponseGroupDto, isArray: true })
	readonly operations!: readonly ApiOperationResponseGroupDto[];
}
