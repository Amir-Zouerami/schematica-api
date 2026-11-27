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

import { DeleteApiOperationSecurityRequirementUseCase } from '../application/use-cases/delete-api-operation-security-requirement.use-case';
import { GetApiOperationSecurityRequirementUseCase } from '../application/use-cases/get-api-operation-security-requirement.use-case';
import { ListApiOperationSecurityRequirementsUseCase } from '../application/use-cases/list-api-operation-security-requirements.use-case';
import { UpsertApiOperationSecurityRequirementUseCase } from '../application/use-cases/upsert-api-operation-security-requirement.use-case';
import { ApiOperationPathQueryDto } from './dto/api-operation-path-query.dto';
import { ApiOperationSecurityRequirementListResponseDto } from './dto/api-operation-security-requirement-list-response.dto';
import { ApiOperationSecurityRequirementQueryDto } from './dto/api-operation-security-requirement-query.dto';
import { ApiOperationSecurityRequirementReadResponseDto } from './dto/api-operation-security-requirement-read-response.dto';
import { ApiOperationSecurityRequirementWriteResponseDto } from './dto/api-operation-security-requirement-write-response.dto';
import { DeleteApiOperationSecurityRequirementResponseDto } from './dto/delete-api-operation-security-requirement-response.dto';
import { UpsertApiOperationSecurityRequirementDto } from './dto/upsert-api-operation-security-requirement.dto';
import {
	toApiOperationSecurityRequirementListResponseDto,
	toApiOperationSecurityRequirementReadResponseDto,
	toApiOperationSecurityRequirementWriteResponseDto,
	toDeleteApiOperationSecurityRequirementResponseDto,
} from './mappers/api-operation-security-requirement-response.mapper';
import { parseApiOperationMethodParam } from './support/api-operation-method-param';

const ifMatchHeaderDescription = 'ETag returned by an active document or operation read endpoint.';

/** HTTP adapter for operation-level Security Requirement Objects. */
@ApiTags('API Operations')
@Controller('projects/:projectId/api-document/operations')
export class ApiOperationSecurityRequirementsController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listRequirements: ListApiOperationSecurityRequirementsUseCase,
		private readonly getRequirement: GetApiOperationSecurityRequirementUseCase,
		private readonly upsertRequirement: UpsertApiOperationSecurityRequirementUseCase,
		private readonly deleteRequirement: DeleteApiOperationSecurityRequirementUseCase,
	) {}

	@Get(':method/security')
	@ApiOperation({ summary: 'List operation-level OpenAPI security requirements' })
	@ApiOkResponse({ type: ApiOperationSecurityRequirementListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiOperationPathQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiOperationSecurityRequirementListResponseDto> {
		const result = await this.listRequirements.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
			method: parseApiOperationMethodParam(method),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiOperationSecurityRequirementListResponseDto(result);
	}

	@Get(':method/security/item')
	@ApiOperation({ summary: 'Read one operation-level OpenAPI security requirement' })
	@ApiOkResponse({ type: ApiOperationSecurityRequirementReadResponseDto })
	async get(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiOperationSecurityRequirementQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiOperationSecurityRequirementReadResponseDto> {
		const result = await this.getRequirement.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			index: parseSecurityRequirementIndex(query.index),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiOperationSecurityRequirementReadResponseDto(result);
	}

	@Put(':method/security/item')
	@ApiOperation({ summary: 'Append or replace one operation-level OpenAPI security requirement' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiOperationSecurityRequirementWriteResponseDto })
	async upsert(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiOperationPathQueryDto,
		@Body() body: UpsertApiOperationSecurityRequirementDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiOperationSecurityRequirementWriteResponseDto> {
		const result = await this.upsertRequirement.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			index: body.index === undefined ? null : parseSecurityRequirementIndex(body.index),
			rawRequirement: body.rawRequirement,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiOperationSecurityRequirementWriteResponseDto(result);
	}

	@Delete(':method/security/item')
	@ApiOperation({ summary: 'Delete one operation-level OpenAPI security requirement' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiOperationSecurityRequirementResponseDto })
	async delete(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiOperationSecurityRequirementQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiOperationSecurityRequirementResponseDto> {
		const result = await this.deleteRequirement.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			path: query.path,
			method: parseApiOperationMethodParam(method),
			index: parseSecurityRequirementIndex(query.index),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toDeleteApiOperationSecurityRequirementResponseDto(result);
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
