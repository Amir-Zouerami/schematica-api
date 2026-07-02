import { ApiProperty } from '@nestjs/swagger';

import { ApiSecurityRequirementResponseDto } from './api-security-requirement-response.dto';

/** Response for reading one root-level OpenAPI security requirement. */
export class ApiSecurityRequirementReadResponseDto {
	@ApiProperty({ example: 12 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiSecurityRequirementResponseDto })
	readonly requirement!: ApiSecurityRequirementResponseDto;
}
