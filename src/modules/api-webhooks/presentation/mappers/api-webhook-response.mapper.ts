import type { ApiWebhookDetailResult } from '@/modules/api-webhooks/application/types/api-webhook-detail.result';
import type { ApiWebhookListResult } from '@/modules/api-webhooks/application/types/api-webhook-list.result';
import type { ApiWebhookWriteResult } from '@/modules/api-webhooks/application/types/api-webhook-write.result';
import type { DeleteApiWebhookResult } from '@/modules/api-webhooks/application/types/delete-api-webhook.result';
import type { ApiWebhookState } from '@/modules/api-webhooks/domain/types/api-webhook-state.interface';

import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';

import type { ApiWebhookDetailResponseDto } from '../dto/api-webhook-detail-response.dto';
import type { ApiWebhookListResponseDto } from '../dto/api-webhook-list-response.dto';
import type { ApiWebhookResponseDto } from '../dto/api-webhook-response.dto';
import type { ApiWebhookWriteResponseDto } from '../dto/api-webhook-write-response.dto';
import type { DeleteApiWebhookResponseDto } from '../dto/delete-api-webhook-response.dto';

export function toApiWebhookResponseDto(webhook: ApiWebhookState): ApiWebhookResponseDto {
	return {
		name: webhook.name,
		summary: webhook.summary,
		description: webhook.description,
		operationMethods: [...webhook.operationMethods],
		parameterCount: webhook.parameterCount,
		serverCount: webhook.serverCount,
		parameters: webhook.parameters.map((parameter) => ({ ...parameter })),
		servers: webhook.servers.map((server) => ({ ...server })),
		rawWebhook: webhook.rawWebhook,
	};
}

export function toApiWebhookListResponseDto(
	result: ApiWebhookListResult,
): ApiWebhookListResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		webhooks: result.webhooks.map(toApiWebhookResponseDto),
	};
}

export function toApiWebhookDetailResponseDto(
	result: ApiWebhookDetailResult,
): ApiWebhookDetailResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		webhook: toApiWebhookResponseDto(result.webhook),
	};
}

export function toApiWebhookWriteResponseDto(
	result: ApiWebhookWriteResult,
): ApiWebhookWriteResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		webhook: toApiWebhookResponseDto(result.webhook),
	};
}

export function toDeleteApiWebhookResponseDto(
	result: DeleteApiWebhookResult,
): DeleteApiWebhookResponseDto {
	return {
		deleted: result.deleted,
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}
