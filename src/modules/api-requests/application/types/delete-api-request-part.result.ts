/** Delete result for request-side subresources. */
export interface DeleteApiRequestPartResult {
	readonly deleted: true;
	readonly revision: number;
}
