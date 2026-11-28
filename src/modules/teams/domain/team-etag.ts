/** Identifies one saved state of a team, for `If-Match`. */
export function teamEtag(updatedAt: Date): string {
	return `W/"team-${updatedAt.getTime()}"`;
}
