/** Identifies one saved state of a namespace, for `If-Match`. */
export function namespaceEtag(updatedAt: Date): string {
	return `W/"namespace-${updatedAt.getTime()}"`;
}
