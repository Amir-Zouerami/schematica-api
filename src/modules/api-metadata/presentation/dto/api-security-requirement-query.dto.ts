import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

/** Query for addressing one root-level security requirement by array index. */
export class ApiSecurityRequirementQueryDto {
	@ApiProperty({ example: '0' })
	@Matches(/^\d+$/u)
	readonly index!: string;
}
