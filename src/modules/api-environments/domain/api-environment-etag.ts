/** Identifies one saved state of an environment, for `If-Match`. */
export function apiEnvironmentEtag(updatedAt: Date): string {
	return `W/"environment-${updatedAt.getTime()}"`;
}
