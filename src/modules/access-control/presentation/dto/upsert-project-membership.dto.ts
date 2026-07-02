import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';

const projectRoles = ['owner', 'editor', 'viewer'] as const;

/** Body DTO for creating or changing a direct project member role. */
export class UpsertProjectMembershipDto {
	@ApiProperty({ enum: projectRoles })
	@IsEnum(projectRoles)
	readonly role!: ProjectRole;
}
