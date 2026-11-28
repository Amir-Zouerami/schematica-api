import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** The addresses people have shown to be theirs, which is what an invitation may be sent to. */
export interface ProvenEmailAddresses {
	/** Null while the person's address is unconfirmed. */
	findProvenAddress(userId: EntityId): Promise<string | null>;
}
