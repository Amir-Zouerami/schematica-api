import { Injectable } from '@nestjs/common';

import { EnvService } from '@/platform/config/env.service';
import { RuntimeInfoService } from '@/platform/runtime/runtime-info.service';
import { nowIso } from '@/shared/utils/iso-date';

import type { HealthResponse } from './health.types';

/**
 * Lightweight liveness service. It must stay dependency-free so health checks do not fail merely
 * because optional subsystems such as WebSocket or external storage are unavailable.
 */
@Injectable()
export class HealthService {
	constructor(
		private readonly env: EnvService,
		private readonly runtimeInfo: RuntimeInfoService,
	) {}

	getHealth(): HealthResponse {
		const runtime = this.runtimeInfo.getDiagnostics();

		return {
			status: 'ok',
			service: this.env.appName,
			version: this.env.appVersion,
			timestamp: nowIso(),
			startedAt: runtime.startedAt,
			uptimeSeconds: runtime.uptimeSeconds,
		};
	}
}
