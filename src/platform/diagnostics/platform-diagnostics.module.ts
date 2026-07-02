import { Module } from '@nestjs/common';

import { PlatformAuthModule } from '../auth/platform-auth.module';
import { DatabaseModule } from '../database/database.module';
import { FrontendModule } from '../frontend/frontend.module';
import { PersistenceModule } from '../persistence/persistence.module';
import { ReleaseModule } from '../release/release.module';
import { RuntimeModule } from '../runtime/runtime.module';
import { StorageModule } from '../storage/storage.module';

import { PlatformDiagnosticsService } from './platform-diagnostics.service';

/**
 * Composition root for platform diagnostics. Application feature modules import this module instead
 * of individual storage, persistence, release, auth, or runtime adapters.
 */
@Module({
	imports: [
		PlatformAuthModule,
		DatabaseModule,
		FrontendModule,
		PersistenceModule,
		ReleaseModule,
		RuntimeModule,
		StorageModule,
	],
	providers: [PlatformDiagnosticsService],
	exports: [PlatformDiagnosticsService],
})
export class PlatformDiagnosticsModule {}
