/** Delete result keeps the new active document revision explicit. */
export interface DeleteApiResponseResult {
	readonly deleted: true;
	readonly revision: number;
}
