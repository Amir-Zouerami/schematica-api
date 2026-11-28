import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

export class SignUpSettingsResponseDto {
	@ApiProperty()
	readonly password!: boolean;

	@ApiProperty()
	readonly external!: boolean;
}

export class UpdateSignUpSettingsDto {
	@ApiPropertyOptional({ description: 'Let anyone register with an email and a password.' })
	@IsOptional()
	@IsBoolean()
	readonly password?: boolean;

	@ApiPropertyOptional({ description: 'Let a first GitLab sign-in create an account.' })
	@IsOptional()
	@IsBoolean()
	readonly external?: boolean;
}
