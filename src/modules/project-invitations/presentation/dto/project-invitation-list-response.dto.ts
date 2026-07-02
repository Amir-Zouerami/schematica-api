import { ApiProperty } from '@nestjs/swagger';

import { ProjectInvitationResponseDto } from './project-invitation-response.dto';

/** List wrapper for project invitation responses. */
export class ProjectInvitationListResponseDto {
	@ApiProperty({ type: [ProjectInvitationResponseDto] })
	readonly items!: readonly ProjectInvitationResponseDto[];
}
