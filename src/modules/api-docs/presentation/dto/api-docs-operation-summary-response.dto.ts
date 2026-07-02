import { ApiProperty } from '@nestjs/swagger';

/** Compact operation item used by documentation navigation. */
export class ApiDocsOperationSummaryResponseDto {
	@ApiProperty({ example: '/users/{id}' })
	path!: string;

	@ApiProperty({ example: 'get' })
	method!: string;

	@ApiProperty({ nullable: true, example: 'getUser' })
	operationId!: string | null;

	@ApiProperty({ nullable: true, example: 'Get user' })
	summary!: string | null;

	@ApiProperty({ nullable: true })
	description!: string | null;

	@ApiProperty({ type: [String], example: ['Users'] })
	tags!: readonly string[];

	@ApiProperty({ example: false })
	deprecated!: boolean;
}
