import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/** Payload for issuing a personal API token. The raw token is returned once and never stored. */
export class CreateApiTokenRequestDto {
	@ApiProperty({ example: 'CI release exporter', minLength: 1, maxLength: 80 })
	@IsString()
	@MinLength(1)
	@MaxLength(80)
	readonly name!: string;

	@ApiPropertyOptional({ example: '2026-12-31T23:59:59.000Z', nullable: true })
	@IsOptional()
	@IsISO8601()
	readonly expiresAt?: string;
}
