import { Module } from '@nestjs/common';

import { EnvModule } from '../config/env.module';
import { EnvService } from '../config/env.service';
import { AppLoggerService } from './app-logger.service';
import { APPLICATION_LOGGER } from './application-logger.token';
import { createPinoLogger } from './pino-logger.factory';
import { PINO_LOGGER } from './pino-logger.token';

/**
 * Platform logging module. It owns the concrete logger implementation and exports only the stable
 * application logger service so feature modules do not couple themselves to Pino internals.
 */
@Module({
	imports: [EnvModule],
	providers: [
		{
			provide: PINO_LOGGER,
			inject: [EnvService],
			useFactory: createPinoLogger,
		},
		AppLoggerService,
		{ provide: APPLICATION_LOGGER, useExisting: AppLoggerService },
	],
	exports: [APPLICATION_LOGGER, AppLoggerService],
})
export class LoggerModule {}
