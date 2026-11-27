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
import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { ReadApiMetadataUseCase } from '../application/use-cases/read-api-metadata.use-case';
import { UpdateApiMetadataUseCase } from '../application/use-cases/update-api-metadata.use-case';
import { ApiMetadataResponseDto } from './dto/api-metadata-response.dto';
import { DeleteSecuritySchemeQueryDto } from './dto/delete-security-scheme-query.dto';
import { ReplaceApiServersDto } from './dto/replace-api-servers.dto';
import { ReplaceApiTagsDto } from './dto/replace-api-tags.dto';
import { ReplaceGlobalSecurityDto } from './dto/replace-global-security.dto';
import { SecuritySchemeNameQueryDto } from './dto/security-scheme-name-query.dto';
import { UpdateApiInfoDto } from './dto/update-api-info.dto';
import { UpsertSecuritySchemeDto } from './dto/upsert-security-scheme.dto';
import { toApiMetadataResponseDto } from './mappers/api-metadata-response.mapper';

const ifMatchHeaderDescription =
	'Active API document revision ETag returned by metadata/document read endpoints.';

/** HTTP adapter for document-level OpenAPI metadata editing. */
@ApiTags('API Metadata')
@Controller('projects/:projectId/api-document/metadata')
export class ApiMetadataController {
	constructor(
		private readonly readMetadata: ReadApiMetadataUseCase,
		private readonly updateMetadata: UpdateApiMetadataUseCase,
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
	) {}

	@Get()
	@ApiOperation({ summary: 'Read document-level OpenAPI metadata' })
	@ApiOkResponse({ type: ApiMetadataResponseDto })
	async read(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiMetadataResponseDto> {
		const result = await this.readMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiMetadataResponseDto(result);
	}

	@Put('info')
	@ApiOperation({ summary: 'Replace OpenAPI info metadata' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiMetadataResponseDto })
	async updateInfo(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: UpdateApiInfoDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiMetadataResponseDto> {
		const result = await this.updateMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			mutation: {
				kind: 'update_info',
				info: {
					title: body.title,
					version: body.version,
					...(body.description !== undefined ? { description: body.description } : {}),
					...(body.termsOfService !== undefined
						? { termsOfService: body.termsOfService }
						: {}),
					...(body.contact !== undefined ? { contact: body.contact } : {}),
					...(body.license !== undefined ? { license: body.license } : {}),
					...(body.rawInfo !== undefined ? { rawInfo: body.rawInfo } : {}),
				},
			},
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiMetadataResponseDto(result);
	}

	@Put('servers')
	@ApiOperation({ summary: 'Replace OpenAPI servers metadata' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiMetadataResponseDto })
	async replaceServers(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: ReplaceApiServersDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiMetadataResponseDto> {
		const result = await this.updateMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			mutation: { kind: 'replace_servers', servers: body.servers },
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiMetadataResponseDto(result);
	}

	@Put('tags')
	@ApiOperation({ summary: 'Replace OpenAPI tags metadata' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiMetadataResponseDto })
	async replaceTags(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: ReplaceApiTagsDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiMetadataResponseDto> {
		const result = await this.updateMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			mutation: { kind: 'replace_tags', tags: body.tags },
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiMetadataResponseDto(result);
	}

	@Put('security-schemes')
	@ApiOperation({ summary: 'Create or replace one OpenAPI security scheme' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiMetadataResponseDto })
	async upsertSecurityScheme(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: SecuritySchemeNameQueryDto,
		@Body() body: UpsertSecuritySchemeDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiMetadataResponseDto> {
		const result = await this.updateMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			mutation: {
				kind: 'upsert_security_scheme',
				securityScheme: {
					name: query.name,
					rawScheme: body.rawScheme,
					...(body.type !== undefined ? { type: body.type } : {}),
					...(body.description !== undefined ? { description: body.description } : {}),
				},
			},
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiMetadataResponseDto(result);
	}

	@Delete('security-schemes')
	@ApiOperation({ summary: 'Delete one OpenAPI security scheme' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiMetadataResponseDto })
	async deleteSecurityScheme(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: DeleteSecuritySchemeQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiMetadataResponseDto> {
		const result = await this.updateMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			mutation: {
				kind: 'delete_security_scheme',
				name: query.name,
				deleteReferences: query.deleteReferences === true,
			},
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiMetadataResponseDto(result);
	}

	@Put('security')
	@ApiOperation({ summary: 'Replace root-level OpenAPI security requirements' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiMetadataResponseDto })
	async replaceGlobalSecurity(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: ReplaceGlobalSecurityDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiMetadataResponseDto> {
		const result = await this.updateMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			mutation: { kind: 'replace_global_security', requirements: body.requirements },
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiMetadataResponseDto(result);
	}
}
