import { HttpException, HttpStatus } from '@nestjs/common';

import { ApplicationError } from '@/shared/application/application-error';
import { DomainError } from '@/shared/domain/domain-error';

export interface MappedHttpError {
	readonly statusCode: number;
	readonly errorCode: string;
	readonly message: string;
	readonly details?: unknown;
}

const applicationStatusByCode: Record<string, number> = {
	VALIDATION_FAILED: HttpStatus.BAD_REQUEST,
	RESOURCE_NOT_FOUND: HttpStatus.NOT_FOUND,
	RESOURCE_CONFLICT: HttpStatus.CONFLICT,
	PRECONDITION_REQUIRED: 428,
	PRECONDITION_FAILED: HttpStatus.PRECONDITION_FAILED,
	UNAUTHORIZED: HttpStatus.UNAUTHORIZED,
	FORBIDDEN: HttpStatus.FORBIDDEN,
	TOO_MANY_REQUESTS: HttpStatus.TOO_MANY_REQUESTS,
	UNPROCESSABLE_OPERATION: HttpStatus.UNPROCESSABLE_ENTITY,
	INTERNAL_APPLICATION_ERROR: HttpStatus.INTERNAL_SERVER_ERROR,
};

const domainStatusByCode: Record<string, number> = {
	DOMAIN_RULE_VIOLATION: HttpStatus.UNPROCESSABLE_ENTITY,
	ENTITY_NOT_FOUND: HttpStatus.NOT_FOUND,
	ENTITY_ALREADY_EXISTS: HttpStatus.CONFLICT,
	CONCURRENCY_CONFLICT: HttpStatus.CONFLICT,
};

/**
 * Converts inner-layer errors into an HTTP-neutral intermediate shape. The exception filter owns the
 * final Express response, while this mapper keeps translation rules testable without HTTP plumbing.
 */
export function mapExceptionToHttpError(exception: unknown): MappedHttpError {
	if (exception instanceof ApplicationError) {
		return {
			statusCode: applicationStatusByCode[exception.code] ?? HttpStatus.INTERNAL_SERVER_ERROR,
			errorCode: exception.code,
			message: exception.message,
			details: exception.details,
		};
	}

	if (exception instanceof DomainError) {
		return {
			statusCode: domainStatusByCode[exception.code] ?? HttpStatus.UNPROCESSABLE_ENTITY,
			errorCode: exception.code,
			message: exception.message,
			details: exception.details,
		};
	}

	if (exception instanceof HttpException) {
		const response = exception.getResponse();
		const responseObject =
			typeof response === 'object' && response !== null
				? (response as Record<string, unknown>)
				: undefined;

		return {
			statusCode: exception.getStatus(),
			errorCode:
				typeof responseObject?.errorCode === 'string'
					? responseObject.errorCode
					: 'HTTP_EXCEPTION',
			message: extractHttpExceptionMessage(response, exception.message),
			details: responseObject?.message,
		};
	}

	if (isClientRequestError(exception)) {
		return {
			statusCode: exception.status,
			errorCode: 'HTTP_EXCEPTION',
			message: exception.message,
		};
	}

	return {
		statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
		errorCode: 'INTERNAL_SERVER_ERROR',
		message: 'An unexpected internal error occurred.',
	};
}

/** Express's body parser rejects a request this way, saying that the message is safe to show. */
function isClientRequestError(exception: unknown): exception is Error & { status: number } {
	if (!(exception instanceof Error) || !('status' in exception) || !('expose' in exception)) {
		return false;
	}
	const { status, expose } = exception;
	return typeof status === 'number' && status >= 400 && status < 500 && expose === true;
}

/** What the framework's own checks say, for the ones that name nothing a person could act on. */
const frameworkMessages: readonly (readonly [RegExp, string])[] = [
	[
		/^Validation failed \(uuid( v \d)? is expected\)$/,
		'An id in the address is not a valid UUID.',
	],
	[/^Validation failed \(numeric string is expected\)$/, 'A number in the address is not valid.'],
	[/^Cannot (GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS) (.+)$/, 'There is no such address: $1 $2.'],
];

function extractHttpExceptionMessage(response: string | object, fallback: string): string {
	const message = readMessage(response, fallback);
	for (const [pattern, replacement] of frameworkMessages) {
		if (pattern.test(message)) return message.replace(pattern, replacement);
	}
	return message;
}

/** The specific message, not the status name ("Bad Request") the framework puts beside it. */
function readMessage(response: string | object, fallback: string): string {
	if (typeof response === 'string') return response;
	if (typeof response !== 'object' || response === null) return fallback;

	const responseObject = response as Record<string, unknown>;
	if (typeof responseObject.message === 'string') return responseObject.message;
	if (Array.isArray(responseObject.message)) return responseObject.message.join('; ');
	if (typeof responseObject.error === 'string') return responseObject.error;

	return fallback;
}
