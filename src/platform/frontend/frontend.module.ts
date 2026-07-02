import { Module } from '@nestjs/common';

import { EnvModule } from '../config/env.module';

import { FrontendAssetsService } from './frontend-assets.service';

@Module({
	imports: [EnvModule],
	providers: [FrontendAssetsService],
	exports: [FrontendAssetsService],
})
export class FrontendModule {}
