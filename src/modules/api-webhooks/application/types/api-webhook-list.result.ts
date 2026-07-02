import type { ApiWebhookState } from '@/modules/api-webhooks/domain/types/api-webhook-state.interface';

export interface ApiWebhookListResult {
	readonly revision: number;
	readonly webhooks: readonly ApiWebhookState[];
}
