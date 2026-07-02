import { ApiProperty } from '@nestjs/swagger';

import { ApiOperationSecurityRequirementResponseDto } from './api-operation-security-requirement-response.dto';

/** Response for listing operation-level security requirements. */
export class ApiOperationSecurityRequirementListResponseDto {
	@ApiProperty({ example: 12 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: [ApiOperationSecurityRequirementResponseDto] })
	readonly requirements!: readonly ApiOperationSecurityRequirementResponseDto[];
}
