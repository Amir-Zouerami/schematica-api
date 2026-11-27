import type { INestApplication } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { randomUUID } from 'node:crypto';

import {
	apiContractHeader,
	apiContractVersion,
	appVersionHeader,
	requestIdHeader,
} from '@/platform/http/api-contract.constants';

import type { EnvService } from '../config/env.service';

/**
 * Creates backend API documentation for operators and frontend development. This is separate from
 * user-authored OpenAPI documents, which will be managed by the future openapi-core package.
 */
export function setupSwagger(app: INestApplication, env: EnvService): void {
	if (!env.apiDocsEnabled) return;

	const config = new DocumentBuilder()
		.setTitle(`${env.appName} Backend API`)
		.setDescription('Administrative and application API for Schematica v3.')
		.setVersion(env.appVersion)
		.addBearerAuth()
		.build();

	const document = SwaggerModule.createDocument(app, config);
	registerSwaggerContractHeaders(app, env);
	SwaggerModule.setup(env.apiDocsRoutePath, app, document, {
		jsonDocumentUrl: `/${env.apiDocsJsonRoutePath}`,
	});
}

function registerSwaggerContractHeaders(app: INestApplication, env: EnvService): void {
	const routes = [`/${env.apiDocsRoutePath}`, `/${env.apiDocsJsonRoutePath}`];

	for (const route of routes) {
		app.use(route, (request: Request, response: Response, next: NextFunction): void => {
			const incomingRequestId = request.header(requestIdHeader);
			response.setHeader(
				requestIdHeader,
				incomingRequestId && incomingRequestId.trim().length > 0
					? incomingRequestId.trim()
					: randomUUID(),
			);
			response.setHeader(apiContractHeader, apiContractVersion);
			response.setHeader(appVersionHeader, env.appVersion);
			response.setHeader('x-content-type-options', 'nosniff');
			response.setHeader('cache-control', 'no-store');
			next();
		});
	}
}
