import { Controller, Get, Inject, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { GetApiDocsComponentUseCase } from '../application/use-cases/get-api-docs-component.use-case';
import { GetApiDocsNavigationUseCase } from '../application/use-cases/get-api-docs-navigation.use-case';
import { GetApiDocsOperationUseCase } from '../application/use-cases/get-api-docs-operation.use-case';
import { GetApiDocsOverviewUseCase } from '../application/use-cases/get-api-docs-overview.use-case';
import { GetApiDocsSchemaUseCase } from '../application/use-cases/get-api-docs-schema.use-case';
import { GetApiDocsWebhookUseCase } from '../application/use-cases/get-api-docs-webhook.use-case';
import { ListApiDocsComponentsByKindUseCase } from '../application/use-cases/list-api-docs-components-by-kind.use-case';
import { ListApiDocsComponentsUseCase } from '../application/use-cases/list-api-docs-components.use-case';
import { ListApiDocsSchemasUseCase } from '../application/use-cases/list-api-docs-schemas.use-case';
import { ListApiDocsWebhooksUseCase } from '../application/use-cases/list-api-docs-webhooks.use-case';
import { SearchApiDocsUseCase } from '../application/use-cases/search-api-docs.use-case';
import { parseApiDocsComponentKind } from './dto/api-docs-component-kind-param';
import { ApiDocsComponentNameQueryDto } from './dto/api-docs-component-name-query.dto';
import {
	ApiDocsComponentDetailResponseDto,
	ApiDocsComponentGroupWrapperResponseDto,
	ApiDocsComponentIndexResponseDto,
} from './dto/api-docs-component-response.dto';
import { ApiDocsNavigationResponseDto } from './dto/api-docs-navigation-response.dto';
import { ApiDocsOperationDetailResponseDto } from './dto/api-docs-operation-detail-response.dto';
import { parseApiDocsMethod } from './dto/api-docs-operation-method-param';
import { ApiDocsOperationPathQueryDto } from './dto/api-docs-operation-path-query.dto';
import { ApiDocsOverviewResponseDto } from './dto/api-docs-overview-response.dto';
import { ApiDocsSchemaNameQueryDto } from './dto/api-docs-schema-name-query.dto';
import {
	ApiDocsSchemaDetailResponseDto,
	ApiDocsSchemaListResponseDto,
} from './dto/api-docs-schema-response.dto';
import { ApiDocsSearchQueryDto } from './dto/api-docs-search-query.dto';
import { ApiDocsSearchResponseDto } from './dto/api-docs-search-response.dto';
import { ApiDocsWebhookNameQueryDto } from './dto/api-docs-webhook-name-query.dto';
import {
	ApiDocsWebhookDetailResponseDto,
	ApiDocsWebhookListResponseDto,
} from './dto/api-docs-webhook-response.dto';
import {
	toApiDocsComponentDetailResponseDto,
	toApiDocsComponentGroupResponseDto,
	toApiDocsComponentIndexResponseDto,
	toApiDocsNavigationResponseDto,
	toApiDocsOperationDetailResponseDto,
	toApiDocsOverviewResponseDto,
	toApiDocsSchemaDetailResponseDto,
	toApiDocsSchemaListResponseDto,
	toApiDocsSearchResponseDto,
	toApiDocsWebhookDetailResponseDto,
	toApiDocsWebhookListResponseDto,
} from './mappers/api-docs-response.mapper';

/** Read-only documentation viewer API derived from the active OpenAPI document. */
@ApiTags('API Docs')
@Controller('projects/:projectId/docs')
export class ApiDocsController {
	constructor(
		private readonly getOverview: GetApiDocsOverviewUseCase,
		private readonly getNavigation: GetApiDocsNavigationUseCase,
		private readonly getOperation: GetApiDocsOperationUseCase,
		private readonly listSchemas: ListApiDocsSchemasUseCase,
		private readonly getSchema: GetApiDocsSchemaUseCase,
		private readonly listComponents: ListApiDocsComponentsUseCase,
		private readonly listComponentsByKind: ListApiDocsComponentsByKindUseCase,
		private readonly getComponent: GetApiDocsComponentUseCase,
		private readonly listWebhooks: ListApiDocsWebhooksUseCase,
		private readonly getWebhook: GetApiDocsWebhookUseCase,
		private readonly searchDocs: SearchApiDocsUseCase,
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
	) {}

	@Get()
	@ApiOperation({ summary: 'Read the complete API docs overview model' })
	@ApiOkResponse({ type: ApiDocsOverviewResponseDto })
	async overview(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<ApiDocsOverviewResponseDto> {
		const result = await this.getOverview.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		return toApiDocsOverviewResponseDto(result);
	}

	@Get('navigation')
	@ApiOperation({ summary: 'Read grouped operation navigation for the API docs viewer' })
	@ApiOkResponse({ type: ApiDocsNavigationResponseDto })
	async navigation(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<ApiDocsNavigationResponseDto> {
		const result = await this.getNavigation.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		return toApiDocsNavigationResponseDto(result);
	}

	@Get('operations/:method')
	@ApiOperation({ summary: 'Read one operation detail for the API docs viewer' })
	@ApiOkResponse({ type: ApiDocsOperationDetailResponseDto })
	async operation(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('method') method: string,
		@Query() query: ApiDocsOperationPathQueryDto,
	): Promise<ApiDocsOperationDetailResponseDto> {
		const result = await this.getOperation.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			path: query.path,
			method: parseApiDocsMethod(method),
		});
		return toApiDocsOperationDetailResponseDto(result);
	}

	@Get('schemas')
	@ApiOperation({ summary: 'Read reusable schema index for the API docs viewer' })
	@ApiOkResponse({ type: ApiDocsSchemaListResponseDto })
	async schemas(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<ApiDocsSchemaListResponseDto> {
		const result = await this.listSchemas.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		return toApiDocsSchemaListResponseDto(result);
	}

	@Get('schemas/detail')
	@ApiOperation({ summary: 'Read one reusable schema detail for the API docs viewer' })
	@ApiOkResponse({ type: ApiDocsSchemaDetailResponseDto })
	async schema(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Query() query: ApiDocsSchemaNameQueryDto,
	): Promise<ApiDocsSchemaDetailResponseDto> {
		const result = await this.getSchema.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			name: query.name,
		});
		return toApiDocsSchemaDetailResponseDto(result);
	}

	@Get('components')
	@ApiOperation({ summary: 'Read reusable OpenAPI component index for the API docs viewer' })
	@ApiOkResponse({ type: ApiDocsComponentIndexResponseDto })
	async components(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<ApiDocsComponentIndexResponseDto> {
		const result = await this.listComponents.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		return toApiDocsComponentIndexResponseDto(result);
	}

	@Get('components/:componentKind')
	@ApiOperation({
		summary: 'Read one reusable OpenAPI component section for the API docs viewer',
	})
	@ApiOkResponse({ type: ApiDocsComponentGroupWrapperResponseDto })
	async componentsByKind(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('componentKind') componentKind: string,
	): Promise<ApiDocsComponentGroupWrapperResponseDto> {
		const result = await this.listComponentsByKind.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			kind: parseApiDocsComponentKind(componentKind),
		});
		return { group: toApiDocsComponentGroupResponseDto(result) };
	}

	@Get('components/:componentKind/detail')
	@ApiOperation({ summary: 'Read one reusable OpenAPI component detail for the API docs viewer' })
	@ApiOkResponse({ type: ApiDocsComponentDetailResponseDto })
	async component(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('componentKind') componentKind: string,
		@Query() query: ApiDocsComponentNameQueryDto,
	): Promise<ApiDocsComponentDetailResponseDto> {
		const result = await this.getComponent.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			kind: parseApiDocsComponentKind(componentKind),
			name: query.name,
		});
		return toApiDocsComponentDetailResponseDto(result);
	}

	@Get('webhooks')
	@ApiOperation({ summary: 'Read top-level OpenAPI 3.1 webhook index for the API docs viewer' })
	@ApiOkResponse({ type: ApiDocsWebhookListResponseDto })
	async webhooks(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
	): Promise<ApiDocsWebhookListResponseDto> {
		const result = await this.listWebhooks.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
		});
		return toApiDocsWebhookListResponseDto(result);
	}

	@Get('webhooks/detail')
	@ApiOperation({
		summary: 'Read one top-level OpenAPI 3.1 webhook detail for the API docs viewer',
	})
	@ApiOkResponse({ type: ApiDocsWebhookDetailResponseDto })
	async webhook(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Query() query: ApiDocsWebhookNameQueryDto,
	): Promise<ApiDocsWebhookDetailResponseDto> {
		const result = await this.getWebhook.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			name: query.name,
		});
		return toApiDocsWebhookDetailResponseDto(result);
	}

	@Get('search')
	@ApiOperation({
		summary:
			'Search operations, tags, components, webhooks, and schemas in the API docs viewer',
	})
	@ApiOkResponse({ type: ApiDocsSearchResponseDto })
	async search(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Query() query: ApiDocsSearchQueryDto,
	): Promise<ApiDocsSearchResponseDto> {
		const result = await this.searchDocs.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			query: query.query,
			limit: query.limit ?? 20,
		});
		return toApiDocsSearchResponseDto(result);
	}
}
