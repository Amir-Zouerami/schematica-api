import { Inject, Injectable } from '@nestjs/common';

import type { ObjectStorage } from '@/platform/storage/object-storage.port';
import type { Clock } from '@/shared/application/types/clock.interface';
import type {
	ProfilePicture,
	ProfilePictures,
} from '@/shared/application/types/profile-pictures.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { OBJECT_STORAGE } from '@/platform/storage/object-storage.port';
import { parseStorageObjectKey } from '@/platform/storage/types/storage-object-key.type';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { LocalAuthUserRepository } from './types/local-auth-repository.interface';

import { detectImageType } from './detect-image-type';
import { LOCAL_AUTH_USER_REPOSITORY } from './tokens';

const maximumBytes = 5 * 1024 * 1024;

@Injectable()
export class ProfilePictureService implements ProfilePictures {
	constructor(
		@Inject(LOCAL_AUTH_USER_REPOSITORY)
		private readonly users: LocalAuthUserRepository,
		@Inject(OBJECT_STORAGE)
		private readonly storage: ObjectStorage,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
	) {}

	async set(userId: EntityId, content: Buffer): Promise<void> {
		if (content.length === 0 || content.length > maximumBytes) {
			throw new ApplicationError('VALIDATION_FAILED', 'A picture is at most 5 MB.');
		}
		// What the bytes are decides, whatever the upload claims to be.
		const contentType = detectImageType(content);
		if (contentType === null) {
			throw new ApplicationError('VALIDATION_FAILED', 'Use a JPG, PNG or GIF image.');
		}
		if ((await this.users.findById(userId)) === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'User was not found.');
		}

		const key = parseStorageObjectKey(`pictures/${userId}`);
		await this.storage.putObject({ key, content, contentType });
		// The account is read again under the write lock: saving an earlier copy of it could undo a
		// deactivation or a password reset that happened while the file was being stored.
		await this.transactions.withTransaction(
			async () => {
				const user = await this.users.findById(userId);
				if (user === null) return;
				await this.users.save({
					...user,
					pictureKey: key,
					pictureType: contentType,
					updatedAt: this.clock.now().toISOString(),
				});
			},
			{ label: 'auth.set_picture' },
		);
	}

	async get(userId: EntityId): Promise<ProfilePicture | null> {
		const user = await this.users.findById(userId);
		if (user?.pictureKey === undefined) return null;
		const key = parseStorageObjectKey(user.pictureKey);
		// A database restored without its uploads names files that are not there.
		if ((await this.storage.statObject(key)) === null) return null;
		const content = await this.storage.getObject(key);
		// Read from the bytes, so two uploads at once cannot leave one image typed as the other.
		const contentType = detectImageType(content);
		return contentType === null ? null : { contentType, content };
	}
}
