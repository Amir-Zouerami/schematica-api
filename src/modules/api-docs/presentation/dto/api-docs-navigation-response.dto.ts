import { ApiProperty } from '@nestjs/swagger';

import { ApiDocsOperationSummaryResponseDto } from './api-docs-operation-summary-response.dto';

/** Operation group returned by the docs navigation endpoint. */
export class ApiDocsNavigationGroupResponseDto {
	@ApiProperty({ example: 'Users' })
	name!: string;

	@ApiProperty({ nullable: true })
	description!: string | null;

	@ApiProperty({ type: [ApiDocsOperationSummaryResponseDto] })
	operations!: readonly ApiDocsOperationSummaryResponseDto[];
}

/** Grouped documentation navigation response. */
export class ApiDocsNavigationResponseDto {
	@ApiProperty({ type: [ApiDocsNavigationGroupResponseDto] })
	groups!: readonly ApiDocsNavigationGroupResponseDto[];

	@ApiProperty({ example: 12 })
	operationCount!: number;
}
