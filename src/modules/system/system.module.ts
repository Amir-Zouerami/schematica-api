import { Module } from '@nestjs/common';

import { EnvModule } from '@/platform/config/env.module';
import { ReleaseModule } from '@/platform/release/release.module';
import { RuntimeModule } from '@/platform/runtime/runtime.module';

import { SystemInfoService } from './application/system-info.service';
import { SystemController } from './presentation/system.controller';

@Module({
	imports: [EnvModule, ReleaseModule, RuntimeModule],
	controllers: [SystemController],
	providers: [SystemInfoService],
})
export class SystemModule {}
