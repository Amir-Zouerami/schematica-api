import { ApiProperty } from '@nestjs/swagger';

import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';

/** Project membership DTO returned from membership read endpoints. */
export class ProjectMembershipResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly projectId!: string;

	@ApiProperty({ format: 'uuid' })
	readonly userId!: string;

	@ApiProperty({ enum: ['owner', 'editor', 'viewer'] })
	readonly role!: ProjectRole;

	@ApiProperty({ format: 'date-time' })
	readonly createdAt!: string;

	@ApiProperty({ format: 'date-time' })
	readonly updatedAt!: string;
}
