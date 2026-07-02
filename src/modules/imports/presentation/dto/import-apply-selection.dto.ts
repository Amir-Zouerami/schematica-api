import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
	IsArray,
	IsBoolean,
	IsOptional,
	IsString,
	MinLength,
	ValidateNested,
} from 'class-validator';

import { ImportApplyComponentSelectionDto } from './import-apply-component-selection.dto';
import { ImportApplyOperationSelectionDto } from './import-apply-operation-selection.dto';

/**
 * Subset of a staged import to merge. The UI uses this after users review the diff and choose only
 * specific paths, operations, components, webhooks, or metadata to bring into the current document.
 */
export class ImportApplySelectionDto {
	@ApiPropertyOptional({ default: false })
	@IsOptional()
	@IsBoolean()
	readonly includeMetadata?: boolean;

	@ApiPropertyOptional({ type: String, isArray: true, example: ['/users/{id}'] })
	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	@MinLength(1, { each: true })
	readonly paths?: readonly string[];

	@ApiPropertyOptional({ type: ImportApplyOperationSelectionDto, isArray: true })
	@IsOptional()
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => ImportApplyOperationSelectionDto)
	readonly operations?: readonly ImportApplyOperationSelectionDto[];

	@ApiPropertyOptional({ type: String, isArray: true, example: ['User'] })
	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	@MinLength(1, { each: true })
	readonly schemas?: readonly string[];

	@ApiPropertyOptional({ type: ImportApplyComponentSelectionDto, isArray: true })
	@IsOptional()
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => ImportApplyComponentSelectionDto)
	readonly components?: readonly ImportApplyComponentSelectionDto[];

	@ApiPropertyOptional({ type: String, isArray: true, example: ['orderCreated'] })
	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	@MinLength(1, { each: true })
	readonly webhooks?: readonly string[];
}
