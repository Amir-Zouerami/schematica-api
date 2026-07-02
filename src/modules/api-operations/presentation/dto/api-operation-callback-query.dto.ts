import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

/** Query for selecting one operation callback. Name stays in query because callback keys may contain slashes. */
export class ApiOperationCallbackQueryDto {
	@ApiProperty({ example: '/orders/{orderId}' })
	@IsString()
	@MinLength(1)
	readonly path!: string;

	@ApiProperty({ example: '{$request.body#/callbackUrl}' })
	@IsString()
	@MinLength(1)
	readonly name!: string;
}
