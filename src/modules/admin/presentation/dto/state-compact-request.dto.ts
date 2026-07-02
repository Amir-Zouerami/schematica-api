import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsOptional, IsString } from 'class-validator';

/** Request body for configured persistence state compaction. */
export class StateCompactRequestDto {
	@ApiPropertyOptional({ default: true })
	@IsOptional()
	@IsBoolean()
	readonly dryRun?: boolean;

	@ApiPropertyOptional({ type: [String] })
	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	readonly collections?: readonly string[];

	@ApiPropertyOptional({ description: 'Required as COMPACT_LOCAL_STATE when dryRun is false.' })
	@IsOptional()
	@IsString()
	readonly confirmation?: string;
}
