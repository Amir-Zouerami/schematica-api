import { Module } from '@nestjs/common';

import { PlatformAuthModule } from '@/platform/auth/platform-auth.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { ImportsApplicationModule } from '../imports/imports-application.module';
import { NamespacesApplicationModule } from '../namespaces/namespaces-application.module';
import { ProjectsApplicationModule } from '../projects/projects-application.module';
import { ProjectsPersistenceModule } from '../projects/projects-persistence.module';
import { SAMPLE_PROJECT_CATALOG } from './application/tokens/samples.tokens';
import { AddSampleProjectsUseCase } from './application/use-cases/add-sample-projects.use-case';
import { AddSamplesToEmptyAccountsUseCase } from './application/use-cases/add-samples-to-empty-accounts.use-case';
import { BundledSampleProjectCatalog } from './infrastructure/bundled-sample-project.catalog';

/** Ready-made projects that show what Schematica does before a user has imported anything. */
@Module({
	imports: [
		PlatformAuthModule,
		AccessControlModule,
		NamespacesApplicationModule,
		ProjectsApplicationModule,
		ProjectsPersistenceModule,
		ImportsApplicationModule,
	],
	providers: [
		AddSampleProjectsUseCase,
		AddSamplesToEmptyAccountsUseCase,
		{ provide: SAMPLE_PROJECT_CATALOG, useClass: BundledSampleProjectCatalog },
	],
	exports: [AddSampleProjectsUseCase, AddSamplesToEmptyAccountsUseCase],
})
export class SamplesModule {}
