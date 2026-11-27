import { ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class WriteTeamDto {
	@ApiPropertyOptional({ example: 'Frontend Developers' })
	@IsOptional()
	@IsString()
	@MaxLength(80)
	readonly name?: string;

	@ApiPropertyOptional({ type: [String] })
	@IsOptional()
	@IsArray()
	@ArrayMaxSize(1000)
	@IsUUID('4', { each: true })
	readonly memberIds?: string[];
}
