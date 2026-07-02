import { Module } from '@nestjs/common';

import { RuntimeInfoService } from './runtime-info.service';

/**
 * Platform module for sanitized process/runtime metadata. Keeping this as an adapter module avoids
 * sprinkling direct process global reads across diagnostics, health, and future release tooling.
 */
@Module({
	providers: [RuntimeInfoService],
	exports: [RuntimeInfoService],
})
export class RuntimeModule {}
