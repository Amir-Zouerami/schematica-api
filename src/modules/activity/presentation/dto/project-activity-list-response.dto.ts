import { ApiProperty } from '@nestjs/swagger';

import { ProjectActivityItemResponseDto } from './project-activity-item-response.dto';

class ProjectActivityPaginationMetaDto {
	@ApiProperty()
	readonly page!: number;

	@ApiProperty()
	readonly pageSize!: number;

	@ApiProperty()
	readonly totalItems!: number;

	@ApiProperty()
	readonly totalPages!: number;
}

/** Paginated project activity feed response. */
export class ProjectActivityListResponseDto {
	@ApiProperty({ type: [ProjectActivityItemResponseDto] })
	readonly items!: readonly ProjectActivityItemResponseDto[];

	@ApiProperty({ type: ProjectActivityPaginationMetaDto })
	readonly meta!: ProjectActivityPaginationMetaDto;
}
