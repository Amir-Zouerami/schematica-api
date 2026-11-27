import {
	type ApiOperationMethod,
	parseApiOperationMethod,
} from '@/modules/api-operations/domain/types/api-operation-method.type';
import { ApplicationError } from '@/shared/application/application-error';

/**
 * Converts an HTTP method route parameter into an OpenAPI operation key. It throws an application
 * error so invalid methods go through the same global error envelope as use-case failures.
 */
export function parseApiOperationMethodParam(value: string): ApiOperationMethod {
	const method = parseApiOperationMethod(value);
	if (method === null) {
		throw new ApplicationError('VALIDATION_FAILED', 'Unsupported OpenAPI operation method.', {
			details: { method: value },
		});
	}

	return method;
}
