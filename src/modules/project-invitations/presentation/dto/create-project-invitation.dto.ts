import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn } from 'class-validator';

import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';

import { projectRoles } from '@/modules/access-control/domain/types/project-role.type';

/** Request body for creating a pending project invitation. */
export class CreateProjectInvitationDto {
	@ApiProperty({ format: 'email' })
	@IsEmail()
	readonly email!: string;

	@ApiProperty({ enum: projectRoles })
	@IsIn(projectRoles)
	readonly role!: ProjectRole;
}
