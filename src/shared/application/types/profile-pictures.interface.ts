import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface ProfilePicture {
	readonly contentType: string;
	readonly content: Buffer;
}

export interface ProfilePictures {
	set(userId: EntityId, content: Buffer): Promise<void>;
	get(userId: EntityId): Promise<ProfilePicture | null>;
}
