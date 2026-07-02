import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

import { ApiOperationPathQueryDto } from './api-operation-path-query.dto';

/** Query for addressing one operation-level security requirement by array index. */
export class ApiOperationSecurityRequirementQueryDto extends ApiOperationPathQueryDto {
	@ApiProperty({ example: '0' })
	@Matches(/^\d+$/u)
	readonly index!: string;
}
