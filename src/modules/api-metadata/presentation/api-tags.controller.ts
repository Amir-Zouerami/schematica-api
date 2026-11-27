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

import type { ApiTagState } from '../domain/types/api-metadata-state.interface';

import { ReadApiMetadataUseCase } from '../application/use-cases/read-api-metadata.use-case';
import { UpdateApiMetadataUseCase } from '../application/use-cases/update-api-metadata.use-case';
import { ApiTagListResponseDto } from './dto/api-tag-list-response.dto';
import { ApiTagWriteResponseDto } from './dto/api-tag-write-response.dto';
import { DeleteApiTagResponseDto } from './dto/delete-api-tag-response.dto';
import { DeleteReferencesQueryDto } from './dto/delete-references-query.dto';
import { UpsertApiTagDto } from './dto/upsert-api-tag.dto';
import { toApiTagMetadataDto } from './mappers/api-metadata-response.mapper';

const ifMatchHeaderDescription =
	'Active API document revision ETag returned by metadata/document read endpoints.';

/** Frontend-friendly OpenAPI tag editor endpoints. */
@ApiTags('API Tags')
@Controller('projects/:projectId/api-document/tags')
export class ApiTagsController {
	constructor(
		private readonly readMetadata: ReadApiMetadataUseCase,
		private readonly updateMetadata: UpdateApiMetadataUseCase,
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
	) {}

	@Get()
	@ApiOperation({ summary: 'List document-level OpenAPI tags' })
	@ApiOkResponse({ type: ApiTagListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiTagListResponseDto> {
		const result = await this.readMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		const etag = formatApiDocumentEtag(result.revision);
		response.setHeader('ETag', etag);
		return {
			revision: result.revision,
			etag,
			tags: result.metadata.tags.map(toApiTagMetadataDto),
		};
	}

	@Put(':tagName')
	@ApiOperation({ summary: 'Create or replace one document-level OpenAPI tag' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiTagWriteResponseDto })
	async upsert(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('tagName') tagName: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: UpsertApiTagDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiTagWriteResponseDto> {
		const result = await this.updateMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			mutation: {
				kind: 'upsert_tag',
				tag: {
					name: tagName,
					...(body.description !== undefined ? { description: body.description } : {}),
					...(body.externalDocs !== undefined ? { externalDocs: body.externalDocs } : {}),
					...(body.rawTag !== undefined ? { rawTag: body.rawTag } : {}),
				},
			},
		});
		const etag = formatApiDocumentEtag(result.revision);
		response.setHeader('ETag', etag);
		return {
			revision: result.revision,
			etag,
			tag: toApiTagMetadataDto(findTag(result.metadata.tags, tagName)),
		};
	}

	@Delete(':tagName')
	@ApiOperation({ summary: 'Delete one document-level OpenAPI tag' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiTagResponseDto })
	async delete(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('tagName') tagName: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Query() query: DeleteReferencesQueryDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiTagResponseDto> {
		const result = await this.updateMetadata.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			mutation: {
				kind: 'delete_tag',
				name: tagName,
				deleteReferences: query.deleteReferences === true,
			},
		});
		const etag = formatApiDocumentEtag(result.revision);
		response.setHeader('ETag', etag);
		return { deleted: true, revision: result.revision, etag };
	}
}

function findTag(tags: readonly ApiTagState[], name: string): ApiTagState {
	const tag = tags.find((item) => item.name === name.trim());
	if (tag === undefined)
		throw new ApplicationError('RESOURCE_NOT_FOUND', 'OpenAPI tag was not found after update.');
	return tag;
}
