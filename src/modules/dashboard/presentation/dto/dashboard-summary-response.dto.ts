import { ApiProperty } from '@nestjs/swagger';

import { type SystemRole, systemRoles } from '@/shared/application/types/system-role.type';

export class DashboardUserResponseDto {
	@ApiProperty()
	id!: string;

	@ApiProperty({ example: 'Ava Ahmadi' })
	displayName!: string;

	@ApiProperty({ nullable: true, example: 'ava@example.com' })
	email!: string | null;

	@ApiProperty({ enum: systemRoles })
	systemRole!: SystemRole;
}

export class DashboardProjectDocumentResponseDto {
	@ApiProperty()
	revision!: number;

	@ApiProperty()
	title!: string;

	@ApiProperty()
	version!: string;

	@ApiProperty()
	openapiVersion!: string;

	@ApiProperty()
	pathCount!: number;

	@ApiProperty()
	operationCount!: number;

	@ApiProperty()
	schemaCount!: number;

	@ApiProperty()
	componentCount!: number;

	@ApiProperty()
	webhookCount!: number;

	@ApiProperty()
	updatedAt!: string;
}

export class DashboardProjectResponseDto {
	@ApiProperty()
	id!: string;

	@ApiProperty({ example: 'Payments API' })
	name!: string;

	@ApiProperty({ nullable: true })
	description!: string | null;

	@ApiProperty({ enum: ['owner', 'editor', 'viewer'] })
	role!: 'owner' | 'editor' | 'viewer';

	@ApiProperty({ example: 2 })
	unreadNotificationCount!: number;

	@ApiProperty({ type: DashboardProjectDocumentResponseDto, nullable: true })
	document!: DashboardProjectDocumentResponseDto | null;

	@ApiProperty()
	updatedAt!: string;
}

export class DashboardSummaryResponseDto {
	@ApiProperty({ type: DashboardUserResponseDto })
	user!: DashboardUserResponseDto;

	@ApiProperty({ example: 4 })
	projectCount!: number;

	@ApiProperty({ example: 1 })
	pendingInvitationCount!: number;

	@ApiProperty({ example: 3 })
	unreadNotificationCount!: number;

	@ApiProperty({ type: [DashboardProjectResponseDto] })
	recentProjects!: readonly DashboardProjectResponseDto[];
}
