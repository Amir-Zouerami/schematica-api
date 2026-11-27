import type { Response } from 'express';

import { ArgumentsHost, Catch, type ExceptionFilter } from '@nestjs/common';

import { nowIso } from '@/shared/utils/iso-date';

import type { ApplicationLogger } from '../logger/types/application-logger.interface';
import type { HttpErrorResponseBody } from './types/http-error-response.type';

import { AppLoggerService } from '../logger/app-logger.service';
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
		appLogger: AppLoggerService,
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

		response.status(mapped.statusCode).json(body);
	}
}
