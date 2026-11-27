import {
	type ApiResponseObjectKind,
	parseApiResponseObjectKind,
} from '@/modules/api-responses/domain/types/api-response-object-kind.type';
import { ApplicationError } from '@/shared/application/application-error';

/** Parses the response nested-object route segment into a supported OpenAPI response map. */
export function parseApiResponseObjectKindParam(value: string): ApiResponseObjectKind {
	const kind = parseApiResponseObjectKind(value);
	if (kind === null) {
		throw new ApplicationError('VALIDATION_FAILED', 'Unsupported response object kind.', {
			details: { kind: value, allowedKinds: ['headers', 'links'] },
		});
	}

	return kind;
}
