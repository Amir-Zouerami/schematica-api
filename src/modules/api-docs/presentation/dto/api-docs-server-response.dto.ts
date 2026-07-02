import { ApiProperty } from '@nestjs/swagger';

/** Server entry returned by docs viewer endpoints. */
export class ApiDocsServerResponseDto {
	@ApiProperty({ example: 'https://api.example.com' })
	url!: string;

	@ApiProperty({ nullable: true, example: 'Production API' })
	description!: string | null;
}
