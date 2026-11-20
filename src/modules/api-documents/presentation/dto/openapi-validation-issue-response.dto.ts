import { ApiProperty } from '@nestjs/swagger';

export class OpenApiValidationIssueResponseDto {
	@ApiProperty({ enum: ['error', 'warning', 'info'] })
	severity!: 'error' | 'warning' | 'info';

	@ApiProperty({
		enum: ['structure', 'spec', 'style'],
		description:
			'structure: unusable document, always blocks. spec: violates the OpenAPI specification, blocks only in strict mode. style: documentation advice, never blocks.',
	})
	category!: 'structure' | 'spec' | 'style';

	@ApiProperty()
	code!: string;

	@ApiProperty()
	message!: string;

	@ApiProperty()
	path!: string;
}
