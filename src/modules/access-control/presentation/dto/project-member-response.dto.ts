import { ApiProperty } from '@nestjs/swagger';

import { ProjectMembershipResponseDto } from './project-membership-response.dto';

/** One entry of a project member list. */
export class ProjectMemberResponseDto extends ProjectMembershipResponseDto {
	@ApiProperty({ type: String, nullable: true })
	readonly displayName!: string | null;

	@ApiProperty({ type: String, format: 'email', nullable: true })
	readonly email!: string | null;
}
