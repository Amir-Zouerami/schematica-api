import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, RequestHandler, Response } from 'express';

import compression from 'compression';

import type { EnvService } from '../config/env.service';
import type { ApplicationLogger } from '../logger/types/application-logger.interface';
import type { FrontendAssetsService } from './frontend-assets.service';

const HTML_ACCEPT_HEADER_FRAGMENT = 'text/html';

/** Set on responses that are one of the web app's files, which are the same for everyone. */
const fileMark = 'frontendFile';

const markAsFile = (response: Response): void => {
	response.locals[fileMark] = true;
};

/**
 * Compresses the web app's files and nothing else: compressing answers that mix secrets with text a
 * caller chose can leak the secrets through their size.
 */
function compressFiles(): RequestHandler {
	return compression({
		filter: (request, response) =>
			(response as Response).locals[fileMark] === true &&
			compression.filter(request, response),
	});
}

/**
 * Registers static frontend serving after API routes are configured. The fallback only handles
 * browser navigation requests and explicitly skips API/WebSocket paths so missing API routes still
 * produce API errors instead of returning the SPA shell.
 */
export function registerFrontendAssets(
	app: NestExpressApplication,
	env: EnvService,
	frontendAssets: FrontendAssetsService,
	logger: ApplicationLogger,
): void {
	if (!frontendAssets.enabled) {
		logger.info('Frontend asset serving is disabled', {
			assetsDirectory: frontendAssets.assetsDirectory,
		});
		return;
	}

	app.use(compressFiles());
	app.useStaticAssets(frontendAssets.assetsDirectory, {
		index: false,
		maxAge: env.isProduction ? frontendAssets.cacheSeconds * 1000 : 0,
		setHeaders: markAsFile,
	});

	if (!frontendAssets.spaFallbackEnabled) {
		logger.info('Frontend static assets registered without SPA fallback', {
			assetsDirectory: frontendAssets.assetsDirectory,
		});
		return;
	}

	const skippedRoutePrefixes = frontendAssets.resolveSkippedRoutePrefixes();

	app.use((request: Request, response: Response, next: NextFunction): void => {
		if (!shouldServeSpaFallback(request, skippedRoutePrefixes)) {
			next();
			return;
		}

		if (!frontendAssets.hasIndexFile()) {
			next();
			return;
		}

		markAsFile(response);
		// Relative to a root, so that only the page's own name is checked for a leading dot. Given
		// a full path, an installation anywhere under a dot folder answers "not found".
		response.sendFile(frontendAssets.indexFileName, { root: frontendAssets.assetsDirectory });
	});

	logger.info('Frontend static assets registered', {
		assetsDirectory: frontendAssets.assetsDirectory,
		indexFile: frontendAssets.indexFile,
		spaFallbackEnabled: frontendAssets.spaFallbackEnabled,
	});
}

function shouldServeSpaFallback(
	request: Request,
	skippedRoutePrefixes: readonly string[],
): boolean {
	if (!['GET', 'HEAD'].includes(request.method)) {
		return false;
	}

	const path = request.path;
	if (skippedRoutePrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
		return false;
	}

	if (pathIncludesFileExtension(path)) {
		return false;
	}

	const acceptHeader = request.headers.accept;
	if (typeof acceptHeader !== 'string') {
		return false;
	}

	return acceptHeader.includes(HTML_ACCEPT_HEADER_FRAGMENT);
}

function pathIncludesFileExtension(path: string): boolean {
	const lastSegment = path.split('/').at(-1) ?? '';
	return lastSegment.includes('.');
}
