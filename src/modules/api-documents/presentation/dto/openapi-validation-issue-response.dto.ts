import { ApiProperty } from '@nestjs/swagger';

export class OpenApiValidationIssueResponseDto {
	@ApiProperty({ enum: ['error', 'warning'] })
	severity!: 'error' | 'warning';

	@ApiProperty()
	code!: string;

	@ApiProperty()
	message!: string;

	@ApiProperty()
	path!: string;
}
