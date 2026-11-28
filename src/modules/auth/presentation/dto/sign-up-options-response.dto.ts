import { ApiProperty } from '@nestjs/swagger';

export class SignUpOptionsResponseDto {
	@ApiProperty()
	readonly password!: boolean;

	@ApiProperty()
	readonly firstAccount!: boolean;
}
