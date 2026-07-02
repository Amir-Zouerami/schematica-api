import { Module } from '@nestjs/common';

import { EnvModule } from '../config/env.module';

import { ReleaseInfoService } from './release-info.service';

/**
 * Platform module for build/release metadata. Keeping this adapter isolated avoids hard-coding CI,
 * Docker, or binary packaging assumptions into diagnostics and feature modules.
 */
@Module({
	imports: [EnvModule],
	providers: [ReleaseInfoService],
	exports: [ReleaseInfoService],
})
export class ReleaseModule {}
