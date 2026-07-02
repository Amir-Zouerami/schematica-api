import { ApiProperty } from '@nestjs/swagger';

import { ProjectResponseDto } from './project-response.dto';

class ProjectPaginationMetaDto {
	@ApiProperty()
	readonly page!: number;

	@ApiProperty()
	readonly pageSize!: number;

	@ApiProperty()
	readonly totalItems!: number;

	@ApiProperty()
	readonly totalPages!: number;
}

export class ProjectListResponseDto {
	@ApiProperty({ type: [ProjectResponseDto] })
	readonly items!: readonly ProjectResponseDto[];

	@ApiProperty({ type: ProjectPaginationMetaDto })
	readonly meta!: ProjectPaginationMetaDto;
}
