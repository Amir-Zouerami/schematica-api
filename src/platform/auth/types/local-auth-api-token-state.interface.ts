import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface LocalAuthApiTokenState {
	readonly id: EntityId;
	readonly userId: EntityId;
	readonly name: string;
	readonly tokenHash: string;
	readonly createdAt: string;
	readonly expiresAt: string | null;
	readonly lastUsedAt: string | null;
	readonly revokedAt: string | null;
}
