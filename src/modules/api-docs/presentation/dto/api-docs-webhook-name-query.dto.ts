import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

/** Query string used for webhook detail lookup. */
export class ApiDocsWebhookNameQueryDto {
	@ApiProperty({ example: 'orderCreated' })
	@IsString()
	@MinLength(1)
	name!: string;
}
