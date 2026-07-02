import { ApiProperty } from '@nestjs/swagger';

import { ApiSecuritySchemeMetadataDto } from './api-security-scheme-metadata.dto';

/** Response for listing reusable OpenAPI security schemes. */
export class ApiSecuritySchemeListResponseDto {
	@ApiProperty({ example: 3 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: [ApiSecuritySchemeMetadataDto] })
	readonly securitySchemes!: readonly ApiSecuritySchemeMetadataDto[];
}
