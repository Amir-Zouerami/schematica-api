import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class ApiWebhookQueryDto {
	@ApiProperty({ example: 'newPet' })
	@IsString()
	readonly name!: string;
}
