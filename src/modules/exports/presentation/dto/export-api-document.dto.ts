import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
	IsArray,
	IsBoolean,
	IsIn,
	IsOptional,
	IsString,
	IsUUID,
	MaxLength,
	MinLength,
	ValidateNested,
} from 'class-validator';

import type { ExportGrouping } from '@/modules/exports/domain/types/export-grouping.type';

import {
	type ExportFormat,
	exportFormats,
} from '@/modules/exports/domain/types/export-format.type';

import { ExportSelectedOperationDto } from './export-selected-operation.dto';

const supportedGroupings = ['none', 'tag'] as const;

/**
 * HTTP payload for document exports. Options mirror real product checkboxes instead of leaking
 * exporter internals, so the frontend can build one export dialog for every supported format.
 */
export class ExportApiDocumentDto {
	@ApiProperty({ enum: exportFormats, example: 'postman-collection' })
	@IsIn(exportFormats)
	readonly format!: ExportFormat;

	@ApiPropertyOptional({ default: true })
	@IsOptional()
	@IsBoolean()
	readonly includeResponseExamples?: boolean;

	@ApiPropertyOptional({ default: true })
	@IsOptional()
	@IsBoolean()
	readonly includeSchemas?: boolean;

	@ApiPropertyOptional({ default: true })
	@IsOptional()
	@IsBoolean()
	readonly includeEnvironment?: boolean;

	@ApiPropertyOptional({
		default: false,
		description:
			'Include plaintext values for secret environment variables in collection exports.',
	})
	@IsOptional()
	@IsBoolean()
	readonly includeSecretEnvironmentValues?: boolean;

	@ApiPropertyOptional({ enum: supportedGroupings, default: 'tag' })
	@IsOptional()
	@IsIn(supportedGroupings)
	readonly grouping?: ExportGrouping;

	@ApiPropertyOptional({ example: 'https://api.example.com' })
	@IsOptional()
	@IsString()
	@MinLength(1)
	@MaxLength(300)
	readonly baseUrl?: string;

	@ApiPropertyOptional({
		type: [ExportSelectedOperationDto],
		description:
			'Optional list of operations to export. When omitted or empty, all path operations are exported.',
	})
	@IsOptional()
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => ExportSelectedOperationDto)
	readonly selectedOperations?: readonly ExportSelectedOperationDto[];

	@ApiPropertyOptional({
		format: 'uuid',
		description: 'Project environment to include in collection exports.',
	})
	@IsOptional()
	@IsUUID('4')
	readonly environmentId?: string;
}
