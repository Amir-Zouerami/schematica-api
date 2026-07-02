import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBooleanString, IsOptional, IsString } from 'class-validator';

export class DeleteApiWebhookQueryDto {
	@ApiProperty({ example: 'newPet' })
	@IsString()
	readonly name!: string;

	@ApiPropertyOptional({
		example: 'true',
		description: 'Required to delete a webhook that still contains operations.',
	})
	@IsOptional()
	@IsBooleanString()
	readonly deleteOperations?: string;
}
