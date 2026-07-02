import { ApiProperty } from '@nestjs/swagger';

import { OpenApiValidationIssueResponseDto } from './openapi-validation-issue-response.dto';

class ApiDocumentValidationCountsDto {
	@ApiProperty()
	structuralErrors!: number;

	@ApiProperty()
	structuralWarnings!: number;

	@ApiProperty()
	lintWarnings!: number;

	@ApiProperty()
	lintBlocking!: number;
}

class ApiDocumentValidationIssuesDto {
	@ApiProperty({ type: [OpenApiValidationIssueResponseDto] })
	structural!: OpenApiValidationIssueResponseDto[];

	@ApiProperty({ type: [OpenApiValidationIssueResponseDto] })
	lintWarnings!: OpenApiValidationIssueResponseDto[];

	@ApiProperty({ type: [OpenApiValidationIssueResponseDto] })
	lintBlocking!: OpenApiValidationIssueResponseDto[];
}

class ApiDocumentValidationReportDto {
	@ApiProperty()
	valid!: boolean;

	@ApiProperty({ enum: ['off', 'warn', 'strict'] })
	lintPolicy!: 'off' | 'warn' | 'strict';

	@ApiProperty({ type: ApiDocumentValidationCountsDto })
	issueCounts!: ApiDocumentValidationCountsDto;

	@ApiProperty({ type: ApiDocumentValidationIssuesDto })
	issues!: ApiDocumentValidationIssuesDto;
}

export class ApiDocumentValidationResponseDto {
	@ApiProperty()
	projectId!: string;

	@ApiProperty()
	revision!: number;

	@ApiProperty()
	title!: string;

	@ApiProperty()
	validatedAt!: string;

	@ApiProperty({ type: ApiDocumentValidationReportDto })
	report!: ApiDocumentValidationReportDto;
}
