/**
 * Delete result intentionally returns only revision metadata. The deleted operation body is not echoed
 * because clients already know the path/method they asked to remove.
 */
export interface DeleteApiOperationResult {
	readonly deleted: true;
	readonly revision: number;
}
