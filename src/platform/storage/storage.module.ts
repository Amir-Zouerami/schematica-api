import { Global, Module } from '@nestjs/common';

import { EnvModule } from '../config/env.module';

import { LocalFileObjectStorageService } from './local/local-file-object-storage.service';
import { OBJECT_STORAGE } from './object-storage.port';
import { STORAGE_DIAGNOSTICS } from './storage-diagnostics.port';

/**
 * Platform storage module. It currently binds object storage to the local filesystem but exposes a
 * stable port so uploads/import artifacts can later use S3-compatible storage without feature churn.
 */
@Global()
@Module({
	imports: [EnvModule],
	providers: [
		LocalFileObjectStorageService,
		{
			provide: OBJECT_STORAGE,
			useExisting: LocalFileObjectStorageService,
		},
		{
			provide: STORAGE_DIAGNOSTICS,
			useExisting: LocalFileObjectStorageService,
		},
	],
	exports: [OBJECT_STORAGE, STORAGE_DIAGNOSTICS],
})
export class StorageModule {}
