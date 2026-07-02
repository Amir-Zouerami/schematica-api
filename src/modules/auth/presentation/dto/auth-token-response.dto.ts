import { ApiProperty } from '@nestjs/swagger';

import { AuthUserResponseDto } from './auth-user-response.dto';

export class AuthTokenResponseDto {
	@ApiProperty()
	accessToken!: string;

	@ApiProperty({ example: 'Bearer' })
	tokenType!: 'Bearer';

	@ApiProperty()
	expiresAt!: string;

	@ApiProperty()
	sessionId!: string;

	@ApiProperty({ type: AuthUserResponseDto })
	user!: AuthUserResponseDto;
}
