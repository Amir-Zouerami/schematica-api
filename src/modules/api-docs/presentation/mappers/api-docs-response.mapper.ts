import type {
	ApiDocsComponentDetailState,
	ApiDocsComponentGroupState,
	ApiDocsComponentIndexState,
	ApiDocsComponentSummaryState,
} from '@/modules/api-docs/domain/types/api-docs-component-state.interface';
import type { ApiDocsNavigationState } from '@/modules/api-docs/domain/types/api-docs-navigation-state.interface';
import type { ApiDocsOperationDetailState } from '@/modules/api-docs/domain/types/api-docs-operation-detail-state.interface';
import type { ApiDocsOperationSummaryState } from '@/modules/api-docs/domain/types/api-docs-operation-summary-state.interface';
import type { ApiDocsOverviewState } from '@/modules/api-docs/domain/types/api-docs-overview-state.interface';
import type {
	ApiDocsSchemaDetailState,
	ApiDocsSchemaSummaryState,
} from '@/modules/api-docs/domain/types/api-docs-schema-state.interface';
import type { ApiDocsSearchState } from '@/modules/api-docs/domain/types/api-docs-search-state.interface';
import type {
	ApiDocsWebhookDetailState,
	ApiDocsWebhookSummaryState,
} from '@/modules/api-docs/domain/types/api-docs-webhook-state.interface';

import type {
	ApiDocsComponentDetailResponseDto,
	ApiDocsComponentGroupResponseDto,
	ApiDocsComponentIndexResponseDto,
	ApiDocsComponentSummaryResponseDto,
} from '../dto/api-docs-component-response.dto';
import type { ApiDocsNavigationResponseDto } from '../dto/api-docs-navigation-response.dto';
import type { ApiDocsOperationDetailResponseDto } from '../dto/api-docs-operation-detail-response.dto';
import type { ApiDocsOperationSummaryResponseDto } from '../dto/api-docs-operation-summary-response.dto';
import type { ApiDocsOverviewResponseDto } from '../dto/api-docs-overview-response.dto';
import type {
	ApiDocsSchemaDetailResponseDto,
	ApiDocsSchemaListResponseDto,
	ApiDocsSchemaSummaryResponseDto,
} from '../dto/api-docs-schema-response.dto';
import type { ApiDocsSearchResponseDto } from '../dto/api-docs-search-response.dto';
import type {
	ApiDocsWebhookDetailResponseDto,
	ApiDocsWebhookListResponseDto,
	ApiDocsWebhookSummaryResponseDto,
} from '../dto/api-docs-webhook-response.dto';

/** Maps domain docs overview state to the HTTP response DTO. */
export function toApiDocsOverviewResponseDto(
	state: ApiDocsOverviewState,
): ApiDocsOverviewResponseDto {
	return {
		title: state.title,
		version: state.version,
		description: state.description,
		openapiVersion: state.openapiVersion,
		servers: state.servers,
		groups: state.groups.map((group) => ({
			name: group.name,
			description: group.description,
			operations: group.operations.map(toOperationSummaryResponseDto),
		})),
		schemas: state.schemas.map(toSchemaSummaryResponseDto),
		operationCount: state.operationCount,
		schemaCount: state.schemaCount,
		webhookCount: state.webhookCount,
		componentGroups: state.componentGroups.map(toComponentGroupResponseDto),
		componentCount: state.componentCount,
	};
}

/** Maps grouped navigation state to its HTTP response DTO. */
export function toApiDocsNavigationResponseDto(
	state: ApiDocsNavigationState,
): ApiDocsNavigationResponseDto {
	return {
		groups: state.groups.map((group) => ({
			name: group.name,
			description: group.description,
			operations: group.operations.map(toOperationSummaryResponseDto),
		})),
		operationCount: state.operationCount,
	};
}

/** Maps operation detail state to its HTTP response DTO. */
export function toApiDocsOperationDetailResponseDto(
	state: ApiDocsOperationDetailState,
): ApiDocsOperationDetailResponseDto {
	return {
		...toOperationSummaryResponseDto(state),
		parameters: state.parameters,
		requestBody: state.requestBody,
		callbackNames: state.callbackNames,
		responses: state.responses,
		security: state.security,
		servers: state.servers,
		rawOperation: state.rawOperation,
	};
}

/** Maps schema summaries to the list wrapper expected by HTTP clients. */
export function toApiDocsSchemaListResponseDto(
	schemas: readonly ApiDocsSchemaSummaryState[],
): ApiDocsSchemaListResponseDto {
	return { schemas: schemas.map(toSchemaSummaryResponseDto) };
}

/** Maps one schema detail to its HTTP response DTO. */
export function toApiDocsSchemaDetailResponseDto(
	state: ApiDocsSchemaDetailState,
): ApiDocsSchemaDetailResponseDto {
	return {
		...toSchemaSummaryResponseDto(state),
		referencedByOperations: state.referencedByOperations,
		rawSchema: state.rawSchema,
	};
}

/** Maps docs search state to its HTTP response DTO. */
export function toApiDocsSearchResponseDto(state: ApiDocsSearchState): ApiDocsSearchResponseDto {
	return {
		query: state.query,
		results: state.results.map((result) => ({
			kind: result.kind,
			label: result.label,
			matchedFields: result.matchedFields,
			score: result.score,
			path: result.path,
			method: result.method,
			schemaName: result.schemaName,
			componentKind: result.componentKind,
			componentName: result.componentName,
			webhookName: result.webhookName,
		})),
	};
}

/** Maps component index state to HTTP response DTO. */
export function toApiDocsComponentIndexResponseDto(
	state: ApiDocsComponentIndexState,
): ApiDocsComponentIndexResponseDto {
	return {
		groups: state.groups.map(toComponentGroupResponseDto),
		totalCount: state.totalCount,
	};
}

/** Maps one component group state to its HTTP response DTO. */
export function toApiDocsComponentGroupResponseDto(
	state: ApiDocsComponentGroupState,
): ApiDocsComponentGroupResponseDto {
	return toComponentGroupResponseDto(state);
}

/** Maps one component detail state to its HTTP response DTO. */
export function toApiDocsComponentDetailResponseDto(
	state: ApiDocsComponentDetailState,
): ApiDocsComponentDetailResponseDto {
	return {
		...toComponentSummaryResponseDto(state),
		referencedByOperations: state.referencedByOperations,
		rawComponent: state.rawComponent,
	};
}

/** Maps webhook index state to its HTTP response DTO. */
export function toApiDocsWebhookListResponseDto(
	webhooks: readonly ApiDocsWebhookSummaryState[],
): ApiDocsWebhookListResponseDto {
	return { webhooks: webhooks.map(toWebhookSummaryResponseDto) };
}

/** Maps one webhook detail state to its HTTP response DTO. */
export function toApiDocsWebhookDetailResponseDto(
	state: ApiDocsWebhookDetailState,
): ApiDocsWebhookDetailResponseDto {
	return {
		...toWebhookSummaryResponseDto(state),
		operations: state.operations.map((operation) => ({
			method: operation.method,
			operationId: operation.operationId,
			summary: operation.summary,
			description: operation.description,
			tags: operation.tags,
			deprecated: operation.deprecated,
		})),
		rawWebhook: state.rawWebhook,
	};
}

function toComponentGroupResponseDto(
	state: ApiDocsComponentGroupState,
): ApiDocsComponentGroupResponseDto {
	return {
		kind: state.kind,
		count: state.count,
		items: state.items.map(toComponentSummaryResponseDto),
	};
}

function toComponentSummaryResponseDto(
	state: ApiDocsComponentSummaryState,
): ApiDocsComponentSummaryResponseDto {
	return {
		kind: state.kind,
		name: state.name,
		title: state.title,
		description: state.description,
		type: state.type,
		referencedByOperationCount: state.referencedByOperationCount,
	};
}

function toWebhookSummaryResponseDto(
	state: ApiDocsWebhookSummaryState,
): ApiDocsWebhookSummaryResponseDto {
	return {
		name: state.name,
		summary: state.summary,
		description: state.description,
		methods: state.methods,
		operationCount: state.operationCount,
	};
}

function toOperationSummaryResponseDto(
	state: ApiDocsOperationSummaryState,
): ApiDocsOperationSummaryResponseDto {
	return {
		path: state.path,
		method: state.method,
		operationId: state.operationId,
		summary: state.summary,
		description: state.description,
		tags: state.tags,
		deprecated: state.deprecated,
	};
}

function toSchemaSummaryResponseDto(
	state: ApiDocsSchemaSummaryState,
): ApiDocsSchemaSummaryResponseDto {
	return {
		name: state.name,
		type: state.type,
		title: state.title,
		description: state.description,
		propertyCount: state.propertyCount,
		requiredCount: state.requiredCount,
		referencedByOperationCount: state.referencedByOperationCount,
	};
}
