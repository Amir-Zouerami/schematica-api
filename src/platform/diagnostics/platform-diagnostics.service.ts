import { Inject, Injectable } from '@nestjs/common';

import { LocalAuthService } from '../auth/local-auth.service';
import { EnvService } from '../config/env.service';
import { DatabasePlatformService } from '../database/database-platform.service';
import { FrontendAssetsService } from '../frontend/frontend-assets.service';
import { PERSISTENCE_DIAGNOSTICS } from '../persistence/persistence-diagnostics.port';
import { ReleaseInfoService } from '../release/release-info.service';
import { RuntimeInfoService } from '../runtime/runtime-info.service';
import { STORAGE_DIAGNOSTICS } from '../storage/storage-diagnostics.port';

import type { PersistenceDiagnosticsReader } from '../persistence/persistence-diagnostics.port';
import type { StorageDiagnosticsReader } from '../storage/storage-diagnostics.port';
import type { PlatformDiagnostics } from './types/platform-diagnostics.interface';

/**
 * Aggregates platform-owned diagnostics behind one boundary. Feature diagnostics can compose this
 * service without knowing whether persistence is JSON, SQL, or a future remote adapter.
 */
@Injectable()
export class PlatformDiagnosticsService {
	constructor(
		private readonly env: EnvService,
		private readonly auth: LocalAuthService,
		private readonly runtimeInfo: RuntimeInfoService,
		private readonly releaseInfo: ReleaseInfoService,
		private readonly frontendAssets: FrontendAssetsService,
		private readonly database: DatabasePlatformService,
		@Inject(PERSISTENCE_DIAGNOSTICS)
		private readonly persistence: PersistenceDiagnosticsReader,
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
			persistence: await this.persistence.getDiagnostics(),
		};
	}
}
