/** Nested response object maps with stable names under an OpenAPI Response Object. */
export type ApiResponseObjectKind = 'headers' | 'links';

const apiResponseObjectKinds: readonly ApiResponseObjectKind[] = ['headers', 'links'];

export function parseApiResponseObjectKind(value: string): ApiResponseObjectKind | null {
	return apiResponseObjectKinds.includes(value as ApiResponseObjectKind)
		? (value as ApiResponseObjectKind)
		: null;
}
