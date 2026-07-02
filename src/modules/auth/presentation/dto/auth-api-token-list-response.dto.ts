import { ApiProperty } from '@nestjs/swagger';

import { AuthApiTokenResponseDto } from './auth-api-token-response.dto';

export class AuthApiTokenListResponseDto {
	@ApiProperty({ type: [AuthApiTokenResponseDto] })
	apiTokens!: readonly AuthApiTokenResponseDto[];
}
