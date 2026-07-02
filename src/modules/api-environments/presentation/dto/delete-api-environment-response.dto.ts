import { ApiProperty } from '@nestjs/swagger';

/** Delete API environment response. */
export class DeleteApiEnvironmentResponseDto {
	@ApiProperty()
	readonly deleted!: boolean;
}
