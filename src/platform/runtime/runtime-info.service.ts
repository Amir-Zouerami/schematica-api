import process from 'node:process';

import { Injectable } from '@nestjs/common';

import type { RuntimeDiagnostics } from './types/runtime-diagnostics.interface';

/**
 * Captures process-level diagnostics at the platform boundary. Feature modules receive a sanitized
 * runtime view instead of reading from process globals directly.
 */
@Injectable()
export class RuntimeInfoService {
	private readonly startedAt = new Date().toISOString();

	getDiagnostics(): RuntimeDiagnostics {
		const memory = process.memoryUsage();

		return {
			javascriptRuntime: this.resolveJavaScriptRuntime(),
			nodeVersion: process.version,
			platform: process.platform,
			architecture: process.arch,
			processId: process.pid,
			startedAt: this.startedAt,
			uptimeSeconds: Math.floor(process.uptime()),
			workingDirectory: process.cwd(),
			memory: {
				rssBytes: memory.rss,
				heapTotalBytes: memory.heapTotal,
				heapUsedBytes: memory.heapUsed,
				externalBytes: memory.external,
			},
		};
	}

	private resolveJavaScriptRuntime(): 'node' | 'bun' {
		return 'bun' in process.versions ? 'bun' : 'node';
	}
}
