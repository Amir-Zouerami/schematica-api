import { Global, Module } from '@nestjs/common';

import { EnvModule } from '../config/env.module';
import { JsonFileStoreService } from './json-file-store.service';
import { PERSISTENCE_DIAGNOSTICS } from './persistence-diagnostics.port';

/**
 * Durable persistence module. Feature repositories use collection adapters behind ports; the
 * active backend is selected from DATABASE_PROVIDER without leaking database clients upward.
 */
@Global()
@Module({
	imports: [EnvModule],
	providers: [
		JsonFileStoreService,
		{
			provide: PERSISTENCE_DIAGNOSTICS,
			useExisting: JsonFileStoreService,
		},
	],
	exports: [JsonFileStoreService, PERSISTENCE_DIAGNOSTICS],
})
export class PersistenceModule {}
