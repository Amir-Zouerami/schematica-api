import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn, IsString, MaxLength, MinLength } from 'class-validator';

import { type SystemRole, systemRoles } from '@/shared/application/types/system-role.type';

export class CreateAdminUserDto {
	@ApiProperty({ format: 'email' })
	@IsEmail()
	readonly email!: string;

	@ApiProperty()
	@IsString()
	@MinLength(1)
	@MaxLength(120)
	readonly displayName!: string;

	@ApiProperty({ minLength: 10 })
	@IsString()
	@MinLength(10)
	@MaxLength(256)
	readonly password!: string;

	@ApiProperty({ enum: systemRoles })
	@IsIn(systemRoles)
	readonly systemRole!: SystemRole;
}
