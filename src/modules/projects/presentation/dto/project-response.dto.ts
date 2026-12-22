import { ApiProperty } from '@nestjs/swagger';

import { ProjectLinkDto } from './project-link.dto';
import { ProjectValidationSettingsDto } from './project-validation-settings.dto';

export class ProjectResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly id!: string;

	@ApiProperty({ format: 'uuid' })
	readonly namespaceId!: string;

	@ApiProperty()
	readonly name!: string;

	@ApiProperty({ nullable: true })
	readonly description!: string | null;

	@ApiProperty({ type: ProjectValidationSettingsDto })
	readonly validation!: ProjectValidationSettingsDto;

	@ApiProperty({ format: 'date-time' })
	readonly createdAt!: string;

	@ApiProperty({ format: 'date-time' })
	readonly updatedAt!: string;

	@ApiProperty({ type: [ProjectLinkDto] })
	readonly links!: readonly ProjectLinkDto[];

	@ApiProperty({
		description: 'Operations in the current API document: 0 until one is imported.',
		example: 12,
	})
	readonly operationCount!: number;

	@ApiProperty({ description: 'Sent back as If-Match when updating the project.' })
	readonly etag!: string;
}
