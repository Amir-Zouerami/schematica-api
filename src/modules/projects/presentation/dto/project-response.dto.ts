import { ApiProperty } from '@nestjs/swagger';

import { ProjectLinkDto } from './project-link.dto';
import { ProjectValidationSettingsDto } from './project-validation-settings.dto';

export class ProjectResponseDto {
	@ApiProperty({ format: 'uuid' })
	readonly id!: string;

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

	@ApiProperty({ description: 'Sent back as If-Match when updating the project.' })
	readonly etag!: string;
}
