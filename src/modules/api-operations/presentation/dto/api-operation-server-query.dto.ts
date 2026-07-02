import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

/** Query DTO for addressing one operation-level Server Object by URL. */
export class ApiOperationServerQueryDto {
	@ApiProperty({ example: '/orders/{orderId}' })
	@IsString()
	@MinLength(1)
	readonly path!: string;

	@ApiProperty({ example: 'https://api.example.com/v1' })
	@IsString()
	@MinLength(1)
	readonly url!: string;
}
