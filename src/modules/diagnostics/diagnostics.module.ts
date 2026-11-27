import { Module } from '@nestjs/common';

import { PlatformDiagnosticsModule } from '@/platform/diagnostics/platform-diagnostics.module';
import { AdminModule } from '../admin/admin.module';
import { CollaborationModule } from '../collaboration/collaboration.module';

import { DiagnosticsController } from './diagnostics.controller';
import { DiagnosticsService } from './diagnostics.service';

@Module({
	imports: [AdminModule, PlatformDiagnosticsModule, CollaborationModule],
	controllers: [DiagnosticsController],
	providers: [DiagnosticsService],
})
export class DiagnosticsModule {}
