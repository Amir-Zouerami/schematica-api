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
	Res,
} from '@nestjs/common';
import { ApiHeader, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import {
	formatApiDocumentEtag,
	parseApiDocumentIfMatchHeader,
} from '@/modules/api-documents/application/support/api-document-etag';
import { CurrentActorService } from '@/platform/identity/current-actor.service';
import { parseEntityId } from '@/shared/domain/entity-id';

import { DeleteApiComponentExampleUseCase } from '../application/use-cases/delete-api-component-example.use-case';
import { GetApiComponentExampleUseCase } from '../application/use-cases/get-api-component-example.use-case';
import { ListApiComponentExamplesUseCase } from '../application/use-cases/list-api-component-examples.use-case';
import { UpsertApiComponentExampleUseCase } from '../application/use-cases/upsert-api-component-example.use-case';
import { ApiComponentExampleListResponseDto } from './dto/api-component-example-list-response.dto';
import { ApiComponentExampleReadResponseDto } from './dto/api-component-example-read-response.dto';
import { ApiComponentExampleWriteResponseDto } from './dto/api-component-example-write-response.dto';
import { DeleteApiComponentExampleResponseDto } from './dto/delete-api-component-example-response.dto';
import { UpsertApiComponentExampleDto } from './dto/upsert-api-component-example.dto';
import {
	toApiComponentExampleListResponseDto,
	toApiComponentExampleReadResponseDto,
	toApiComponentExampleWriteResponseDto,
	toDeleteApiComponentExampleResponseDto,
} from './mappers/api-component-example-response.mapper';

const ifMatchHeaderDescription =
	'ETag returned by an active document or component example read endpoint.';

/** HTTP adapter for reusable OpenAPI `components.examples`. */
@ApiTags('API Components')
@Controller('projects/:projectId/api-document/components/examples')
export class ApiComponentExamplesController {
	constructor(
		private readonly currentActor: CurrentActorService,
		private readonly listExamples: ListApiComponentExamplesUseCase,
		private readonly getExample: GetApiComponentExampleUseCase,
		private readonly upsertExample: UpsertApiComponentExampleUseCase,
		private readonly deleteExample: DeleteApiComponentExampleUseCase,
	) {}

	@Get()
	@ApiOperation({ summary: 'List reusable OpenAPI component examples' })
	@ApiOkResponse({ type: ApiComponentExampleListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiComponentExampleListResponseDto> {
		const result = await this.listExamples.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiComponentExampleListResponseDto(result);
	}

	@Get(':exampleName')
	@ApiOperation({ summary: 'Read one reusable OpenAPI component example' })
	@ApiOkResponse({ type: ApiComponentExampleReadResponseDto })
	async read(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('exampleName') exampleName: string,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiComponentExampleReadResponseDto> {
		const result = await this.getExample.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			name: exampleName,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiComponentExampleReadResponseDto(result);
	}

	@Put(':exampleName')
	@ApiOperation({ summary: 'Create or replace one reusable OpenAPI component example' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: ApiComponentExampleWriteResponseDto })
	async upsert(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('exampleName') exampleName: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: UpsertApiComponentExampleDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<ApiComponentExampleWriteResponseDto> {
		const result = await this.upsertExample.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			name: exampleName,
			...(body.summary !== undefined ? { summary: body.summary } : {}),
			...(body.description !== undefined ? { description: body.description } : {}),
			...(body.value !== undefined ? { value: body.value } : {}),
			...(body.externalValue !== undefined ? { externalValue: body.externalValue } : {}),
			...(body.rawExample !== undefined ? { rawExample: body.rawExample } : {}),
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toApiComponentExampleWriteResponseDto(result);
	}

	@Delete(':exampleName')
	@ApiOperation({ summary: 'Delete one reusable OpenAPI component example' })
	@ApiHeader({ name: 'If-Match', required: true, description: ifMatchHeaderDescription })
	@ApiOkResponse({ type: DeleteApiComponentExampleResponseDto })
	async delete(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('exampleName') exampleName: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Res({ passthrough: true }) response: Response,
	): Promise<DeleteApiComponentExampleResponseDto> {
		const result = await this.deleteExample.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			expectedRevision: parseApiDocumentIfMatchHeader(ifMatch),
			name: exampleName,
		});
		response.setHeader('ETag', formatApiDocumentEtag(result.revision));
		return toDeleteApiComponentExampleResponseDto(result);
	}
}
