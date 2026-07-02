import { ApiProperty } from '@nestjs/swagger';

import { ApiOperationSecurityRequirementResponseDto } from './api-operation-security-requirement-response.dto';

/** Response after writing one operation-level security requirement. */
export class ApiOperationSecurityRequirementWriteResponseDto {
	@ApiProperty({ example: 12 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiOperationSecurityRequirementResponseDto })
	readonly requirement!: ApiOperationSecurityRequirementResponseDto;
}
