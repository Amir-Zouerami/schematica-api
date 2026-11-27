import { ApiProperty } from '@nestjs/swagger';

import { ProjectInvitationResponseDto } from './project-invitation-response.dto';

export class MyProjectInvitationResponseDto extends ProjectInvitationResponseDto {
	@ApiProperty()
	readonly projectName!: string;
}

/** The signed-in user's pending invitations. */
export class MyProjectInvitationListResponseDto {
	@ApiProperty({ type: [MyProjectInvitationResponseDto] })
	readonly items!: readonly MyProjectInvitationResponseDto[];
}
