import { Injectable } from '@nestjs/common';

import { PlatformDiagnosticsService } from '@/platform/diagnostics/platform-diagnostics.service';

import type { DiagnosticsResponse } from './diagnostics.types';

import { CollaborationDiagnosticsService } from '../collaboration/infrastructure/collaboration-diagnostics.service';

/**
 * Composes feature diagnostics with the platform diagnostics boundary. The module intentionally does
 * not import storage or persistence adapters directly, so runtime reporting cannot become a backdoor
 * around repository and platform seams.
 */
@Injectable()
export class DiagnosticsService {
	constructor(
		private readonly platformDiagnostics: PlatformDiagnosticsService,
		private readonly collaboration: CollaborationDiagnosticsService,
	) {}

	async getDiagnostics(): Promise<DiagnosticsResponse> {
		const [platform, collaboration] = await Promise.all([
			this.platformDiagnostics.getDiagnostics(),
			this.collaboration.getDiagnostics(),
		]);

		return {
			...platform,
			collaboration,
		};
	}
}
