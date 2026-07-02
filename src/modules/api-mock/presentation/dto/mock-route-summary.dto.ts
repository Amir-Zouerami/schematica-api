import { ApiProperty } from '@nestjs/swagger';

class MockExampleSummaryDto {
	@ApiProperty({ example: '200' })
	readonly statusCode!: string;

	@ApiProperty({ example: 'application/json' })
	readonly mediaType!: string;

	@ApiProperty({ example: 'success' })
	readonly name!: string;
}

export class MockRouteSummaryDto {
	@ApiProperty({ example: '/users/{userId}' })
	readonly pathTemplate!: string;

	@ApiProperty({ example: 'get' })
	readonly method!: string;

	@ApiProperty({ nullable: true, example: 'getUser' })
	readonly operationId!: string | null;

	@ApiProperty({ nullable: true, example: 'Read one user' })
	readonly summary!: string | null;

	@ApiProperty({ type: [String], example: ['Users'] })
	readonly tags!: readonly string[];

	@ApiProperty({ type: [String], example: ['200', '404'] })
	readonly availableStatusCodes!: readonly string[];

	@ApiProperty({ type: [MockExampleSummaryDto] })
	readonly availableExamples!: readonly MockExampleSummaryDto[];
}

export class MockRouteListResponseDto {
	@ApiProperty({ type: [MockRouteSummaryDto] })
	readonly routes!: readonly MockRouteSummaryDto[];
}
