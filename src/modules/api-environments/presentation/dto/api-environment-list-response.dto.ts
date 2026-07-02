import { ApiProperty } from '@nestjs/swagger';

import { ApiEnvironmentResponseDto } from './api-environment-response.dto';

/** List of project API environments. */
export class ApiEnvironmentListResponseDto {
	@ApiProperty({ type: [ApiEnvironmentResponseDto] })
	readonly items!: readonly ApiEnvironmentResponseDto[];
}
