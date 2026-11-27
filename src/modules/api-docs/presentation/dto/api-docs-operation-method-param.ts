import type { ApiDocsMethod } from '@/modules/api-docs/domain/types/api-docs-method.type';

import { openApiMethods } from '@/modules/openapi-core/domain/types/openapi-method.type';
import { ApplicationError } from '@/shared/application/application-error';

const supportedMethods = new Set<string>(openApiMethods);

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
