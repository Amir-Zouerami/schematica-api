import { Module } from '@nestjs/common';

import { AdminAccessModule } from '@/modules/admin/admin-access.module';
import { AuditLogModule } from '@/modules/audit-log/audit-log.module';
import { ClockModule } from '@/platform/clock/clock.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { DeleteNamespaceUseCase } from './application/use-cases/delete-namespace.use-case';
import { ListNamespacesUseCase } from './application/use-cases/list-namespaces.use-case';
import { SaveNamespaceUseCase } from './application/use-cases/save-namespace.use-case';
import { NamespacesPersistenceModule } from './namespaces-persistence.module';
import { NamespacesController } from './presentation/namespaces.controller';

/** Namespaces that group projects, administered by instance administrators. */
@Module({
	imports: [
		AdminAccessModule,
		AuditLogModule,
		ClockModule,
		IdentityModule,
		NamespacesPersistenceModule,
	],
	controllers: [NamespacesController],
	providers: [ListNamespacesUseCase, SaveNamespaceUseCase, DeleteNamespaceUseCase],
})
export class NamespacesModule {}
