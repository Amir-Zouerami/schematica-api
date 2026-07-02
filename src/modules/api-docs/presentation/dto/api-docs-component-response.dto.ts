import { ApiProperty } from '@nestjs/swagger';

import type { ApiDocsComponentKind } from '@/modules/api-docs/domain/types/api-docs-component-state.interface';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Compact reusable component item returned by the docs viewer. */
export class ApiDocsComponentSummaryResponseDto {
	@ApiProperty({ example: 'securitySchemes' })
	kind!: ApiDocsComponentKind;

	@ApiProperty({ example: 'BearerAuth' })
	name!: string;

	@ApiProperty({ nullable: true, example: 'Bearer authentication' })
	title!: string | null;

	@ApiProperty({ nullable: true })
	description!: string | null;

	@ApiProperty({ nullable: true, example: 'http' })
	type!: string | null;

	@ApiProperty({ example: 4 })
	referencedByOperationCount!: number;
}

/** Group of reusable components from one OpenAPI component section. */
export class ApiDocsComponentGroupResponseDto {
	@ApiProperty({ example: 'responses' })
	kind!: ApiDocsComponentKind;

	@ApiProperty({ example: 3 })
	count!: number;

	@ApiProperty({ type: [ApiDocsComponentSummaryResponseDto] })
	items!: readonly ApiDocsComponentSummaryResponseDto[];
}

/** Complete reusable component index returned by the docs viewer. */
export class ApiDocsComponentIndexResponseDto {
	@ApiProperty({ type: [ApiDocsComponentGroupResponseDto] })
	groups!: readonly ApiDocsComponentGroupResponseDto[];

	@ApiProperty({ example: 12 })
	totalCount!: number;
}

/** One reusable component-section response wrapper. */
export class ApiDocsComponentGroupWrapperResponseDto {
	@ApiProperty({ type: ApiDocsComponentGroupResponseDto })
	group!: ApiDocsComponentGroupResponseDto;
}

/** Full reusable component detail returned by the docs viewer. */
export class ApiDocsComponentDetailResponseDto extends ApiDocsComponentSummaryResponseDto {
	@ApiProperty({ type: [String], example: ['GET /users/{id}'] })
	referencedByOperations!: readonly string[];

	@ApiProperty({ type: Object })
	rawComponent!: OpenApiJsonObject;
}
