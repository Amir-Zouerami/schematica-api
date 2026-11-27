import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

/** Variable included in a project API environment. */
export class ApiEnvironmentVariableDto {
	@ApiProperty({ example: 'baseUrl' })
	@IsString()
	@Matches(/^[A-Za-z_][A-Za-z0-9_.-]*$/)
	readonly key!: string;

	@ApiProperty({ example: 'https://api.example.com' })
	@IsOptional()
	@IsString()
	readonly value?: string;

	@ApiProperty({ default: true })
	@IsBoolean()
	readonly enabled!: boolean;

	@ApiProperty({ default: false })
	@IsBoolean()
	readonly secret!: boolean;

	@ApiPropertyOptional({ nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(500)
	readonly description?: string | null;
}
