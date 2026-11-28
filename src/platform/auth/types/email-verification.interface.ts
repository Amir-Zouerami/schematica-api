import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Proving an address by a link sent to it. */
export interface EmailVerification {
	/** False without a mail server; an administrator confirms addresses then. */
	readonly canSend: boolean;
	/** Sends a fresh link. Does nothing for an address already confirmed. */
	sendLink(userId: EntityId): Promise<void>;
	confirm(token: string): Promise<void>;
}
