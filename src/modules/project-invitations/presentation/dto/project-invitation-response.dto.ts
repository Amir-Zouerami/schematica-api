import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { projectRoles } from '@/modules/access-control/domain/types/project-role.type';

import { ProjectInvitationInviterDto } from './project-invitation-inviter.dto';

const projectInvitationStatuses = ['pending', 'accepted', 'revoked', 'expired'] as const;

/** Project invitation response DTO used by member-management and personal invitation inbox screens. */
export class ProjectInvitationResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly id!: string;

	@ApiProperty({ format: 'uuid' })
	readonly projectId!: string;

	@ApiProperty({ format: 'email' })
	readonly email!: string;

	@ApiProperty({ enum: projectRoles })
	readonly role!: (typeof projectRoles)[number];

	@ApiProperty({ enum: projectInvitationStatuses })
	readonly status!: (typeof projectInvitationStatuses)[number];

	@ApiProperty({ type: ProjectInvitationInviterDto })
	readonly inviter!: ProjectInvitationInviterDto;

	@ApiPropertyOptional({ format: 'uuid', nullable: true })
	readonly acceptedByUserId!: string | null;

	@ApiProperty({ format: 'date-time' })
	readonly expiresAt!: string;

	@ApiProperty({ format: 'date-time' })
	readonly createdAt!: string;

	@ApiProperty({ format: 'date-time' })
	readonly updatedAt!: string;

	@ApiPropertyOptional({ format: 'date-time', nullable: true })
	readonly acceptedAt!: string | null;

	@ApiPropertyOptional({ format: 'date-time', nullable: true })
	readonly revokedAt!: string | null;
}
