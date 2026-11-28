/** One thing being counted, such as the guesses at one account from one address. */
export interface AttemptBudget {
	readonly key: string;
	readonly limit: number;
	readonly windowSeconds: number;
}

export interface AttemptLimiter {
	/**
	 * Counts one attempt against every budget, or refuses it. Counting comes before the attempt is
	 * made, so many sent at once cannot all slip through.
	 */
	take(budgets: readonly AttemptBudget[]): Promise<void>;
	/** Returns an attempt that turned out to be legitimate. */
	giveBack(budgets: readonly AttemptBudget[]): Promise<void>;
}
