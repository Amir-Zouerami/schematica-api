import { ApplicationError } from '@/shared/application/application-error';
import type { ApiDocsMethod } from '@/modules/api-docs/domain/types/api-docs-method.type';

const supportedMethods = new Set<string>([
	'get',
	'put',
	'post',
	'delete',
	'options',
	'head',
	'patch',
	'trace',
]);

/** Parses operation method route params into the method union accepted by docs viewer use-cases. */
export function parseApiDocsMethod(value: string): ApiDocsMethod {
	const method = value.toLocaleLowerCase();
	if (!supportedMethods.has(method)) {
		throw new ApplicationError('VALIDATION_FAILED', 'Unsupported OpenAPI operation method.', {
			details: { method: value },
		});
	}

	return method as ApiDocsMethod;
}
