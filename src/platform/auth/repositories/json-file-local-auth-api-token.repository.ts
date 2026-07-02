import { Injectable } from '@nestjs/common';

import { JsonFileStoreService } from '@/platform/persistence/json-file-store.service';
import { parseJsonStoreCollectionKey } from '@/platform/persistence/types/json-store-collection-key.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { LocalAuthApiTokenRepository } from '../types/local-auth-repository.interface';
import type { LocalAuthApiTokenState } from '../types/local-auth-api-token-state.interface';

const collection = parseJsonStoreCollectionKey('auth-api-tokens');

/** Durable local-auth API token repository. Raw token values are never persisted. */
@Injectable()
export class JsonFileLocalAuthApiTokenRepository implements LocalAuthApiTokenRepository {
	constructor(private readonly store: JsonFileStoreService) {}

	async findById(apiTokenId: EntityId): Promise<LocalAuthApiTokenState | null> {
		const tokens = await this.store.readCollection<LocalAuthApiTokenState>(collection);
		return tokens.find((token) => token.id === apiTokenId) ?? null;
	}

	async findByTokenHash(tokenHash: string): Promise<LocalAuthApiTokenState | null> {
		const tokens = await this.store.readCollection<LocalAuthApiTokenState>(collection);
		return tokens.find((token) => token.tokenHash === tokenHash) ?? null;
	}

	async listByUserId(userId: EntityId): Promise<readonly LocalAuthApiTokenState[]> {
		const tokens = await this.store.readCollection<LocalAuthApiTokenState>(collection);
		return tokens
			.filter((token) => token.userId === userId)
			.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
	}

	async listActive(now: string): Promise<readonly LocalAuthApiTokenState[]> {
		const tokens = await this.store.readCollection<LocalAuthApiTokenState>(collection);
		return tokens.filter((token) => isApiTokenActive(token, now));
	}

	async countInactive(now: string): Promise<number> {
		const tokens = await this.store.readCollection<LocalAuthApiTokenState>(collection);
		return tokens.filter((token) => !isApiTokenActive(token, now)).length;
	}

	async save(apiToken: LocalAuthApiTokenState): Promise<void> {
		await this.store.mutateCollection<LocalAuthApiTokenState>(collection, (tokens) => {
			const withoutCurrent = tokens.filter(
				(existing) =>
					existing.id !== apiToken.id && existing.tokenHash !== apiToken.tokenHash,
			);
			return [...withoutCurrent, apiToken].sort((left, right) =>
				left.createdAt.localeCompare(right.createdAt),
			);
		});
	}

	async revokeByUserId(userId: EntityId, revokedAt: string): Promise<number> {
		let changedCount = 0;
		await this.store.mutateCollection<LocalAuthApiTokenState>(collection, (tokens) =>
			tokens.map((token) => {
				if (token.userId !== userId || token.revokedAt !== null) return token;
				changedCount += 1;
				return { ...token, revokedAt };
			}),
		);
		return changedCount;
	}

	async deleteInactive(now: string): Promise<number> {
		let deletedCount = 0;
		await this.store.mutateCollection<LocalAuthApiTokenState>(collection, (tokens) => {
			const active = tokens.filter((token) => isApiTokenActive(token, now));
			deletedCount = tokens.length - active.length;
			return active;
		});
		return deletedCount;
	}
}

function isApiTokenActive(token: LocalAuthApiTokenState, now: string): boolean {
	return token.revokedAt === null && (token.expiresAt === null || token.expiresAt > now);
}
