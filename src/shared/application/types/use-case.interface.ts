/**
 * Contract for application use-cases. Each use-case should represent one business operation and
 * depend only on ports/repository interfaces, never directly on ORM clients or HTTP objects.
 */
export interface UseCase<TInput, TOutput> {
	execute(input: TInput): Promise<TOutput>;
}
