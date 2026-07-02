import { ApiProperty } from '@nestjs/swagger';

/** Delete result for one durable local state backup file. */
export class DeleteStateBackupResponseDto {
	@ApiProperty()
	readonly deleted!: boolean;
}
