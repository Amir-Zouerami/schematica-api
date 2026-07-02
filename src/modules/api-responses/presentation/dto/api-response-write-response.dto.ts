import { ApiProperty } from '@nestjs/swagger';

import { ApiResponseDetailResponseDto } from './api-response-detail-response.dto';

/** Mutation response for response create/update. */
export class ApiResponseWriteResponseDto {
	@ApiProperty({ example: 8 })
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: ApiResponseDetailResponseDto })
	readonly response!: ApiResponseDetailResponseDto;
}
