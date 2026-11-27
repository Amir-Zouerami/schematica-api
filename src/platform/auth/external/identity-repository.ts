import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface IdentityRepository {
	findUserId(provider: string, subject: string): Promise<EntityId | null>;
	link(provider: string, subject: string, userId: EntityId, at: string): Promise<void>;
}

export const IDENTITY_REPOSITORY = Symbol('IDENTITY_REPOSITORY');
