import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';

function parseQueryBoolean(value: unknown): unknown {
	if (value === 'true') return true;
	if (value === 'false') return false;
	return value;
}

/** Query flag used by delete endpoints that can also remove operation/root references. */
export class DeleteReferencesQueryDto {
	@ApiPropertyOptional({ example: false, default: false })
	@IsOptional()
	@Transform(({ value }: { value: unknown }) => parseQueryBoolean(value))
	@IsBoolean()
	readonly deleteReferences?: boolean;
}
