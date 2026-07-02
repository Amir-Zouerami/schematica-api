import { Module } from '@nestjs/common';

import { PlatformAuthModule } from '@/platform/auth/platform-auth.module';
import { PlatformDiagnosticsModule } from '@/platform/diagnostics/platform-diagnostics.module';
import { IdentityModule } from '@/platform/identity/identity.module';
import { PersistenceModule } from '@/platform/persistence/persistence.module';
import { ApiDocumentsPersistenceModule } from '../api-documents/api-documents-persistence.module';
import { ExportsPersistenceModule } from '../exports/exports-persistence.module';
import { ImportsPersistenceModule } from '../imports/imports-persistence.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { AdminAuthorizationService } from './application/admin-authorization.service';
import { AdminDiagnosticsService } from './application/admin-diagnostics.service';
import {
	LOCAL_STATE_BACKUP_REPOSITORY,
	LOCAL_STATE_MAINTENANCE_REPOSITORY,
	LOCAL_STATE_SNAPSHOT_REPOSITORY,
} from './application/tokens/admin.tokens';
import { AdminStateSnapshotService } from './application/admin-state-snapshot.service';
import { JsonFileLocalStateSnapshotRepository } from './infrastructure/repositories/json-file-local-state-snapshot.repository';
import { JsonFileLocalStateMaintenanceRepository } from './infrastructure/repositories/json-file-local-state-maintenance.repository';
import { LocalFileStateBackupRepository } from './infrastructure/repositories/local-file-state-backup.repository';
import { AdminDiagnosticsController } from './presentation/admin-diagnostics.controller';
import { AdminStateController } from './presentation/admin-state.controller';
import { AdminUsersController } from './presentation/admin-users.controller';

/** Instance administration module for self-hosted runtime operations. */
@Module({
	imports: [
		IdentityModule,
		PlatformAuthModule,
		PlatformDiagnosticsModule,
		PersistenceModule,
		ProjectsPersistenceModule,
		ApiDocumentsPersistenceModule,
		ImportsPersistenceModule,
		ExportsPersistenceModule,
	],
	controllers: [AdminUsersController, AdminStateController, AdminDiagnosticsController],
	providers: [
		AdminAuthorizationService,
		AdminStateSnapshotService,
		AdminDiagnosticsService,
		{
			provide: LOCAL_STATE_SNAPSHOT_REPOSITORY,
			useClass: JsonFileLocalStateSnapshotRepository,
		},
		{
			provide: LOCAL_STATE_BACKUP_REPOSITORY,
			useClass: LocalFileStateBackupRepository,
		},
		{
			provide: LOCAL_STATE_MAINTENANCE_REPOSITORY,
			useClass: JsonFileLocalStateMaintenanceRepository,
		},
	],
})
export class AdminModule {}
