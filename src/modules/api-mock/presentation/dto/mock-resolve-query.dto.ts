import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

/** Query knobs for deterministic mock response selection. */
export class MockResolveQueryDto {
	@ApiPropertyOptional({ description: 'Preferred response status code, for example 200 or 404.' })
	@IsOptional()
	@IsString()
	readonly __schematicaStatus?: string;

	@ApiPropertyOptional({ description: 'Preferred named example inside the selected media type.' })
	@IsOptional()
	@IsString()
	readonly __schematicaExample?: string;

	@ApiPropertyOptional({
		description: 'Preferred response media type, for example application/json.',
	})
	@IsOptional()
	@IsString()
	readonly __schematicaMediaType?: string;
}
