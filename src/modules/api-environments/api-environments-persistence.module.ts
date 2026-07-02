import { Module } from '@nestjs/common';

import { API_ENVIRONMENT_REPOSITORY } from './application/tokens/api-environments.tokens';
import { JsonFileApiEnvironmentRepository } from './infrastructure/repositories/json-file-api-environment.repository';

/**
 * Persistence-only composition for project environments. Feature modules that need environment data
 * import this module instead of the route module, which keeps editor/export/workspace features from
 * forming route-level dependency cycles.
 */
@Module({
	providers: [
		{
			provide: API_ENVIRONMENT_REPOSITORY,
			useClass: JsonFileApiEnvironmentRepository,
		},
	],
	exports: [API_ENVIRONMENT_REPOSITORY],
})
export class ApiEnvironmentsPersistenceModule {}
