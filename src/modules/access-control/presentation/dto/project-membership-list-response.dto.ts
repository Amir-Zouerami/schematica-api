import { ApiProperty } from '@nestjs/swagger';

import { ProjectMemberResponseDto } from './project-member-response.dto';

/** Wrapper DTO for project membership lists. */
export class ProjectMembershipListResponseDto {
	@ApiProperty({ type: [ProjectMemberResponseDto] })
	readonly items!: ProjectMemberResponseDto[];
}
