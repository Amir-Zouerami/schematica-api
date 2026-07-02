import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

const booleanQueryValues = ['true', 'false'] as const;
type BooleanQueryValue = (typeof booleanQueryValues)[number];

/** Query DTO for current-member project notification pagination. */
export class ListProjectNotificationsQueryDto {
	@ApiPropertyOptional({ enum: booleanQueryValues, default: 'false' })
	@IsOptional()
	@IsIn(booleanQueryValues)
	readonly unreadOnly: BooleanQueryValue = 'false';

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
}
