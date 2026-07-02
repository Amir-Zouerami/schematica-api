import { ApiProperty } from '@nestjs/swagger';

import { AuthSessionResponseDto } from './auth-session-response.dto';

export class AuthSessionListResponseDto {
	@ApiProperty({ type: [AuthSessionResponseDto] })
	sessions!: AuthSessionResponseDto[];
}
