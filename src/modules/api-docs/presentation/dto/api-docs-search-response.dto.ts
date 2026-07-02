import { ApiProperty } from '@nestjs/swagger';

/** One ranked docs search result. */
export class ApiDocsSearchResultResponseDto {
	@ApiProperty({ enum: ['operation', 'schema', 'tag', 'component', 'webhook'] })
	kind!: 'operation' | 'schema' | 'tag' | 'component' | 'webhook';

	@ApiProperty({ example: 'Get user' })
	label!: string;

	@ApiProperty({ type: [String], example: ['summary', 'path'] })
	matchedFields!: readonly string[];

	@ApiProperty({ example: 12 })
	score!: number;

	@ApiProperty({ nullable: true, example: '/users/{id}' })
	path!: string | null;

	@ApiProperty({ nullable: true, example: 'get' })
	method!: string | null;

	@ApiProperty({ nullable: true, example: 'User' })
	schemaName!: string | null;

	@ApiProperty({ nullable: true, example: 'securitySchemes' })
	componentKind!: string | null;

	@ApiProperty({ nullable: true, example: 'BearerAuth' })
	componentName!: string | null;

	@ApiProperty({ nullable: true, example: 'orderCreated' })
	webhookName!: string | null;
}

/** Search response returned by docs viewer search. */
export class ApiDocsSearchResponseDto {
	@ApiProperty({ example: 'کاربر' })
	query!: string;

	@ApiProperty({ type: [ApiDocsSearchResultResponseDto] })
	results!: readonly ApiDocsSearchResultResponseDto[];
}
