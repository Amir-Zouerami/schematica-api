import { Module } from '@nestjs/common';

import { AuditLogRecorderModule } from '@/modules/audit-log/audit-log-recorder.module';
import { LocalAuthService } from '@/platform/auth/local-auth.service';
import { PlatformAuthModule } from '@/platform/auth/platform-auth.module';
import { PlatformDiagnosticsModule } from '@/platform/diagnostics/platform-diagnostics.module';
import { PlatformDiagnosticsService } from '@/platform/diagnostics/platform-diagnostics.service';
import { IdentityModule } from '@/platform/identity/identity.module';

import { ApiDocumentsPersistenceModule } from '../api-documents/api-documents-persistence.module';
import { ExportsPersistenceModule } from '../exports/exports-persistence.module';
import { ImportsPersistenceModule } from '../imports/imports-persistence.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { AdminAccessModule } from './admin-access.module';
import { AdminDiagnosticsService } from './application/admin-diagnostics.service';
import { AdminStateSnapshotService } from './application/admin-state-snapshot.service';
import { ACCOUNT_ADMINISTRATION } from './application/tokens/admin.tokens';
import {
	LOCAL_STATE_BACKUP_REPOSITORY,
	LOCAL_STATE_MAINTENANCE_REPOSITORY,
	LOCAL_STATE_SNAPSHOT_REPOSITORY,
	PLATFORM_DIAGNOSTICS_PROVIDER,
} from './application/tokens/admin.tokens';
import { AdministerAccountsService } from './application/use-cases/administer-accounts.service';
import { LocalFileStateBackupRepository } from './infrastructure/repositories/local-file-state-backup.repository';
import { SqlLocalStateMaintenanceRepository } from './infrastructure/repositories/sql-local-state-maintenance.repository';
import { SqlLocalStateSnapshotRepository } from './infrastructure/repositories/sql-local-state-snapshot.repository';
import { AdminDiagnosticsController } from './presentation/admin-diagnostics.controller';
import { AdminStateController } from './presentation/admin-state.controller';
import { AdminUsersController } from './presentation/admin-users.controller';

/** Instance administration module for self-hosted runtime operations. */
@Module({
	imports: [
		AuditLogRecorderModule,
		AdminAccessModule,
		IdentityModule,
		PlatformAuthModule,
		PlatformDiagnosticsModule,
		ProjectsPersistenceModule,
		ApiDocumentsPersistenceModule,
		ImportsPersistenceModule,
		ExportsPersistenceModule,
	],
	controllers: [AdminUsersController, AdminStateController, AdminDiagnosticsController],
	providers: [
		AdminStateSnapshotService,
		AdministerAccountsService,
		{ provide: ACCOUNT_ADMINISTRATION, useExisting: LocalAuthService },
		AdminDiagnosticsService,
		{ provide: PLATFORM_DIAGNOSTICS_PROVIDER, useExisting: PlatformDiagnosticsService },
		{
			provide: LOCAL_STATE_SNAPSHOT_REPOSITORY,
			useClass: SqlLocalStateSnapshotRepository,
		},
		{
			provide: LOCAL_STATE_BACKUP_REPOSITORY,
			useClass: LocalFileStateBackupRepository,
		},
		{
			provide: LOCAL_STATE_MAINTENANCE_REPOSITORY,
			useClass: SqlLocalStateMaintenanceRepository,
		},
	],
})
export class AdminModule {}
