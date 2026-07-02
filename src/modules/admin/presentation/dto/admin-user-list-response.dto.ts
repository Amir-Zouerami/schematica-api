import { ApiProperty } from '@nestjs/swagger';

import { AdminUserResponseDto } from './admin-user-response.dto';

/** Instance user list DTO. */
export class AdminUserListResponseDto {
	@ApiProperty({ type: [AdminUserResponseDto] })
	readonly items!: readonly AdminUserResponseDto[];
}
