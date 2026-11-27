import { Module } from '@nestjs/common';

import { PlatformDiagnosticsModule } from '@/platform/diagnostics/platform-diagnostics.module';

import { AdminAccessModule } from '../admin/admin-access.module';
import { CollaborationModule } from '../collaboration/collaboration.module';
import { DiagnosticsController } from './diagnostics.controller';
import { DiagnosticsService } from './diagnostics.service';

@Module({
	imports: [AdminAccessModule, PlatformDiagnosticsModule, CollaborationModule],
	controllers: [DiagnosticsController],
	providers: [DiagnosticsService],
})
export class DiagnosticsModule {}
