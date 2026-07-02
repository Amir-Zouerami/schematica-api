import type { ApiWebhookState } from '@/modules/api-webhooks/domain/types/api-webhook-state.interface';

export interface ApiWebhookWriteResult {
	readonly revision: number;
	readonly webhook: ApiWebhookState;
}
