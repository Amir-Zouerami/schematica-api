import type { Request } from 'express';

/**
 * Extracts the OpenAPI target path from the controller request URL. We avoid placing OpenAPI paths
 * in a normal route parameter because real API paths contain slashes, braces, and Persian text.
 */
export function readMockRequestPath(request: Request, projectId: string): string {
	const marker = `/projects/${projectId}/mock`;
	const pathOnly = request.path;
	const markerIndex = pathOnly.indexOf(marker);
	if (markerIndex < 0) return '/';

	const suffix = pathOnly.slice(markerIndex + marker.length);
	return suffix.length === 0 ? '/' : suffix;
}
