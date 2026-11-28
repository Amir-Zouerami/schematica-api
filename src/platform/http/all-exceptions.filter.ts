import type { Response } from 'express';

import { ArgumentsHost, Catch, type ExceptionFilter, Inject } from '@nestjs/common';

import { nowIso } from '@/shared/utils/iso-date';

import type { ApplicationLogger } from '../logger/types/application-logger.interface';
import type { HttpErrorResponseBody } from './types/http-error-response.type';

import { APPLICATION_LOGGER } from '../logger/application-logger.token';
import { retryAfterHeader } from './api-contract.constants';
import { mapExceptionToHttpError } from './http-error.mapper';
import { RequestContextService } from './request-context.service';

/**
 * Final HTTP error boundary. Inner layers throw domain/application errors; this filter is the only
 * place that converts those failures into HTTP status codes and response envelopes.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
	private readonly logger: ApplicationLogger;

	constructor(
		@Inject(APPLICATION_LOGGER) appLogger: ApplicationLogger,
		private readonly requestContext: RequestContextService,
	) {
		this.logger = appLogger.child('AllExceptionsFilter');
	}

	catch(exception: unknown, host: ArgumentsHost): void {
		const http = host.switchToHttp();
		const response = http.getResponse<Response>();
		const mapped = mapExceptionToHttpError(exception);
		const context = this.requestContext.getCurrent();
		const requestId = context?.requestId ?? 'unknown';

		if (mapped.statusCode >= 500) {
			this.logger.error('Unhandled HTTP exception', {
				err: exception,
				errorCode: mapped.errorCode,
				statusCode: mapped.statusCode,
				requestId,
				path: context?.path,
				method: context?.method,
			});
		} else {
			this.logger.warn('Handled HTTP exception', {
				errorCode: mapped.errorCode,
				statusCode: mapped.statusCode,
				requestId,
				path: context?.path,
				method: context?.method,
			});
		}

		const body: HttpErrorResponseBody = {
			statusCode: mapped.statusCode,
			errorCode: mapped.errorCode,
			message: mapped.message,
			requestId,
			timestamp: nowIso(),
			...(mapped.details === undefined ? {} : { details: mapped.details }),
		};

		const retryAfter = readRetryAfterSeconds(mapped.details);
		if (retryAfter !== null) response.setHeader(retryAfterHeader, String(retryAfter));
		response.status(mapped.statusCode).json(body);
	}
}

function readRetryAfterSeconds(details: unknown): number | null {
	if (typeof details !== 'object' || details === null || !('retryAfterSeconds' in details)) {
		return null;
	}
	const { retryAfterSeconds } = details;
	return typeof retryAfterSeconds === 'number' ? retryAfterSeconds : null;
}
