import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class ProjectLinkDto {
	@ApiProperty({ example: 'Staging' })
	@IsString()
	@MinLength(1)
	@MaxLength(80)
	readonly name!: string;

	@ApiProperty({ example: 'https://staging.example.com' })
	@IsString()
	@MinLength(1)
	@MaxLength(500)
	readonly url!: string;
}
