import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
	ArrayMaxSize,
	IsArray,
	IsBoolean,
	IsIn,
	IsOptional,
	IsString,
	IsUUID,
	MaxLength,
	ValidateNested,
} from 'class-validator';

import {
	type ProjectRole,
	projectRoles,
} from '@/modules/access-control/domain/types/project-role.type';

export class NamespaceMemberDto {
	@ApiProperty({ format: 'uuid' })
	@IsUUID('4')
	readonly userId!: string;

	@ApiProperty({ enum: projectRoles })
	@IsIn(projectRoles)
	readonly role!: ProjectRole;
}

export class NamespaceTeamDto {
	@ApiProperty({ format: 'uuid' })
	@IsUUID('4')
	readonly teamId!: string;

	@ApiProperty({ enum: projectRoles })
	@IsIn(projectRoles)
	readonly role!: ProjectRole;
}

export class WriteNamespaceDto {
	@ApiPropertyOptional({ example: 'Payments' })
	@IsOptional()
	@IsString()
	@MaxLength(80)
	readonly name?: string;

	@ApiPropertyOptional({ type: String, nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(500)
	readonly description?: string | null;

	@ApiPropertyOptional({
		description:
			'Let every member of the instance create projects here, not only people with a role.',
	})
	@IsOptional()
	@IsBoolean()
	readonly openCreation?: boolean;

	@ApiPropertyOptional({ type: [NamespaceMemberDto] })
	@IsOptional()
	@IsArray()
	@ArrayMaxSize(1000)
	@ValidateNested({ each: true })
	@Type(() => NamespaceMemberDto)
	readonly members?: NamespaceMemberDto[];

	@ApiPropertyOptional({ type: [NamespaceTeamDto] })
	@IsOptional()
	@IsArray()
	@ArrayMaxSize(200)
	@ValidateNested({ each: true })
	@Type(() => NamespaceTeamDto)
	readonly teams?: NamespaceTeamDto[];
}

export class NamespaceSummaryDto {
	@ApiProperty({ format: 'uuid' })
	readonly id!: string;

	@ApiProperty()
	readonly name!: string;

	@ApiProperty({ type: String, nullable: true })
	readonly description!: string | null;

	@ApiProperty()
	readonly openCreation!: boolean;

	@ApiProperty({ description: 'The namespace that always exists. It cannot be deleted.' })
	readonly isDefault!: boolean;

	@ApiProperty({ description: 'Whether the signed-in person may create projects here.' })
	readonly canCreateProjects!: boolean;

	@ApiProperty({ description: 'Send as `If-Match` when changing the namespace.' })
	readonly etag!: string;
}

export class NamespaceDetailDto extends NamespaceSummaryDto {
	@ApiProperty({ type: [NamespaceMemberDto] })
	readonly members!: readonly NamespaceMemberDto[];

	@ApiProperty({ type: [NamespaceTeamDto] })
	readonly teams!: readonly NamespaceTeamDto[];
}

export class NamespaceListResponseDto {
	@ApiProperty({ type: [NamespaceSummaryDto] })
	readonly items!: readonly NamespaceSummaryDto[];
}

export class NamespaceDetailListResponseDto {
	@ApiProperty({ type: [NamespaceDetailDto] })
	readonly items!: readonly NamespaceDetailDto[];
}
