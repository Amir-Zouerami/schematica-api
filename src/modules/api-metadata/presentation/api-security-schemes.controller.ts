import type { Response } from 'express';

import {
	Body,
	Controller,
	Delete,
	Get,
	Headers,
	Param,
	ParseUUIDPipe,
	Put,
	Query,
	Res,
} from '@nestjs/common';
import { ApiHeader, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import {
	formatApiDocumentEtag,
	parseApiDocumentIfMatchHeader,
} from '@/modules/api-documents/application/support/api-document-etag';
import { CurrentActorService } from '@/platform/identity/current-actor.service';
import { ApplicationError } from '@/shared/application/application-error';
import { parseEntityId } from '@/shared/domain/entity-id';

import type { ApiSecuritySchemeState } from '../domain/types/api-metadata-state.interface';

import { ReadApiMetadataUseCase } from '../application/use-cases/read-api-metadata.use-case';
import { UpdateApiMetadataUseCase } from '../application/use-cases/update-api-metadata.use-case';
import { ApiSecuritySchemeListResponseDto } from './dto/api-security-scheme-list-response.dto';
import { ApiSecuritySchemeWriteResponseDto } from './dto/api-security-scheme-write-response.dto';
import { DeleteApiSecuritySchemeResponseDto } from './dto/delete-api-security-scheme-response.dto';
import { DeleteReferencesQueryDto } from './dto/delete-references-query.dto';
import { UpsertSecuritySchemeDto } from './dto/upsert-security-scheme.dto';
import { toApiSecuritySchemeMetadataDto } from './mappers/api-metadata-response.mapper';

const ifMatchHeaderDescription =
	'Active API document revision ETag returned by metadata/document read endpoints.';

/** Frontend-friendly reusable OpenAPI security scheme editor endpoints. */
@ApiTags('API Security Schemes')
@Controller('projects/:projectId/api-document/components/security-schemes')
export class ApiSecuritySchemesController {
	constructor(
		private readonly readMetadata: ReadApiMetadataUseCase,
		private readonly updateMetadata: UpdateApiMetadataUseCase,
		private readonly currentActor: CurrentActorService,
	) {}

	@Get()
	@ApiOperation({ summary: 'List reusable OpenAPI security schemes' })
	@ApiOkResponse({ type: ApiSecuritySchemeListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiSecuritySchemeListResponseDto> {
		const result = await this.readMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		const etag = formatApiDocumentEtag(result.revision);
		response.setHeader('ETag', etag);
		return {
			revision: result.revision,
			etag,
			securitySchemes: result.metadata.securitySchemes.map(toApiSecuritySchemeMetadataDto),
		};
	}

	@Put(':schemeName')
	@ApiOperation({ summary: 'Create or replace one reusable OpenAPI security scheme' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiSecuritySchemeWriteResponseDto })
	async upsert(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('schemeName') schemeName: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: UpsertSecuritySchemeDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiSecuritySchemeWriteResponseDto> {
		const result = await this.updateMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			mutation: {
				kind: 'upsert_security_scheme',
				securityScheme: {
					name: schemeName,
					rawScheme: body.rawScheme,
					...(body.type !== undefined ? { type: body.type } : {}),
					...(body.description !== undefined ? { description: body.description } : {}),
				},
			},
		});
		const etag = formatApiDocumentEtag(result.revision);
		response.setHeader('ETag', etag);
		return {
			revision: result.revision,
			etag,
			securityScheme: toApiSecuritySchemeMetadataDto(
				findSecurityScheme(result.metadata.securitySchemes, schemeName),
			),
		};
	}

	@Delete(':schemeName')
	@ApiOperation({ summary: 'Delete one reusable OpenAPI security scheme' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiSecuritySchemeResponseDto })
	async delete(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('schemeName') schemeName: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: DeleteReferencesQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiSecuritySchemeResponseDto> {
		const result = await this.updateMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			mutation: {
				kind: 'delete_security_scheme',
				name: schemeName,
				deleteReferences: query.deleteReferences === true,
			},
		});
		const etag = formatApiDocumentEtag(result.revision);
		response.setHeader('ETag', etag);
		return { deleted: true, revision: result.revision, etag };
	}
}

function findSecurityScheme(
	schemes: readonly ApiSecuritySchemeState[],
	name: string,
): ApiSecuritySchemeState {
	const scheme = schemes.find((item) => item.name === name);
	if (scheme === undefined) {
		throw new ApplicationError(
			'RESOURCE_NOT_FOUND',
			'Security scheme was not found after update.',
		);
	}
	return scheme;
}
