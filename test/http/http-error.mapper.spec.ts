import { HttpException, HttpStatus } from '@nestjs/common';
import { describe, expect, it } from 'vitest';

import { mapExceptionToHttpError } from '@/platform/http/http-error.mapper';
import { ApplicationError } from '@/shared/application/application-error';
import { DomainError } from '@/shared/domain/domain-error';

describe('mapExceptionToHttpError', () => {
	it('maps API document precondition errors to frontend-safe HTTP status codes', () => {
		expect(
			mapExceptionToHttpError(
				new ApplicationError('PRECONDITION_REQUIRED', 'If-Match is required.'),
			),
		).toMatchObject({
			statusCode: 428,
			errorCode: 'PRECONDITION_REQUIRED',
			message: 'If-Match is required.',
		});
		expect(
			mapExceptionToHttpError(
				new ApplicationError('PRECONDITION_FAILED', 'Document revision is stale.', {
					details: { expectedRevision: 3, currentRevision: 4 },
				}),
			),
		).toEqual({
			statusCode: HttpStatus.PRECONDITION_FAILED,
			errorCode: 'PRECONDITION_FAILED',
			message: 'Document revision is stale.',
			details: { expectedRevision: 3, currentRevision: 4 },
		});
	});

	it('preserves stable application and domain error codes for API clients', () => {
		expect(
			mapExceptionToHttpError(
				new ApplicationError('RESOURCE_CONFLICT', 'Import was applied.'),
			),
		).toMatchObject({
			statusCode: HttpStatus.CONFLICT,
			errorCode: 'RESOURCE_CONFLICT',
			message: 'Import was applied.',
		});
		expect(
			mapExceptionToHttpError(
				new DomainError('DOMAIN_RULE_VIOLATION', 'Invalid transition.'),
			),
		).toMatchObject({
			statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
			errorCode: 'DOMAIN_RULE_VIOLATION',
			message: 'Invalid transition.',
		});
	});

	it('keeps the status of a request body that could not be read', () => {
		// The shape body-parser throws, for example when a body is over the limit.
		const tooLarge = Object.assign(new Error('request entity too large'), {
			status: 413,
			expose: true,
		});

		expect(mapExceptionToHttpError(tooLarge)).toMatchObject({
			statusCode: 413,
			message: 'request entity too large',
		});
	});

	it('normalizes Nest HTTP exceptions without hiding their status', () => {
		const mapped = mapExceptionToHttpError(
			new HttpException(
				{ errorCode: 'CUSTOM_HTTP_ERROR', message: ['first issue', 'second issue'] },
				HttpStatus.BAD_REQUEST,
			),
		);

		expect(mapped).toEqual({
			statusCode: HttpStatus.BAD_REQUEST,
			errorCode: 'CUSTOM_HTTP_ERROR',
			message: 'first issue; second issue',
			details: ['first issue', 'second issue'],
		});
	});
});
