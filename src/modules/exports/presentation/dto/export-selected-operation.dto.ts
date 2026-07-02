import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';

const supportedMethods = [
	'get',
	'put',
	'post',
	'delete',
	'options',
	'head',
	'patch',
	'trace',
] as const;

/** Single OpenAPI operation selected for export. */
export class ExportSelectedOperationDto {
	@ApiProperty({ example: '/users/{id}' })
	@IsString()
	@MinLength(1)
	@MaxLength(500)
	readonly path!: string;

	@ApiProperty({ enum: supportedMethods, example: 'get' })
	@IsString()
	@IsIn(supportedMethods)
	readonly method!: string;
}
