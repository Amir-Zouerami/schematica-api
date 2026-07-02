import { ApiProperty } from '@nestjs/swagger';

import { ProjectMembershipResponseDto } from './project-membership-response.dto';

/** Wrapper DTO for project membership lists. */
export class ProjectMembershipListResponseDto {
	@ApiProperty({ type: [ProjectMembershipResponseDto] })
	readonly items!: ProjectMembershipResponseDto[];
}
