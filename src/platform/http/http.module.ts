import { MiddlewareConsumer, Module, type NestModule, RequestMethod } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';

import { PlatformAuthModule } from '../auth/platform-auth.module';
import { EnvModule } from '../config/env.module';
import { LoggerModule } from '../logger/logger.module';
import { AllExceptionsFilter } from './all-exceptions.filter';
import { ApiContractHeadersMiddleware } from './api-contract-headers.middleware';
import { AuthenticationGuard } from './authentication.guard';
import { RequestContextMiddleware } from './request-context.middleware';
import { RequestContextService } from './request-context.service';
import { RequestValidationPipe } from './request-validation.pipe';

/**
 * Platform HTTP module. It owns request correlation, authentication and exception translation so
 * controllers stay thin and inner layers remain independent from Nest/Express transport details.
 */
@Module({
	imports: [EnvModule, LoggerModule, PlatformAuthModule],
	providers: [
		RequestContextService,
		ApiContractHeadersMiddleware,
		RequestContextMiddleware,
		{
			provide: APP_PIPE,
			useClass: RequestValidationPipe,
		},
		{
			provide: APP_FILTER,
			useClass: AllExceptionsFilter,
		},
		{
			provide: APP_GUARD,
			useClass: AuthenticationGuard,
		},
	],
	exports: [RequestContextService],
})
export class HttpModule implements NestModule {
	configure(consumer: MiddlewareConsumer): void {
		consumer
			.apply(ApiContractHeadersMiddleware, RequestContextMiddleware)
			.forRoutes({ path: '*path', method: RequestMethod.ALL });
	}
}
