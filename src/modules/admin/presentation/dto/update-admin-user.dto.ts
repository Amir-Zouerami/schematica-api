import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

const userStatuses = ['active', 'disabled'] as const;
const systemRoles = ['admin', 'member'] as const;

/** Body DTO for admin-managed local user status and system role changes. */
export class UpdateAdminUserDto {
	@ApiPropertyOptional({ enum: userStatuses })
	@IsOptional()
	@IsEnum(userStatuses)
	readonly status?: 'active' | 'disabled';

	@ApiPropertyOptional({ enum: systemRoles })
	@IsOptional()
	@IsEnum(systemRoles)
	readonly systemRole?: 'admin' | 'member';
}
