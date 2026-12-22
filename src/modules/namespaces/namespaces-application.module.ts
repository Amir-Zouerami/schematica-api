import { Module } from '@nestjs/common';

import { NamespaceAccessService } from './application/namespace-access.service';
import { NAMESPACE_ACCESS } from './application/tokens/namespaces.tokens';
import { NamespacesPersistenceModule } from './namespaces-persistence.module';

/** Who may put projects in a namespace, for features that create or move projects. */
@Module({
	imports: [NamespacesPersistenceModule],
	providers: [{ provide: NAMESPACE_ACCESS, useClass: NamespaceAccessService }],
	exports: [NAMESPACE_ACCESS],
})
export class NamespacesApplicationModule {}
