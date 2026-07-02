import { ApiProperty } from '@nestjs/swagger';

import { ApiResponseDetailResponseDto } from './api-response-detail-response.dto';

/** Response list plus active document revision. */
export class ApiResponseListResponseDto {
	@ApiProperty({ example: 7 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiResponseDetailResponseDto, isArray: true })
	readonly responses!: readonly ApiResponseDetailResponseDto[];
}
