import { ApiProperty } from '@nestjs/swagger';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Compact reusable schema item returned by the docs viewer. */
export class ApiDocsSchemaSummaryResponseDto {
	@ApiProperty({ example: 'User' })
	name!: string;

	@ApiProperty({ nullable: true, example: 'object' })
	type!: string | null;

	@ApiProperty({ nullable: true, example: 'User' })
	title!: string | null;

	@ApiProperty({ nullable: true })
	description!: string | null;

	@ApiProperty({ example: 4 })
	propertyCount!: number;

	@ApiProperty({ example: 2 })
	requiredCount!: number;

	@ApiProperty({ example: 3 })
	referencedByOperationCount!: number;
}

/** Full reusable schema detail returned by the docs viewer. */
export class ApiDocsSchemaDetailResponseDto extends ApiDocsSchemaSummaryResponseDto {
	@ApiProperty({ type: [String], example: ['GET /users/{id}'] })
	referencedByOperations!: readonly string[];

	@ApiProperty({ type: Object })
	rawSchema!: OpenApiJsonObject;
}

/** Schema index response wrapper. */
export class ApiDocsSchemaListResponseDto {
	@ApiProperty({ type: [ApiDocsSchemaSummaryResponseDto] })
	schemas!: readonly ApiDocsSchemaSummaryResponseDto[];
}
