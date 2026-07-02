import { ApiProperty } from '@nestjs/swagger';

import { ApiSecuritySchemeMetadataDto } from './api-security-scheme-metadata.dto';

/** Response for creating or replacing one reusable OpenAPI security scheme. */
export class ApiSecuritySchemeWriteResponseDto {
	@ApiProperty({ example: 3 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiSecuritySchemeMetadataDto })
	readonly securityScheme!: ApiSecuritySchemeMetadataDto;
}
