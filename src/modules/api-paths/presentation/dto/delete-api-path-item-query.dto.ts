import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBooleanString, IsOptional, IsString, Matches } from 'class-validator';

export class DeleteApiPathItemQueryDto {
	@ApiProperty({ example: '/users/{userId}' })
	@IsString()
	@Matches(/^\//, { message: 'path must start with /' })
	readonly path!: string;

	@ApiPropertyOptional({
		example: 'true',
		description: 'Required to delete a path item that still contains operations.',
	})
	@IsOptional()
	@IsBooleanString()
	readonly deleteOperations?: string;
}
