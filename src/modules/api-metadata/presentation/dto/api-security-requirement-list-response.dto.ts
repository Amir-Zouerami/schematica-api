import { ApiProperty } from '@nestjs/swagger';

import { ApiSecurityRequirementResponseDto } from './api-security-requirement-response.dto';

/** Response for listing root-level OpenAPI security requirements. */
export class ApiSecurityRequirementListResponseDto {
	@ApiProperty({ example: 12 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: [ApiSecurityRequirementResponseDto] })
	readonly requirements!: readonly ApiSecurityRequirementResponseDto[];
}
