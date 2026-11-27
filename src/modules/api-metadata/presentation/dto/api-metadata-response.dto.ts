import { ApiProperty } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { ApiInfoMetadataDto } from './api-info-metadata.dto';
import { ApiSecurityRequirementResponseDto } from './api-security-requirement-response.dto';
import { ApiSecuritySchemeMetadataDto } from './api-security-scheme-metadata.dto';
import { ApiServerMetadataDto } from './api-server-metadata.dto';
import { ApiTagMetadataDto } from './api-tag-metadata.dto';

/** Full document-level OpenAPI metadata response. */
export class ApiMetadataResponseDto {
	@ApiProperty()
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiInfoMetadataDto })
	readonly info!: ApiInfoMetadataDto;

	@ApiProperty({ type: [ApiServerMetadataDto] })
	readonly servers!: ApiServerMetadataDto[];

	@ApiProperty({ type: [ApiTagMetadataDto] })
	readonly tags!: ApiTagMetadataDto[];

	@ApiProperty({ type: [ApiSecuritySchemeMetadataDto] })
	readonly securitySchemes!: ApiSecuritySchemeMetadataDto[];

	@ApiProperty({ type: 'array', items: { type: 'object', additionalProperties: true } })
	readonly globalSecurity!: readonly OpenApiJsonObject[];

	@ApiProperty({ type: [ApiSecurityRequirementResponseDto] })
	readonly globalSecurityRequirements!: readonly ApiSecurityRequirementResponseDto[];
}
