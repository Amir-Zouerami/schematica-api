import { Module } from '@nestjs/common';

import { EnvModule } from '@/platform/config/env.module';
import { EnvService } from '@/platform/config/env.service';
import { ReleaseInfoService } from '@/platform/release/release-info.service';
import { ReleaseModule } from '@/platform/release/release.module';
import { RuntimeInfoService } from '@/platform/runtime/runtime-info.service';
import { RuntimeModule } from '@/platform/runtime/runtime.module';

import { SystemInfoService } from './application/system-info.service';
import {
	RELEASE_INFO_PROVIDER,
	RUNTIME_INFO_PROVIDER,
	SYSTEM_SETTINGS,
} from './application/tokens/system.tokens';
import { SystemController } from './presentation/system.controller';

@Module({
	imports: [EnvModule, ReleaseModule, RuntimeModule],
	controllers: [SystemController],
	providers: [
		SystemInfoService,
		{ provide: SYSTEM_SETTINGS, useExisting: EnvService },
		{ provide: RELEASE_INFO_PROVIDER, useExisting: ReleaseInfoService },
		{ provide: RUNTIME_INFO_PROVIDER, useExisting: RuntimeInfoService },
	],
})
export class SystemModule {}
