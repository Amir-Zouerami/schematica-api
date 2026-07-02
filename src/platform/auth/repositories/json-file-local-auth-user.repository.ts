import { Injectable } from '@nestjs/common';

import { JsonFileStoreService } from '@/platform/persistence/json-file-store.service';
import { parseJsonStoreCollectionKey } from '@/platform/persistence/types/json-store-collection-key.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { LocalAuthUserRepository } from '../types/local-auth-repository.interface';
import type { LocalAuthUserState } from '../types/local-auth-user-state.interface';

const collection = parseJsonStoreCollectionKey('auth-users');

/** Durable local-auth user repository backed by the platform JSON store. */
@Injectable()
export class JsonFileLocalAuthUserRepository implements LocalAuthUserRepository {
	constructor(private readonly store: JsonFileStoreService) {}

	async findById(userId: EntityId): Promise<LocalAuthUserState | null> {
		const users = await this.store.readCollection<LocalAuthUserState>(collection);
		return users.find((user) => user.id === userId) ?? null;
	}

	async findByEmail(email: string): Promise<LocalAuthUserState | null> {
		const normalized = normalizeEmail(email);
		const users = await this.store.readCollection<LocalAuthUserState>(collection);
		return users.find((user) => user.email === normalized) ?? null;
	}

	async list(): Promise<readonly LocalAuthUserState[]> {
		return this.store.readCollection<LocalAuthUserState>(collection);
	}

	async save(user: LocalAuthUserState): Promise<void> {
		await this.store.mutateCollection<LocalAuthUserState>(collection, (users) => {
			const duplicateEmail = users.find(
				(existing) => existing.id !== user.id && existing.email === user.email,
			);
			if (duplicateEmail !== undefined) {
				throw new Error(`Local auth user email already exists: ${user.email}.`);
			}

			const withoutCurrent = users.filter((existing) => existing.id !== user.id);
			return [...withoutCurrent, user].sort((left, right) =>
				left.createdAt.localeCompare(right.createdAt),
			);
		});
	}
}

function normalizeEmail(email: string): string {
	return email.trim().toLowerCase();
}
