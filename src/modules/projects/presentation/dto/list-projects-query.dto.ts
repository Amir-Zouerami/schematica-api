import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn } from 'class-validator';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

import {
	type ProjectListScope,
	projectListScopes,
} from '@/modules/projects/application/types/list-projects.query';

/**
 * Query DTO for bounded project pagination. Defaults are repeated at the API edge so generated docs
 * match use-case behavior.
 */
export class ListProjectsQueryDto {
	@ApiPropertyOptional({ minimum: 1, default: 1 })
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	readonly page: number = 1;

	@ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 })
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(100)
	readonly pageSize: number = 20;

	@ApiPropertyOptional({ enum: projectListScopes, default: 'mine' })
	@IsOptional()
	@IsIn(projectListScopes)
	readonly scope: ProjectListScope = 'mine';
}
