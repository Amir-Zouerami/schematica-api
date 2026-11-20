/** Serializes async work in arrival order. Used where a single connection must not interleave. */
export class AsyncMutex {
	private tail: Promise<unknown> = Promise.resolve();

	run<TResult>(work: () => Promise<TResult>): Promise<TResult> {
		const result = this.tail.then(work, work);
		this.tail = result.catch(() => undefined);
		return result;
	}
}
