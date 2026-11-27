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

import type { ApiServerState } from '../domain/types/api-metadata-state.interface';

import { ReadApiMetadataUseCase } from '../application/use-cases/read-api-metadata.use-case';
import { UpdateApiMetadataUseCase } from '../application/use-cases/update-api-metadata.use-case';
import { ApiServerListResponseDto } from './dto/api-server-list-response.dto';
import { ApiServerQueryDto } from './dto/api-server-query.dto';
import { ApiServerReadResponseDto } from './dto/api-server-read-response.dto';
import { ApiServerWriteResponseDto } from './dto/api-server-write-response.dto';
import { DeleteApiServerResponseDto } from './dto/delete-api-server-response.dto';
import { UpsertApiServerDto } from './dto/upsert-api-server.dto';
import { toApiServerMetadataDto } from './mappers/api-metadata-response.mapper';

const ifMatchHeaderDescription =
	'Active API document revision ETag returned by metadata/document read endpoints.';

/** HTTP adapter for root-level OpenAPI Server Objects. */
@ApiTags('API Metadata')
@Controller('projects/:projectId/api-document/servers')
export class ApiServersController {
	constructor(
		private readonly readMetadata: ReadApiMetadataUseCase,
		private readonly updateMetadata: UpdateApiMetadataUseCase,
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
	) {}

	@Get()
	@ApiOperation({ summary: 'List root-level OpenAPI servers' })
	@ApiOkResponse({ type: ApiServerListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiServerListResponseDto> {
		const result = await this.readMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		const etag = formatApiDocumentEtag(result.revision);
		response.setHeader('ETag', etag);
		return {
			revision: result.revision,
			etag,
			servers: result.metadata.servers.map(toApiServerMetadataDto),
		};
	}

	@Get('item')
	@ApiOperation({ summary: 'Read one root-level OpenAPI server' })
	@ApiOkResponse({ type: ApiServerReadResponseDto })
	async get(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Query() query: ApiServerQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiServerReadResponseDto> {
		const result = await this.readMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		const server = findServer(result.metadata.servers, query.url);
		if (server === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'OpenAPI server was not found.', {
				details: { url: query.url },
			});
		}
		const etag = formatApiDocumentEtag(result.revision);
		response.setHeader('ETag', etag);
		return { revision: result.revision, etag, server: toApiServerMetadataDto(server) };
	}

	@Put('item')
	@ApiOperation({ summary: 'Create or replace one root-level OpenAPI server' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiServerWriteResponseDto })
	async upsert(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiServerQueryDto,
		@Body() body: UpsertApiServerDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiServerWriteResponseDto> {
		const result = await this.updateMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			mutation: {
				kind: 'upsert_server',
				server: {
					url: query.url,
					...(body.description !== undefined ? { description: body.description } : {}),
					...(body.variables !== undefined ? { variables: body.variables } : {}),
					...(body.rawServer !== undefined ? { rawServer: body.rawServer } : {}),
				},
			},
		});
		const server = findServer(result.metadata.servers, query.url);
		if (server === null) {
			throw new ApplicationError(
				'UNPROCESSABLE_OPERATION',
				'Saved OpenAPI server could not be read back.',
			);
		}
		const etag = formatApiDocumentEtag(result.revision);
		response.setHeader('ETag', etag);
		return { revision: result.revision, etag, server: toApiServerMetadataDto(server) };
	}

	@Delete('item')
	@ApiOperation({ summary: 'Delete one root-level OpenAPI server' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiServerResponseDto })
	async delete(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: ApiServerQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiServerResponseDto> {
		const result = await this.updateMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			mutation: { kind: 'delete_server', url: query.url },
		});
		const etag = formatApiDocumentEtag(result.revision);
		response.setHeader('ETag', etag);
		return { deleted: true, revision: result.revision, etag };
	}
}

function findServer(servers: readonly ApiServerState[], url: string): ApiServerState | null {
	const normalizedUrl = url.trim();
	return servers.find((server) => server.url === normalizedUrl) ?? null;
}
