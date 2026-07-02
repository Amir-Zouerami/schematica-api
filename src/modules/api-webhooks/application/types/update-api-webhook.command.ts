import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiWebhookWriteInput } from '@/modules/api-webhooks/domain/types/api-webhook-write.input';

export interface UpdateApiWebhookCommand extends ApiWebhookWriteInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly name: string;
}
