import { ApiProperty } from '@nestjs/swagger';

import { ProjectResponseDto } from '@/modules/projects/presentation/dto/project-response.dto';

import { ProjectWorkspaceDocumentSummaryDto } from './project-workspace-document-summary.dto';

class ProjectWorkspaceActorDto {
	@ApiProperty({ enum: ['owner', 'editor', 'viewer'] })
	role!: 'owner' | 'editor' | 'viewer';

	@ApiProperty({ type: [String] })
	permissions!: string[];
}

class ProjectWorkspaceLatestExportDto {
	@ApiProperty()
	id!: string;

	@ApiProperty()
	format!: string;

	@ApiProperty()
	fileName!: string;

	@ApiProperty()
	generatedAt!: string;
}

class ProjectWorkspaceCountsDto {
	@ApiProperty()
	memberCount!: number;

	@ApiProperty()
	openCommentThreadCount!: number;

	@ApiProperty()
	unreadNotificationCount!: number;

	@ApiProperty()
	pendingInvitationCount!: number;

	@ApiProperty()
	previewImportCount!: number;

	@ApiProperty()
	exportCount!: number;

	@ApiProperty()
	environmentCount!: number;

	@ApiProperty()
	componentCount!: number;

	@ApiProperty()
	webhookCount!: number;

	@ApiProperty()
	enabledEnvironmentVariableCount!: number;

	@ApiProperty()
	secretEnvironmentVariableCount!: number;
}

export class ProjectWorkspaceSummaryResponseDto {
	@ApiProperty({ type: ProjectResponseDto })
	project!: ProjectResponseDto;

	@ApiProperty({ type: ProjectWorkspaceActorDto })
	actor!: ProjectWorkspaceActorDto;

	@ApiProperty({ type: ProjectWorkspaceDocumentSummaryDto, nullable: true })
	document!: ProjectWorkspaceDocumentSummaryDto | null;

	@ApiProperty({ type: ProjectWorkspaceLatestExportDto, nullable: true })
	latestExport!: ProjectWorkspaceLatestExportDto | null;

	@ApiProperty({ type: ProjectWorkspaceCountsDto })
	counts!: ProjectWorkspaceCountsDto;
}
