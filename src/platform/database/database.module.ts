import { Global, Module } from '@nestjs/common';

import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';
import { EnvModule } from '../config/env.module';

import { DatabasePlatformService } from './database-platform.service';
import { LocalTransactionManager } from './local-transaction-manager.service';

/**
 * Platform database module. It exposes stable application transaction contracts while concrete
 * database clients stay behind platform-owned persistence adapters.
 */
@Global()
@Module({
	imports: [EnvModule],
	providers: [
		DatabasePlatformService,
		LocalTransactionManager,
		{
			provide: TRANSACTION_MANAGER,
			useExisting: LocalTransactionManager,
		},
	],
	exports: [DatabasePlatformService, TRANSACTION_MANAGER],
})
export class DatabaseModule {}
