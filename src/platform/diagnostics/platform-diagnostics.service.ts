import { Inject, Injectable } from '@nestjs/common';

import type { AuthDiagnosticsProvider } from '@/platform/auth/types/auth-diagnostics-provider.interface';

import { AUTH_DIAGNOSTICS_PROVIDER } from '@/platform/auth/tokens';

import type { StorageDiagnosticsReader } from '../storage/storage-diagnostics.port';
import type { PlatformDiagnostics } from './types/platform-diagnostics.interface';

import { EnvService } from '../config/env.service';
import { DatabasePlatformService } from '../database/database-platform.service';
import { DatabaseStatisticsService } from '../database/database-statistics.service';
import { FrontendAssetsService } from '../frontend/frontend-assets.service';
import { ReleaseInfoService } from '../release/release-info.service';
import { RuntimeInfoService } from '../runtime/runtime-info.service';
import { STORAGE_DIAGNOSTICS } from '../storage/storage-diagnostics.port';

/**
 * Aggregates platform-owned diagnostics behind one boundary. Feature diagnostics can compose this
 * service without knowing which adapters back each concern.
 */
@Injectable()
export class PlatformDiagnosticsService {
	constructor(
		private readonly env: EnvService,
		@Inject(AUTH_DIAGNOSTICS_PROVIDER)
		private readonly auth: AuthDiagnosticsProvider,
		private readonly runtimeInfo: RuntimeInfoService,
		private readonly releaseInfo: ReleaseInfoService,
		private readonly frontendAssets: FrontendAssetsService,
		private readonly database: DatabasePlatformService,
		private readonly databaseStatistics: DatabaseStatisticsService,
		@Inject(STORAGE_DIAGNOSTICS)
		private readonly storage: StorageDiagnosticsReader,
	) {}

	async getDiagnostics(): Promise<PlatformDiagnostics> {
		return {
			application: {
				name: this.env.appName,
				version: this.env.appVersion,
				nodeEnv: this.env.nodeEnv,
				publicUrl: this.env.appPublicUrl,
			},
			api: {
				routePrefix: this.env.apiRoutePrefix,
				docsEnabled: this.env.apiDocsEnabled,
				docsPath: this.env.apiDocsEnabled ? this.env.apiDocsRoutePath : null,
				docsJsonPath: this.env.apiDocsEnabled ? this.env.apiDocsJsonRoutePath : null,
			},
			auth: await this.auth.getDiagnostics(),
			database: this.database.getDiagnostics(),
			validation: {
				policy: this.env.validationPolicy,
			},
			logging: {
				level: this.env.logLevel,
				pretty: this.env.logPretty,
				logsDir: this.env.logsDir,
				redactionPathCount: this.env.logRedactPaths.length,
			},
			runtime: this.runtimeInfo.getDiagnostics(),
			release: this.releaseInfo.getDiagnostics(),
			frontend: this.frontendAssets.getDiagnostics(),
			storage: this.storage.getDiagnostics(),
			persistence: await this.databaseStatistics.getStatistics(),
		};
	}
}
