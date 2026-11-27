import type { Request, Response } from 'express';

import { All, Controller, Get, Inject, Param, ParseUUIDPipe, Req, Res } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import type { MockResponseState } from '../domain/types/mock-response-state.interface';

import { ListMockRoutesUseCase } from '../application/use-cases/list-mock-routes.use-case';
import { ResolveMockResponseUseCase } from '../application/use-cases/resolve-mock-response.use-case';
import { MockRouteListResponseDto } from './dto/mock-route-summary.dto';
import { toMockRouteListResponseDto } from './mappers/mock-route-response.mapper';
import { readMockRequestPath } from './support/mock-request-path';

/** Project-scoped local mock server derived from the active OpenAPI document. */
@ApiTags('API Mock')
@Controller('projects/:projectId')
export class ApiMockController {
	constructor(
		private readonly listRoutesUseCase: ListMockRoutesUseCase,
		private readonly resolveMockResponseUseCase: ResolveMockResponseUseCase,
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
	) {}

	@Get('mock/routes')
	@ApiOperation({ summary: 'List OpenAPI operations available through the local mock responder' })
	@ApiOkResponse({ type: MockRouteListResponseDto })
	async routes(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<MockRouteListResponseDto> {
		const routes = await this.listRoutesUseCase.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		return toMockRouteListResponseDto(routes);
	}

	@All('mock')
	@ApiOperation({ summary: 'Resolve a mock response for the OpenAPI root path' })
	async mockRoot(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Req() request: Request,
		@Res() response: Response,
	): Promise<void> {
		await this.respondWithMock(projectId, request, response);
	}

	@All('mock/*mockPath')
	@ApiOperation({ summary: 'Resolve a mock response for an OpenAPI path' })
	async mockPath(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Req() request: Request,
		@Res() response: Response,
	): Promise<void> {
		await this.respondWithMock(projectId, request, response);
	}

	private async respondWithMock(
		projectId: string,
		request: Request,
		response: Response,
	): Promise<void> {
		const mockResponse = await this.resolveMockResponseUseCase.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			method: request.method,
			requestPath: readMockRequestPath(request, projectId),
			query: normalizeQuery(request.query),
			headers: normalizeHeaders(request.headers),
		});

		writeMockResponse(response, request.method, mockResponse);
	}
}

function writeMockResponse(
	response: Response,
	method: string,
	mockResponse: MockResponseState,
): void {
	response.status(mockResponse.statusCode);
	response.type(mockResponse.mediaType);
	for (const [name, value] of Object.entries(mockResponse.headers)) {
		response.setHeader(name, value);
	}

	if (method.toUpperCase() === 'HEAD') {
		response.end();
		return;
	}

	if (typeof mockResponse.body === 'string') {
		response.send(mockResponse.body);
		return;
	}

	if (mockResponse.body === null) {
		response.end();
		return;
	}

	response.send(mockResponse.body);
}

function normalizeQuery(
	query: Request['query'],
): Readonly<Record<string, string | readonly string[] | undefined>> {
	const normalized: Record<string, string | readonly string[] | undefined> = {};
	for (const [key, value] of Object.entries(query)) {
		if (typeof value === 'string') normalized[key] = value;
		else if (Array.isArray(value))
			normalized[key] = value.filter((item): item is string => typeof item === 'string');
	}
	return normalized;
}

function normalizeHeaders(
	headers: Request['headers'],
): Readonly<Record<string, string | readonly string[] | undefined>> {
	const normalized: Record<string, string | readonly string[] | undefined> = {};
	for (const [key, value] of Object.entries(headers)) {
		if (typeof value === 'string' || Array.isArray(value)) normalized[key] = value;
	}
	return normalized;
}
