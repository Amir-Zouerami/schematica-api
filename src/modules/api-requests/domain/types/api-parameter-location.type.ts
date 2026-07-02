/** OpenAPI parameter locations supported by operation-level editing. */
export type ApiParameterLocation = 'query' | 'header' | 'path' | 'cookie';

/** Parses a transport string into an OpenAPI parameter location without trusting raw request input. */
export function parseApiParameterLocation(value: string): ApiParameterLocation | null {
	if (value === 'query' || value === 'header' || value === 'path' || value === 'cookie')
		return value;
	return null;
}
