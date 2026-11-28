import { ApiPropertyOptional } from '@nestjs/swagger';
import { Equals, IsString, MaxLength, MinLength } from 'class-validator';
import { IsEnum, IsOptional } from 'class-validator';

import { type SystemRole, systemRoles } from '@/shared/application/types/system-role.type';

const userStatuses = ['active', 'disabled'] as const;

/** Body DTO for admin-managed local user status and system role changes. */
export class UpdateAdminUserDto {
	@ApiPropertyOptional({ enum: userStatuses })
	@IsOptional()
	@IsEnum(userStatuses)
	readonly status?: 'active' | 'disabled';

	@ApiPropertyOptional({ enum: systemRoles })
	@IsOptional()
	@IsEnum(systemRoles)
	readonly systemRole?: SystemRole;

	@ApiPropertyOptional()
	@IsOptional()
	@IsString()
	@MinLength(1)
	@MaxLength(120)
	readonly displayName?: string;

	@ApiPropertyOptional({ enum: [true], description: 'Confirm the address for them.' })
	@IsOptional()
	@Equals(true)
	readonly emailVerified?: true;
}
