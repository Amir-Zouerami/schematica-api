import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsUUID, ValidateNested } from 'class-validator';

import {
	type ProjectRole,
	projectRoles,
} from '@/modules/access-control/domain/types/project-role.type';

export class AccessMemberDto {
	@ApiProperty({ format: 'uuid' })
	@IsUUID('4')
	readonly userId!: string;

	@ApiProperty({ enum: projectRoles })
	@IsIn(projectRoles)
	readonly role!: ProjectRole;
}

export class AccessTeamDto {
	@ApiProperty({ format: 'uuid' })
	@IsUUID('4')
	readonly teamId!: string;

	@ApiProperty({ enum: projectRoles })
	@IsIn(projectRoles)
	readonly role!: ProjectRole;
}

export class WriteProjectAccessDto {
	@ApiProperty({ type: [AccessMemberDto] })
	@IsArray()
	@ArrayMaxSize(1000)
	@ValidateNested({ each: true })
	@Type(() => AccessMemberDto)
	readonly members!: AccessMemberDto[];

	@ApiProperty({ type: [AccessTeamDto] })
	@IsArray()
	@ArrayMaxSize(200)
	@ValidateNested({ each: true })
	@Type(() => AccessTeamDto)
	readonly teams!: AccessTeamDto[];

	@ApiProperty({ type: [String] })
	@IsArray()
	@ArrayMaxSize(1000)
	@IsUUID('4', { each: true })
	readonly deniedUserIds!: string[];
}

export class InheritedAccessDto {
	@ApiProperty({ format: 'uuid' })
	readonly namespaceId!: string;

	@ApiProperty()
	readonly namespaceName!: string;

	@ApiProperty({ type: [AccessMemberDto] })
	readonly members!: readonly AccessMemberDto[];

	@ApiProperty({ type: [AccessTeamDto] })
	readonly teams!: readonly AccessTeamDto[];
}

export class ProjectAccessResponseDto extends WriteProjectAccessDto {
	@ApiProperty({
		type: InheritedAccessDto,
		description:
			'What the namespace gives people. It applies to anyone the project gives no access of its own.',
	})
	readonly inherited!: InheritedAccessDto;

	@ApiProperty()
	readonly etag!: string;
}

export class MyProjectAccessResponseDto {
	@ApiProperty({ enum: projectRoles, nullable: true })
	readonly role!: ProjectRole | null;

	@ApiProperty({ type: [String] })
	readonly permissions!: readonly string[];
}
