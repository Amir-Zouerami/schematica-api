import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface PublicAuthSession {
	readonly id: EntityId;
	readonly userId: EntityId;
	readonly createdAt: string;
	readonly expiresAt: string;
	readonly lastUsedAt: string;
	readonly revokedAt: string | null;
	readonly active: boolean;
}
