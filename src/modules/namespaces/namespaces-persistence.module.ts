import { Module } from '@nestjs/common';

import { NAMESPACE_REPOSITORY } from './application/tokens/namespaces.tokens';
import { SqlNamespaceRepository } from './infrastructure/repositories/sql-namespace.repository';

@Module({
	providers: [{ provide: NAMESPACE_REPOSITORY, useClass: SqlNamespaceRepository }],
	exports: [NAMESPACE_REPOSITORY],
})
export class NamespacesPersistenceModule {}
