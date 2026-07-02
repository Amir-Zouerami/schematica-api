import { ApiProperty } from '@nestjs/swagger';

/** User DTO exposed from instance admin endpoints. */
export class AdminUserResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly id!: string;

	@ApiProperty({ format: 'email' })
	readonly email!: string;

	@ApiProperty()
	readonly displayName!: string;

	@ApiProperty({ enum: ['active', 'disabled'] })
	readonly status!: 'active' | 'disabled';

	@ApiProperty({ enum: ['admin', 'member'] })
	readonly systemRole!: 'admin' | 'member';

	@ApiProperty({ format: 'date-time' })
	readonly createdAt!: string;

	@ApiProperty({ format: 'date-time' })
	readonly updatedAt!: string;

	@ApiProperty({ format: 'date-time', nullable: true })
	readonly lastLoginAt!: string | null;
}
