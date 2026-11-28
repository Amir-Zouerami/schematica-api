import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** One confirmation link outstanding for an account. */
export interface PendingEmailVerification {
	readonly userId: EntityId;
	readonly tokenHash: string;
	readonly expiresAt: string;
}

export interface EmailVerificationRepository {
	/** Replaces any earlier link for the same account. */
	save(pending: PendingEmailVerification): Promise<void>;
	findByTokenHash(tokenHash: string): Promise<PendingEmailVerification | null>;
	deleteByUserId(userId: EntityId): Promise<void>;
}
