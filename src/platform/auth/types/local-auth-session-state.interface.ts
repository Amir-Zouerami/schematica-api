import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface LocalAuthSessionState {
	readonly id: EntityId;
	readonly userId: EntityId;
	readonly tokenHash: string;
	readonly createdAt: string;
	readonly expiresAt: string;
	readonly lastUsedAt: string;
	readonly revokedAt: string | null;
}
