import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Environment variable response with secret values redacted from normal API reads. */
export class ApiEnvironmentVariableResponseDto {
	@ApiProperty({ example: 'baseUrl' })
	readonly key!: string;

	@ApiPropertyOptional({ nullable: true, example: 'https://api.example.com' })
	readonly value!: string | null;

	@ApiProperty()
	readonly enabled!: boolean;

	@ApiProperty()
	readonly secret!: boolean;

	@ApiProperty()
	readonly secretValueSet!: boolean;

	@ApiPropertyOptional({ nullable: true })
	readonly description!: string | null;
}
