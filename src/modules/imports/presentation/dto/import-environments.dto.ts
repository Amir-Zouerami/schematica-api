import { ApiProperty } from '@nestjs/swagger';

export class ImportEnvironmentSummaryDto {
	@ApiProperty()
	readonly name!: string;

	@ApiProperty()
	readonly variableCount!: number;

	@ApiProperty({
		description: 'Variables marked secret. Their values never travel in an import.',
	})
	readonly secretCount!: number;
}

export class ImportEnvironmentSkippedDto {
	@ApiProperty()
	readonly name!: string;

	@ApiProperty()
	readonly reason!: string;
}

export class ImportEnvironmentOutcomeDto {
	@ApiProperty({ type: [String], description: 'Environments made in the project.' })
	readonly created!: readonly string[];

	@ApiProperty({ type: [ImportEnvironmentSkippedDto] })
	readonly skipped!: readonly ImportEnvironmentSkippedDto[];
}
