/** Identifies one saved state of a project's own fields, for `If-Match`. */
export function projectEtag(updatedAt: string): string {
	return `W/"project-${Date.parse(updatedAt)}"`;
}
