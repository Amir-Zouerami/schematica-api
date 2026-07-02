import { Global, Module } from '@nestjs/common';

import { EnvService } from './env.service';

/**
 * Global configuration module. It exports a typed environment facade so downstream modules do not
 * need to know how environment variables are parsed or validated.
 */
@Global()
@Module({
	providers: [EnvService],
	exports: [EnvService],
})
export class EnvModule {}
