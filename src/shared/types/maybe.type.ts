/**
 * Represents a value that may be absent without forcing callers to use `undefined` and `null`
 * interchangeably. Domain code should prefer this alias when absence is intentional.
 */
export type Maybe<T> = T | null;
