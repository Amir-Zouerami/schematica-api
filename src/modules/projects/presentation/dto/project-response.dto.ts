import { ApiProperty } from '@nestjs/swagger';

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
}
