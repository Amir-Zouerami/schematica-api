import { ApiProperty } from '@nestjs/swagger';

import { ApiDocsComponentGroupResponseDto } from './api-docs-component-response.dto';
import { ApiDocsNavigationGroupResponseDto } from './api-docs-navigation-response.dto';
import { ApiDocsSchemaSummaryResponseDto } from './api-docs-schema-response.dto';
import { ApiDocsServerResponseDto } from './api-docs-server-response.dto';

/** Complete read-only documentation overview response for the frontend docs viewer. */
export class ApiDocsOverviewResponseDto {
	@ApiProperty({ example: 'Public API' })
	title!: string;

	@ApiProperty({ example: '1.0.0' })
	version!: string;

	@ApiProperty({ nullable: true })
	description!: string | null;

	@ApiProperty({ example: '3.1.0' })
	openapiVersion!: string;

	@ApiProperty({ type: [ApiDocsServerResponseDto] })
	servers!: readonly ApiDocsServerResponseDto[];

	@ApiProperty({ type: [ApiDocsNavigationGroupResponseDto] })
	groups!: readonly ApiDocsNavigationGroupResponseDto[];

	@ApiProperty({ type: [ApiDocsSchemaSummaryResponseDto] })
	schemas!: readonly ApiDocsSchemaSummaryResponseDto[];

	@ApiProperty({ example: 12 })
	operationCount!: number;

	@ApiProperty({ example: 5 })
	schemaCount!: number;

	@ApiProperty({ example: 2 })
	webhookCount!: number;

	@ApiProperty({ type: [ApiDocsComponentGroupResponseDto] })
	componentGroups!: readonly ApiDocsComponentGroupResponseDto[];

	@ApiProperty({ example: 9 })
	componentCount!: number;
}
