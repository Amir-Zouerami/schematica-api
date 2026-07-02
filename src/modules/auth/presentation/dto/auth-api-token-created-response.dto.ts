import { ApiProperty } from '@nestjs/swagger';

import { AuthApiTokenResponseDto } from './auth-api-token-response.dto';

export class AuthApiTokenCreatedResponseDto {
	@ApiProperty()
	accessToken!: string;

	@ApiProperty({ example: 'Bearer' })
	tokenType!: 'Bearer';

	@ApiProperty({ type: AuthApiTokenResponseDto })
	apiToken!: AuthApiTokenResponseDto;
}
