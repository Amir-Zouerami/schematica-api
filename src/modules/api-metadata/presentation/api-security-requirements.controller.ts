import type { Response } from 'express';

import {
	Body,
	Controller,
	Delete,
	Get,
	Headers,
	Inject,
	Param,
	ParseUUIDPipe,
	Put,
	Query,
	Res,
} from '@nestjs/common';
import { ApiHeader, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import {
	formatApiDocumentEtag,
	parseApiDocumentIfMatchHeader,
} from '@/modules/api-documents/application/support/api-document-etag';
import { ApplicationError } from '@/shared/application/application-error';
import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { ReadApiMetadataUseCase } from '../application/use-cases/read-api-metadata.use-case';
import { UpdateApiMetadataUseCase } from '../application/use-cases/update-api-metadata.use-case';
import { ApiSecurityRequirementListResponseDto } from './dto/api-security-requirement-list-response.dto';
import { ApiSecurityRequirementQueryDto } from './dto/api-security-requirement-query.dto';
import { ApiSecurityRequirementReadResponseDto } from './dto/api-security-requirement-read-response.dto';
import { ApiSecurityRequirementWriteResponseDto } from './dto/api-security-requirement-write-response.dto';
import { DeleteApiSecurityRequirementResponseDto } from './dto/delete-api-security-requirement-response.dto';
import { UpsertApiSecurityRequirementDto } from './dto/upsert-api-security-requirement.dto';
import { toApiSecurityRequirementResponseDto } from './mappers/api-security-requirement-response.mapper';

const ifMatchHeaderDescription = 'ETag returned by an active document or metadata read endpoint.';

/** HTTP adapter for root-level OpenAPI Security Requirement Objects. */
@ApiTags('API Metadata')
@Controller('projects/:projectId/api-document/security/requirements')
export class ApiSecurityRequirementsController {
	constructor(
		private readonly readMetadata: ReadApiMetadataUseCase,
		private readonly updateMetadata: UpdateApiMetadataUseCase,
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
	) {}

	@Get()
	@ApiOperation({ summary: 'List root-level OpenAPI security requirements' })
	@ApiOkResponse({ type: ApiSecurityRequirementListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiSecurityRequirementListResponseDto> {
		const result = await this.readMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		const etag = formatApiDocumentEtag(result.revision);
		response.setHeader('ETag', etag);
		return {
			revision: result.revision,
			etag,
			requirements: result.metadata.globalSecurityRequirements.map(
				toApiSecurityRequirementResponseDto,
			),
		};
	}

	@Get('item')
	@ApiOperation({ summary: 'Read one root-level OpenAPI security requirement' })
	@ApiOkResponse({ type: ApiSecurityRequirementReadResponseDto })
	async get(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Query() query: ApiSecurityRequirementQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiSecurityRequirementReadResponseDto> {
		const result = await this.readMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		const index = parseSecurityRequirementIndex(query.index);
		const requirement = result.metadata.globalSecurityRequirements.find(
			(candidate) => candidate.index === index,
		);
		if (requirement === undefined) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'OpenAPI security requirement was not found.',
				{ details: { index } },
			);
		}
		const etag = formatApiDocumentEtag(result.revision);
		response.setHeader('ETag', etag);
		return {
			revision: result.revision,
			etag,
			requirement: toApiSecurityRequirementResponseDto(requirement),
		};
	}

	@Put('item')
	@ApiOperation({ summary: 'Append or replace one root-level OpenAPI security requirement' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiSecurityRequirementWriteResponseDto })
	async upsert(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: UpsertApiSecurityRequirementDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiSecurityRequirementWriteResponseDto> {
		const index = body.index === undefined ? null : parseSecurityRequirementIndex(body.index);
		const result = await this.updateMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			mutation: {
				kind: 'upsert_global_security_requirement',
				requirement: { index, rawRequirement: body.rawRequirement },
			},
		});
		const requirement =
			index === null
				? result.metadata.globalSecurityRequirements.at(-1)
				: result.metadata.globalSecurityRequirements.find(
						(candidate) => candidate.index === index,
					);
		if (requirement === undefined) {
			throw new ApplicationError(
				'UNPROCESSABLE_OPERATION',
				'Saved security requirement could not be read back.',
			);
		}
		const etag = formatApiDocumentEtag(result.revision);
		response.setHeader('ETag', etag);
		return {
			revision: result.revision,
			etag,
			requirement: toApiSecurityRequirementResponseDto(requirement),
		};
	}

	@Delete('item')
	@ApiOperation({ summary: 'Delete one root-level OpenAPI security requirement' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiSecurityRequirementResponseDto })
	async delete(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiSecurityRequirementQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiSecurityRequirementResponseDto> {
		const result = await this.updateMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			mutation: {
				kind: 'delete_global_security_requirement',
				index: parseSecurityRequirementIndex(query.index),
			},
		});
		const etag = formatApiDocumentEtag(result.revision);
		response.setHeader('ETag', etag);
		return { deleted: true, revision: result.revision, etag };
	}
}

function parseSecurityRequirementIndex(value: string): number {
	const index = Number(value);
	if (!Number.isInteger(index) || index < 0) {
		throw new ApplicationError('VALIDATION_FAILED', 'Security requirement index is invalid.', {
			details: { index: value },
		});
	}
	return index;
}
