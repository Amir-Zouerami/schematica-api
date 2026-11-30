import { Injectable } from '@nestjs/common';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

import type { FrontendAssetsDiagnostics } from './types/frontend-assets-diagnostics.interface';

import { EnvService } from '../config/env.service';

/**
 * Resolves production frontend asset locations without coupling the API runtime to the frontend
 * source tree. Release builds can point this service at copied or embedded asset output, while
 * development can keep an empty public directory without breaking API-only work.
 */
@Injectable()
export class FrontendAssetsService {
	constructor(private readonly env: EnvService) {}

	get enabled(): boolean {
		return this.env.frontendAssetsEnabled;
	}

	get spaFallbackEnabled(): boolean {
		return this.env.frontendSpaFallbackEnabled;
	}

	get assetsDirectory(): string {
		return resolve(process.cwd(), this.env.publicAssetsDir);
	}

	/** The page itself, relative to the assets directory. */
	get indexFileName(): string {
		return this.env.frontendIndexFile;
	}

	get indexFile(): string {
		return join(this.assetsDirectory, this.env.frontendIndexFile);
	}

	get cacheSeconds(): number {
		return this.env.frontendAssetCacheSeconds;
	}

	hasIndexFile(): boolean {
		return existsSync(this.indexFile);
	}

	getDiagnostics(): FrontendAssetsDiagnostics {
		return {
			enabled: this.enabled,
			spaFallbackEnabled: this.spaFallbackEnabled,
			assetsDirectory: this.assetsDirectory,
			indexFile: this.indexFile,
			indexFileExists: this.hasIndexFile(),
			cacheSeconds: this.cacheSeconds,
			skippedRoutePrefixes: this.resolveSkippedRoutePrefixes(),
		};
	}

	resolveSkippedRoutePrefixes(): readonly string[] {
		return [`/${this.env.apiRoutePrefix}`, this.env.websocketPath];
	}
}
